# Restyling the site

The current look is a placeholder until the brand identity is set. Every screen can be restyled
without touching the logic, because all colours, fonts and corner sizes come from one place.

## Where the look lives

| File                            | What it controls                                                                                        |
| ------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `src/app/globals.css` (`:root`) | Colour tokens (light and dark), corner radii. Change a value here and every screen follows              |
| `src/lib/theme.ts`              | The same brand colours for canvas drawing (badges, posters, mascots) and the phone's browser bar colour |
| `src/app/layout.tsx`            | Fonts (`next/font/google`: Syne for headings, Inter for text). Swap the import to change them           |
| `src/components/ui.tsx`         | Shared buttons, cards, chips. Restyle these and most screens change with them                           |
| `src/components/map3d/`         | The 3D campus map (scenery colours are in `CampusScene.tsx`)                                            |

Keep `globals.css` and `theme.ts` in step: a colour changed in one should change in the other.

## Working from Figma or Figma Make

1. Design the key screens in Figma at phone width (390 × 844) first, then desktop. Use Figma
   variables (or styles) for colours, type and radii, named like the tokens here (`blue`, `coral`,
   `ink`, `paper`, `bg`, `card`, `line`, `muted`): that turns most of the restyle into a token swap.
2. Share with whoever applies it (Claude or a developer): a Figma link with view access, or exported
   frames (PNG at 2×) plus the variables (Figma → Variables → export, or a screenshot of the table). A
   Figma Make prototype link works too: its generated code is used as a reference, not pasted in,
   because the app's screens are wired to the database and the 3D map.
3. Changes land as a normal PR with before and after screenshots of each screen.

Screens to cover: start (onboarding and swipe cards), journey, map, project badge tap, scrapbook and
poster share, account, and the admin (login, events, rooms, tags, team, reports).

## What doesn't need code

Content is edited in the admin, not in code: project titles and rooms, live events, gate tags, team
access, the 360° and 3D scan URLs, and the settings. Mascot and poster images are set per project
(`mascot_url`, `poster_url`).

## Media formats

| Media                    | Format                                                                       |
| ------------------------ | ---------------------------------------------------------------------------- |
| Photos, posters, mascots | JPG or WebP (PNG if transparent), about 2000 px on the long edge, under 1 MB |
| 360° photo               | Equirectangular JPG, 2:1 (for example 5760 × 2880)                           |
| 360° video               | MP4, H.264, 2880 × 1440, a few MB (the script makes this)                    |
| 3D scan (Gaussian splat) | `.splat`, under 15 MB                                                        |

The full 360° and splat workflow is in [media-pipeline.md](media-pipeline.md). Upload files to
Supabase Storage (public bucket `media`) and paste the public URL into the admin.
