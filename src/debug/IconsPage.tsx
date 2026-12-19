import { paths } from "@/app/paths";
import { BlueskyIcon } from "@/components/icons/BlueskyIcon";
import { BullIcon } from "@/components/icons/BullIcon";
import { GitHubIcon } from "@/components/icons/GitHubIcon";
import { ThreadsIcon } from "@/components/icons/ThreadsIcon";
import { XIcon } from "@/components/icons/XIcon";
import { DailyCalendarIcon } from "@/features/daily/components/DailyCalendarIcon";
import { getPegFill, PEG_CLASS } from "@/features/game/components/Peg";
import { PegDigit, PegMark } from "@/features/game/components/PegMark";
import { PegShape } from "@/features/game/components/PegShape";
import { COLORS, paletteFor } from "@/features/game/logic";
import { cn } from "@/utils/cn";
import type { ReactNode } from "react";
import { Link } from "react-router";

/*
 * Developer page, unlinked: every icon drawn for this project, as opposed to
 * the ones that come from lucide-react. Copy is English only on purpose (see
 * copilot-instructions.md).
 */

type Icon = {
  name: string;
  source: string;
  render: (className: string) => ReactNode;
};

type Group = {
  title: string;
  note: string;
  icons: Icon[];
};

// Close to the size the app draws them at, then large enough to inspect.
const SIZE_CLASSES = ["size-6", "size-10"];

// The level with every colour, so its palette shows every digit a peg can have.
const FULL_LEVEL = "classic8";
const NUMBER_PALETTE = paletteFor(FULL_LEVEL);

const GROUPS: Group[] = [
  {
    title: "Brand",
    note: "Line drawings on Lucide's 24×24 grid, in the text colour.",
    icons: [
      {
        name: "Bull",
        source: "src/components/icons/BullIcon.tsx",
        render: (className) => <BullIcon className={className} />,
      },
      {
        name: "Favicon",
        source: "public/favicon.svg",
        render: (className) => (
          <img
            src={`${import.meta.env.BASE_URL}favicon.svg`}
            alt=""
            className={className}
          />
        ),
      },
      {
        name: "Daily calendar",
        source: "src/features/daily/components/DailyCalendarIcon.tsx",
        render: (className) => <DailyCalendarIcon className={className} />,
      },
    ],
  },
  {
    title: "Peg shapes",
    note: "One silhouette per colour, moulded into the peg head (0004). Both peg style: on the colour.",
    icons: COLORS.map((color) => ({
      name: color,
      source: "src/features/game/components/PegShape.tsx",
      render: (className) => (
        <span
          className={cn(
            "grid place-items-center rounded-full",
            PEG_CLASS[color],
            className,
          )}
        >
          <PegShape color={color} className="size-3/5" />
        </span>
      ),
    })),
  },
  {
    title: "Peg shapes, Shape style",
    note: "The same shapes as the Shape peg style draws them, following the Appearance: ivory with a dark recess in Light, slate with an ivory recess in Dark (0004).",
    icons: COLORS.map((color) => ({
      name: color,
      source: "src/features/game/components/PegShape.tsx",
      render: (className) => (
        <span
          className={cn(
            "grid place-items-center rounded-full",
            getPegFill(color, "shape", FULL_LEVEL).className,
            className,
          )}
        >
          <PegShape color={color} isShapeOnly className="size-3/5" />
        </span>
      ),
    })),
  },
  {
    title: "Peg greys",
    note: "Plain pegs without colour: even steps over the level's palette, so these are Classic 8's, the closest together (0004).",
    icons: NUMBER_PALETTE.map((color, index) => ({
      name: `${index + 1} ${color}`,
      source: "src/features/game/components/Peg.tsx",
      render: (className) => {
        const fill = getPegFill(color, "grey", FULL_LEVEL);

        return (
          <span
            style={fill.style}
            className={cn("rounded-full", fill.className, className)}
          />
        );
      },
    })),
  },
  {
    title: "Peg numbers",
    note: "A number is the colour's place on the level in play, so these are digits, not colours (0004). On the Numbers peg style's plastic.",
    icons: NUMBER_PALETTE.map((color, index) => ({
      name: String(index + 1),
      source: "src/features/game/components/PegMark.tsx",
      render: (className) => (
        <span
          className={cn(
            "grid place-items-center rounded-full",
            getPegFill(color, "numbers", FULL_LEVEL).className,
            className,
          )}
        >
          <PegDigit digit={index + 1} isOnColor={false} />
        </span>
      ),
    })),
  },
  {
    title: "Peg numbers, on colour",
    note: "The same digits with Colour on, on the colours that have them on Classic 8.",
    icons: NUMBER_PALETTE.map((color, index) => ({
      name: `${index + 1} ${color}`,
      source: "src/features/game/components/PegMark.tsx",
      render: (className) => (
        <span
          className={cn(
            "grid place-items-center rounded-full",
            getPegFill(color, "colorNumbers", FULL_LEVEL).className,
            className,
          )}
        >
          <PegDigit digit={index + 1} isOnColor />
        </span>
      ),
    })),
  },
  {
    title: "Peg pets",
    note: "One pet per colour, as the Pets peg style draws them on the same plastic (0004).",
    icons: COLORS.map((color) => ({
      name: color,
      source: "src/features/game/components/PegMark.tsx",
      render: (className) => (
        <span
          className={cn(
            "grid place-items-center rounded-full",
            getPegFill(color, "pets", FULL_LEVEL).className,
            className,
          )}
        >
          <PegMark color={color} pegStyle="pets" />
        </span>
      ),
    })),
  },
  {
    title: "Peg pets, on colour",
    note: "The same pets with Colour on, in the dark recess the shapes have on colour pegs (0004).",
    icons: COLORS.map((color) => ({
      name: color,
      source: "src/features/game/components/PegMark.tsx",
      render: (className) => (
        <span
          className={cn(
            "grid place-items-center rounded-full",
            getPegFill(color, "colorPets", FULL_LEVEL).className,
            className,
          )}
        >
          <PegMark color={color} pegStyle="colorPets" />
        </span>
      ),
    })),
  },
  {
    title: "Logos",
    note: "Other companies' marks, for the share buttons and the source link.",
    icons: [
      {
        name: "X",
        source: "src/components/icons/XIcon.tsx",
        render: (className) => <XIcon className={className} />,
      },
      {
        name: "Threads",
        source: "src/components/icons/ThreadsIcon.tsx",
        render: (className) => <ThreadsIcon className={className} />,
      },
      {
        name: "Bluesky",
        source: "src/components/icons/BlueskyIcon.tsx",
        render: (className) => <BlueskyIcon className={className} />,
      },
      {
        name: "GitHub",
        source: "src/components/icons/GitHubIcon.tsx",
        render: (className) => <GitHubIcon className={className} />,
      },
    ],
  },
];

