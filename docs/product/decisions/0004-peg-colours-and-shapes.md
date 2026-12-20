# 0004 — Peg colours and shapes work for colour-blind players

- **Updated:** 2026-12-20

## Context

The code is made only of colours. Players with colour blindness mix up pairs such as red/green, blue/purple and purple/pink, and then cannot read their own guesses. Hue alone fails them because the colours they confuse often look about equally bright. Some players also want to play without hue: as a harder challenge, for fun, or because it gives them no help at all.

## Decision

Rules, in priority order:

1. **A colour always has the same shape**, on every difficulty.
2. **The six-colour set (Easy, Classic) is one colour-blind players tell apart well, with no pair that looks alike to players with typical vision.**
3. **The seventh colour (Classic 7) is pink, not blue.** Blue would bring in blue/purple, the worst pair in the palette, a level sooner than it has to come. Blue is the eighth colour (Classic 8, Hard). Pink's close pairs (purple, orange) already have the most different outlines.
4. **The four-colour set (Easy 4, Classic 4) is the one that is easiest to tell apart:** red, yellow, cyan and purple. All four are in the six-colour set, so the step up to Easy or Classic only adds colours.
5. **Every palette is sorted like a rainbow**, so a colour's digit can differ between difficulties.

| Colour | Shape    | Easy 4 / Classic 4 | Easy / Classic | Classic 7 | Classic 8 / Hard 8 |
| ------ | -------- | ------------------ | -------------- | --------- | ------------------ |
| red    | triangle | 1                  | 1              | 1         | 1                  |
| orange | square   | —                  | 2              | 2         | 2                  |
| yellow | star     | 2                  | 3              | 3         | 3                  |
| green  | plus     | —                  | 4              | 4         | 4                  |
| cyan   | heart    | 3                  | 5              | 5         | 5                  |
| blue   | diamond  | —                  | —              | —         | 6                  |
| purple | crescent | 4                  | 6              | 6         | 7                  |
| pink   | drop     | —                  | —              | 7         | 8                  |

Worst pair per vision type for the candidate six-colour sets (OKLab distance ×100, Machado 2009 at full severity; higher is easier to tell apart):

| Vision       | Cyan + purple (chosen) | Blue + purple     | Cyan + blue       |
| ------------ | ---------------------- | ----------------- | ----------------- |
| Typical      | green/cyan 17.7        | blue/purple 14.5  | green/cyan 17.7   |
| Protanopia   | orange/green 11.6      | orange/green 11.6 | orange/green 11.6 |
| Deuteranopia | orange/green 9.9       | blue/purple 7.0   | orange/green 9.9  |
| Tritanopia   | green/cyan 9.4         | green/blue 8.0    | green/blue 8.0    |

The chosen set has the best worst pair of all 28. Dropping green or orange forces pink in beside cyan or purple, and cyan/pink is 8.0 under deuteranopia. Cyan/purple is ≥ 25 under every vision type.

The same for four-colour sets. The chosen one has the best worst pair of all 70:

| Vision       | Red, yellow, cyan, purple (chosen) | Red, yellow, cyan, blue | Red, yellow, green, cyan | Red, orange, yellow, green |
| ------------ | ---------------------------------- | ----------------------- | ------------------------ | -------------------------- |
| Typical      | red/purple 26.3                    | cyan/blue 19.4          | green/cyan 17.7          | red/orange 17.8            |
| Protanopia   | yellow/cyan 23.6                   | cyan/blue 19.8          | yellow/green 12.1        | orange/green 11.6          |
| Deuteranopia | cyan/purple 25.4                   | cyan/blue 19.9          | red/green 13.8           | orange/green 9.9           |
| Tritanopia   | yellow/cyan 21.7                   | cyan/blue 15.7          | green/cyan 9.4           | red/orange 13.4            |

**The pegs are about equally strong, so none outshines the rest.** Strength is OKLCH chroma. Cyan can't go much above 0.14 on an sRGB screen, so the strong colours come down instead: the strongest, red, purple and blue, have 0.18, 1.4 times the weakest, cyan at 0.13. Red was once 0.24 and dominated, most of all on the four-colour levels. Less chroma alone moves colours closer together, so each peg also got a small nudge in lightness and hue that keeps the pairs apart.

