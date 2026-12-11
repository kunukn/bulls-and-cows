import {
  FEEDBACK_POP_MS,
  FEEDBACK_STAGGER_MS,
} from "@/features/game/components/FeedbackPegs";
import { COLORS } from "@/features/game/logic";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from "vitest";
import {
  LOSE_CLIP,
  pickFeedbackTicks,
  pickPegRemovedSound,
  pickPegSound,
} from "./sound";

describe("pickPegSound", () => {
  it("stays within the pitch and volume ranges", () => {
    for (const color of COLORS) {
      for (let slot = 0; slot < 5; slot++) {
        const sound = pickPegSound(3, slot, color);
        expect(sound.clip).toMatch(/^peg-[1-5]\.wav$/);
        expect(sound.playbackRate).toBeGreaterThanOrEqual(0.92);
        expect(sound.playbackRate).toBeLessThanOrEqual(1.08);
        expect(sound.gain).toBeGreaterThanOrEqual(0.75);
        expect(sound.gain).toBeLessThanOrEqual(1);
      }
    }
  });

  it("varies across the slots of a row", () => {
    const clips = new Set(
      [0, 1, 2, 3].map((slot) => pickPegSound(1, slot, "red").clip),
    );
    expect(clips.size).toBeGreaterThan(1);
  });

  it("is stable for the same peg, without Math.random()", () => {
    expect(pickPegSound(2, 1, "green")).toEqual(pickPegSound(2, 1, "green"));
  });
});

describe("pickPegRemovedSound", () => {
  it("is the placed peg's clip, lower and quieter", () => {
    const placed = pickPegSound(2, 1, "green");
    const removed = pickPegRemovedSound(2, 1, "green");
    expect(removed.clip).toBe(placed.clip);
    expect(removed.playbackRate).toBeLessThan(placed.playbackRate);
    expect(removed.gain).toBeLessThan(placed.gain);
  });
});

describe("pickFeedbackTicks", () => {
  it("ticks once per key peg, bulls first and higher", () => {
    const ticks = pickFeedbackTicks(2, 1);
    expect(ticks).toHaveLength(3);
    expect(ticks[0].playbackRate).toBe(ticks[1].playbackRate);
    expect(ticks[1].playbackRate).toBeGreaterThan(ticks[2].playbackRate ?? 0);
  });

  it("ticks in order, while each key peg pops", () => {
    const delays = pickFeedbackTicks(1, 3).map((tick) => tick.delayMs ?? 0);

    for (const [index, delay] of delays.entries()) {
      // Key peg `index` pops from its animationDelay in FeedbackPegs.
      const popStart = index * FEEDBACK_STAGGER_MS;
      expect(delay).toBeGreaterThan(popStart);
      expect(delay).toBeLessThan(popStart + FEEDBACK_POP_MS);
    }
    for (let index = 1; index < delays.length; index++) {
      expect(delays[index]).toBeGreaterThan(delays[index - 1]);
    }
  });

  it("is silent for no matches", () => {
    expect(pickFeedbackTicks(0, 0)).toEqual([]);
  });
});

/*
 * jsdom has no Web Audio. The fake mirrors WebKit: a new context starts
 * suspended, `state` changes only once resume/suspend/close settles (a
 * microtask here), and another app taking the audio leaves it "interrupted", a
 * state resume() doesn't end.
 */
type FakeState = "suspended" | "running" | "interrupted" | "closed";

type FakeSource = {
  isStarted: boolean;
  isStopped: boolean;
};

class FakeAudioContext {
  static instances: FakeAudioContext[] = [];
  /* Another app holds the audio, so even a new context starts interrupted. */
  static isAudioTaken = false;
  /* iOS refuses to create another context. */
  static isUnavailable = false;
  state: FakeState = FakeAudioContext.isAudioTaken
    ? "interrupted"
    : "suspended";
  currentTime = 0;
  destination = {};
  sources: FakeSource[] = [];

  constructor() {
    if (FakeAudioContext.isUnavailable) throw new Error("NotSupportedError");

    FakeAudioContext.instances.push(this);
  }

  resume() {
    return this.settle(() => {
      if (this.state === "suspended") this.state = "running";
    });
  }

  suspend() {
    return this.settle(() => {
      if (this.state !== "closed") this.state = "suspended";
    });
  }

  close() {
    return this.settle(() => {
      this.state = "closed";
    });
  }

  decodeAudioData() {
    return Promise.resolve({});
  }

  createGain() {
    return { gain: { value: 1 }, connect: (node: unknown) => node };
  }

  createBufferSource() {
    const source: FakeSource = { isStarted: false, isStopped: false };
    this.sources.push(source);

    return {
      buffer: null,
      playbackRate: { value: 1 },
      connect: (node: unknown) => node,
      addEventListener: () => undefined,
      start: () => {
        source.isStarted = true;
      },
      stop: () => {
        source.isStopped = true;
      },
    };
  }

  private settle(change: () => void) {
    return Promise.resolve().then(change);
  }
}

/* Lets pending state changes and fetch → decode chains finish. */
function settle() {
  return new Promise((resolve) => setTimeout(resolve));
}