/*
 * The README's icons live in docs/icons, outside the build. They are listed in
 * `pnpm dev` only: the service worker precaches every built file, so bundling
 * them here would make every player download art that only GitHub shows.
 */
const README_ICON_SVGS: Record<string, string> = import.meta.env.DEV
  ? import.meta.glob<string>("/docs/icons/*.svg", {
      eager: true,
      query: "?raw",
      import: "default",
    })
  : {};

/*
 * Each icon carries a light palette behind this media query, and a page can't
 * set the colour scheme of an <img>. To show both palettes whatever the
 * developer's own scheme is, the query is swapped for one that always or
 * never matches.
 */
const LIGHT_SCHEME_QUERY = "(prefers-color-scheme: light)";

// GitHub's page colour in its light and dark themes.
const README_SCHEMES = [
  { backdropClass: "bg-white", query: "all" },
  { backdropClass: "bg-[#0d1117]", query: "not all" },
];

const toDataUrl = (svg: string, query: string) =>
  `data:image/svg+xml,${encodeURIComponent(svg.replace(LIGHT_SCHEME_QUERY, query))}`;

// 20px in the feature list, 24px in a heading, then large enough to inspect.
const README_SIZES = [20, 24, 48];

const listClass = "grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3";

const tileClass = "flex flex-col gap-2 rounded-lg bg-card p-3";

export function IconsPage() {
  return (
    <div className="flex flex-col gap-8 pb-12">
      <meta name="robots" content="noindex" />
      <div className="flex flex-col gap-1">
        <Link
          to={paths.debug}
          className="text-sm text-subtle underline underline-offset-4 hover:text-foreground"
        >
          All debug pages
        </Link>
        <h2 className="text-2xl font-bold tracking-tight text-heading">
          Icons
        </h2>
        <p className="text-sm text-subtle">
          Every icon drawn for this project. The rest come from lucide-react.
        </p>
      </div>
      {GROUPS.map(({ title, note, icons }) => (
        <section key={title} className="flex flex-col gap-3">
          <div className="flex flex-col gap-0.5">
            <h3 className="text-lg font-bold text-heading">{title}</h3>
            <p className="text-sm text-subtle">{note}</p>
          </div>
          <ul className={listClass}>
            {icons.map(({ name, source, render }) => (
              <li key={name} className={tileClass}>
                <div className="flex h-10 items-center gap-4 text-heading">
                  {SIZE_CLASSES.map((sizeClass) => (
                    <span key={sizeClass} className="contents">
                      {render(sizeClass)}
                    </span>
                  ))}
                </div>
                <span className="text-sm font-semibold text-heading">
                  {name}
                </span>
                <code className="text-xs break-all text-subtle">{source}</code>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {/* The flag, not the list's length: it lets the build drop this section. */}
      {import.meta.env.DEV && (
        <section className="flex flex-col gap-3">
          <div className="flex flex-col gap-0.5">
            <h3 className="text-lg font-bold text-heading">README</h3>
            <p className="text-sm text-subtle">
              Shown by GitHub only, so they are left out of the build and this
              section exists in pnpm dev only. Each follows the reader's colour
              scheme: the light palette is on GitHub's light page colour, the
              dark one on its dark.
            </p>
          </div>
          <ul className={listClass}>
            {Object.entries(README_ICON_SVGS).map(([path, svg]) => (
              <li key={path} className={tileClass}>
                {README_SCHEMES.map(({ backdropClass, query }) => (
                  <div
                    key={backdropClass}
                    className={cn(
                      "flex items-center gap-3 rounded-md p-2",
                      backdropClass,
                    )}
                  >
                    {README_SIZES.map((size) => (
                      <img
                        key={size}
                        src={toDataUrl(svg, query)}
                        width={size}
                        height={size}
                        alt=""
                      />
                    ))}
                  </div>
                ))}
                <code className="text-xs break-all text-subtle">
                  {path.slice(1)}
                </code>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