**Pegs** in Settings is picked in two parts: a **mark** (**Plain**, the default, **Shape**, **Numbers** or **Pets**) and a **Colour** switch, on by default. The marks are tiles that each show three real pegs as the switch leaves them, so the player sees the combination before choosing it. Every combination can be played.

**Plain pegs without Colour are greys**, told apart only by how light they are. The level's palette runs from dark to light in even steps, so Easy 4 gets four greys far apart and Hard 8 eight close ones. A colour's grey can therefore differ between levels, like its number. A thin mid-grey ring keeps the darkest peg from reading as an empty hole on dark boards, and the lightest from fading into light ones. The greys are the same in both Appearances.

With Colour off, every marked peg is the same neutral plastic with a thin dark ring, and only the moulded mark tells the pegs apart, on the board, in the revealed code, on the palette buttons and in hints (0011). The plastic follows the Appearance (0006), on the board too: **ivory with a dark recess in Light, slate with an ivory recess in Dark.**

- **The pairs people confuse most get the most different outlines:** red ▲ / green ✚, cyan ♥ / blue ◆, blue ◆ / purple ☾, purple ☾ / pink 💧, orange ■ / pink 💧 (the closest pair under tritanopia).
- **Pegs stay round; only the head carries the shape.** The shape is moulded, not printed (0001): a recess drawn as a fill with a lower lip that catches the light. On colour pegs and ivory the fill is 72% black and the lip light: at 55% the shape read as faded print, and purple, red and blue fell to about 3:1 against the peg (purple 2.8). At 72% every colour clears 3:1 (purple 3.5, red 3.5, blue 4.6). On slate the fill is ivory and the lip dark, since a light lip under a light fill merges into it. It adds no motion.
- **The shapes look equally big, so none outshines the rest.** Size is judged by √(area × hull area), where the hull is the outline of a rubber band stretched around the shape: area alone ignores how far a star's points reach. Five shapes score 155 to 162 in their 24×24 box. The crescent (141) is set lower by eye, because its height makes it look too big at 160.
- **The triangle has 0.8 of the square's area** (135 to 169), because they sit side by side in the rainbow and a triangle looks about 19% bigger than a square of the same area ([Pisu et al. 2025](https://doi.org/10.1037/xhp0001322), read off figure 7). The score can't see this: neither shape has a hollow, so it is just their area. Equal looks need a ratio of 0.84, and the peg's outline, which adds more to the triangle, brings 0.8 up to 0.82.
- **A number is the colour's shortcut digit on that level**, so it can differ between levels like the digit does (pink is 7 on Classic 7, 8 on Classic 8). Digits are Western in every language, like the timer.
- **Digits are drawn, not typeset:** one pen stroke each with round ends, in a neat school hand, with a stick 1, an open 4 and a 7 without a crossbar. A font would be the device's own, so the digits would differ between phones and their centring with them. Drawn, they match the pets and look the same everywhere. The pen is wider than the pets' (3 to their 2): a digit has far less ink, so their pen looks thin on it.
- **A pet belongs to a colour on every level**, like a shape: red dog, orange cat, yellow fish, green budgie, cyan rabbit, blue guinea pig, purple turtle, pink hamster. They are the eight most popular pets, most popular first ([research](../../research/2026-12-20-popular-pets.md)), along the rainbow, with one exception: the turtle (6th) and the guinea pig (7th) trade places. Purple is on every level and blue only on those with eight colours, so this way the more popular of the two is seen more. Levels without a colour skip its pet, so the four-colour levels have the dog, fish, rabbit and turtle.
- **Every pet has its own outline**, so no two look alike on a 32px peg without colour, and all eight are drawn with the same pen: only eyes, noses, beaks and the turtle's shell mark are filled. The hamster's face is a pear, widest at its full cheeks, unlike the cat's shield, and the guinea pig is a long loaf with its eye and nose inside the outline, unlike the turtle, whose head sticks out from its dome. Blue and purple, the hardest colours to tell apart, both get a body from the side, so the two face opposite ways: the guinea pig left, the turtle right.
- **Pets are line drawings** at 7/10 of the peg, where shapes take 3/5: at 3/5 the lines get too thin on a phone's 32px peg, and at 4/5 they crowd the rim. Each is centred by eye, not on its box: a box-centred turtle sits low, because its shell is all at the top.
- **The palette keeps its shortcut digit** in a corner badge when shapes or pets show. Number pegs don't need it.