function setPageVisibility(visibility: DocumentVisibilityState) {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    value: visibility,
  });
  document.dispatchEvent(new Event("visibilitychange"));
}

describe("playClip on iOS", () => {
  let fetchSpy: MockInstance<typeof fetch>;
  let addListenerSpy: MockInstance<typeof document.addEventListener>;

  beforeEach(() => {
    // Each test gets a fresh sound module: its context and clips are module state.
    vi.resetModules();
    FakeAudioContext.instances = [];
    FakeAudioContext.isAudioTaken = false;
    FakeAudioContext.isUnavailable = false;
    Object.assign(globalThis, { AudioContext: FakeAudioContext });
    fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() => Promise.resolve(new Response(new Blob())));
    addListenerSpy = vi.spyOn(document, "addEventListener");
  });

  afterEach(() => {
    // Each fresh module adds its own listener to the shared document.
    for (const [type, listener] of addListenerSpy.mock.calls) {
      document.removeEventListener(type, listener);
    }
    addListenerSpy.mockRestore();
    fetchSpy.mockRestore();
    Reflect.deleteProperty(globalThis, "AudioContext");
    setPageVisibility("visible");
  });

  async function loadFreshSounds() {
    const sound = await import("./sound");
    sound.loadSounds();
    await settle();

    return sound;
  }

  function startedClips(context: FakeAudioContext | undefined) {
    return context?.sources.filter((source) => source.isStarted).length;
  }

  it("plays through a new context after another app interrupts it", async () => {
    const { playClip, THUD_CLIP } = await loadFreshSounds();
    const [interrupted] = FakeAudioContext.instances;
    interrupted.state = "interrupted";

    playClip({ clip: THUD_CLIP });
    await settle();

    const current = FakeAudioContext.instances.at(-1);
    expect(current).not.toBe(interrupted);
    expect(current?.state).toBe("running");
    expect(startedClips(current)).toBe(1);
    expect(interrupted.state).toBe("closed");
  });

  it("replaces an interrupted context at most once per tap", async () => {
    const { pickFeedbackTicks, playClip } = await loadFreshSounds();
    FakeAudioContext.instances[0].state = "interrupted";
    FakeAudioContext.isAudioTaken = true;

    // Check on a full match: one tap, four clips.
    for (const tick of pickFeedbackTicks(4, 0)) playClip(tick);
    expect(FakeAudioContext.instances).toHaveLength(2);

    await settle();
    for (const tick of pickFeedbackTicks(4, 0)) playClip(tick);
    expect(FakeAudioContext.instances).toHaveLength(3);
  });

  it("stays quiet, not broken, when iOS refuses a new context", async () => {
    const { playClip, THUD_CLIP } = await loadFreshSounds();
    FakeAudioContext.instances[0].state = "interrupted";
    FakeAudioContext.isUnavailable = true;

    expect(() => playClip({ clip: THUD_CLIP })).not.toThrow();

    FakeAudioContext.isUnavailable = false;
    await settle();
    playClip({ clip: THUD_CLIP });
    expect(startedClips(FakeAudioContext.instances.at(-1))).toBe(1);
  });

  it("lets go of the audio while hidden and takes it back on the next tap", async () => {
    const { playClip, THUD_CLIP } = await loadFreshSounds();
    const [context] = FakeAudioContext.instances;
    playClip({ clip: THUD_CLIP });
    await settle();
    expect(context.state).toBe("running");

    setPageVisibility("hidden");
    await settle();
    expect(context.state).toBe("suspended");

    setPageVisibility("visible");
    playClip({ clip: THUD_CLIP });
    await settle();
    expect(context.state).toBe("running");
    expect(startedClips(context)).toBe(2);
    expect(FakeAudioContext.instances).toHaveLength(1);
  });

  it("resumes on the first tap back even if the suspend hasn't landed yet", async () => {
    const { playClip, THUD_CLIP } = await loadFreshSounds();
    const [context] = FakeAudioContext.instances;
    playClip({ clip: THUD_CLIP });
    await settle();

    // iOS froze the page before suspend() settled, so the tap still reads "running".
    setPageVisibility("hidden");
    setPageVisibility("visible");
    playClip({ clip: THUD_CLIP });
    await settle();

    expect(context.state).toBe("running");
  });

  it("drops clips still waiting to play when the page is hidden", async () => {
    const { playClip, WIN_CLIP } = await loadFreshSounds();
    const [context] = FakeAudioContext.instances;
    playClip({ clip: WIN_CLIP, delayMs: 650 });

    setPageVisibility("hidden");

    expect(context.sources[0].isStopped).toBe(true);
  });

  it("stays silent after a failed load, instead of half-working", async () => {
    fetchSpy.mockImplementation((input) =>
      String(input).endsWith(LOSE_CLIP)
        ? Promise.reject(new Error("offline"))
        : Promise.resolve(new Response(new Blob())),
    );
    const { playClip, THUD_CLIP } = await loadFreshSounds();
    const [context] = FakeAudioContext.instances;

    playClip({ clip: THUD_CLIP });

    expect(startedClips(context)).toBe(0);
    expect(context.state).toBe("closed");
  });
});