## Alternatives considered

- **Blue + purple in the six-colour set.** Blue/purple is the worst pair in the palette (7.0 under deuteranopia).
- **Cyan + blue in the six-colour set.** Green/blue is 8.0 under tritanopia, and cyan and blue look alike side by side to players with typical vision.
- **Red, orange, yellow and green on the four-colour levels.** Keeps Easy's digits and the four most popular pets, the cat included, but orange/green is 9.9 under deuteranopia, on the levels meant for kids and learners.
- **Red, yellow, green and cyan there.** Looks more varied than the set above, but green/cyan is 9.4 under tritanopia and red/green 13.8 under deuteranopia.
- **Red, yellow, cyan and blue there.** The next best set, but blue is not in the six-colour set, so a player moving up to Easy would lose a colour they know.
- **Starting the rainbow at another colour.** Changes the digits, not which colours look alike.
- **Every peg at the same chroma (0.15).** The most even, but the pegs look faded, and colours move closer together: blue/purple drops to 10.7 with typical vision. Nudging lightness and hue as well wins that back, but turns red brown.
- **Less chroma, with lightness and hue unchanged.** Keeps every colour as it was, only calmer, but orange/green gets harder to tell apart.
- **Letting the nudges go wherever the pairs are furthest apart.** Scores the same, but red turns rusty and cyan glows, so red stays within a few degrees of true red and cyan at its old chroma.
- **Toning down red alone.** Purple then stands out next.
- **Blue as the seventh colour.** It came next in the old tier order, but blue/purple is 7.0 under deuteranopia.
- **The extra colours at the end** so digits 1–6 match on every difficulty. Rainbow order on every level reads better than stable digits.
- **Reassign every shape** to maximise silhouette difference on confusable pairs. Pixel overlap found a slightly better mapping, but it moves almost every shape, and overlap underrates the difference between angular and curved outlines (◆ vs ☾).
- **Non-round pegs** (the whole peg is a square or a star). Gives the clearest outline, but the holes on the board are round and the pegs would no longer fit them.
- **Circle, hexagon, octagon, ✖.** At peg size the first three blur into a circle (and a circle reads as an empty hole); ✖ is ✚ rotated.
- **Shapes that each fill the box about equally.** The heart and the square, which are solid, then look much bigger than the crescent: the heart has 2.2 times its area.
- **Shapes with equal area.** Makes the star and the crescent too big, since their area is small for how far they reach.
- **The triangle and the square at nearly the same score** (148 and 159). In play the triangle looked clearly bigger than the square beside it.
- **Every shape at the same score.** The crescent becomes the tallest shape and stands out: the hull fills in its hollow side, but the eye follows its full height.
- **A colour-blind palette instead of shapes.** Helps one kind of colour blindness at most and changes the look for everyone. Shape works for every kind, and in greyscale too.
- **Weather** (sun, cloud, lightning). The clearest pictures of all, but shared daily results already use ☔, ⛈️ and 🌈 for luck (0012), so the same signs would mean two things.
- **Dice pips.** Suit the plastic, but 6, 7 and 8 pips need a second look at 32px, and they say the same as Numbers.
- **Fruit.** Several are round and look alike without colour: apple, pear, strawberry.
- **Solid areas on the guinea pig and hamster** (a coat patch, ears and cheeks). Easy to tell apart, but the two look heavier than the six line drawings beside them.
- **A snail, a snake or a mouse.** They draw well, and the snake's S looks like no other outline, but none of them is among the eight most popular pets.
- **The pets that are easiest to tell apart on Easy 4.** Leaves the rest in no order a player can see. Dog, fish, rabbit and turtle are easy to tell apart as well.
- **A fixed number per colour.** Stays the same across levels, but then a peg's number and its key disagree, and a level's numbers can skip one.
- **Two switches (Shapes, Colours).** Have no room for a third or fourth mark. The marks are one native radio group, like Board theme (0007).
- **Plain pegs that lock Colour on.** Needed when every peg without colour was the same plastic, but the greys give plain pegs something to tell them apart, and a switch that can't be moved looks broken.
- **The colours' real brightness for the greys.** Red, blue and purple are almost equally bright (OKLCH lightness 0.58, 0.65 and 0.58), so they would look the same.
- **One fixed grey per colour.** Stays the same across levels, but Easy 4 would get greys as close together as Hard 8's.
- **One tile per combination.** Shows all eight choices at once, but takes four rows of a phone's drawer, and every new mark adds two more tiles.
- **A grid of marks by colour.** Any combination in one tap, but two columns of three pegs beside the marks' names are cramped at 320px.
- **Colour / No colour as a segmented control.** Says the same as the switch with more ink, and the drawer's other on/off choices are switches.
- **Greys for the marked pegs too.** The grey alone would tell the pegs apart, so the mark would no longer be what the player reads.
- **Hollow pegs (outline only).** An outlined circle reads as an empty hole.
- **Ivory in Dark appearance too.** The ivory head is the brightest thing on a dark page and glares; even a deeper recess reads as faded print beside it.
- **Slate in both appearances.** Light-mode players chose a light interface, and ivory with a dark recess already reads well there.

## Consequences

- `COLORS` in `src/features/game/logic.ts` is in tier order (a difficulty with N colours uses the first N: orange and green 5th and 6th, pink 7th, blue 8th); `paletteFor()` sorts each palette by `RAINBOW_ORDER`.
- Saved games are checked against their difficulty's palette, so a game holding a colour its palette doesn't offer starts fresh instead of becoming unwinnable.
- Blue/purple (Classic 8 and Hard 8 only) is the hardest pair; the ◆/☾ outlines carry it.
- The README icons in `docs/icons/` copy the peg colours as hex, so they need updating by hand when a peg colour changes.
- The greys are worked out in `getPegFill()` from the level's palette, so a new level size needs no new paints. `Peg.test.ts` fails when two neighbouring greys come too close.
- The neutral pegs' paints are the `--peg-shape-only-*` tokens in `src/index.css`: plain `:root` overrides, switched with the Appearance like the app tokens.
- The saved setting stays one value, a peg style. `PEG_STYLE_PARTS` in `src/features/game/store/settings.ts` places each style as a mark with or without colour; it is a `Record<PegStyle, …>`, so a new style does not typecheck until it is placed.
- `SHAPE_PATHS` in `src/features/game/components/PegShape.tsx` is a `Record<Color, …>`, so a new colour does not typecheck without a shape. `PETS` in `PegMark.tsx` works the same way, and `DIGIT_STROKES` there is a tuple as long as `COLORS`, so a new colour needs a digit too.
- `getPegFill()` in `src/features/game/components/Peg.tsx` picks a peg's fill and `PegMark` (`PegMark.tsx`) draws what is on it; use both for any new place that draws a colour peg.
- Test new shapes in a greyscale screenshot: if you can still play with all colour removed, shape alone does the job.
- To resize a shape, change its path in `SHAPE_PATHS`, not the size of its svg: scaling the svg also scales the outline and the lip, so the moulded edge would differ between shapes. No test guards the sizes; compare all eight side by side, in greyscale and slightly blurred.
- Feedback pegs have no shapes; they are told apart by light vs dark, not by hue.
- Screen-reader labels use colour names ("Add red") in every peg style: colour stays the peg's identity in the game, and no shape or pet names need translating.
- Help text says "peg" and "repeats", not "colour", so one wording holds for every peg style. Level sizes ("6 colours") and screen-reader labels keep "colour". How it works calls the feedback pegs "small", to tell them from the pegs the player places.
- High scores don't record the peg style; it is a display choice.
