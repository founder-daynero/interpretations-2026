# Restyling the site

The site follows the **Interpretations 2026 Visual Identity Guidelines**: the Interpretations palette
(yellow `#FBED21`, black, white), condensed uppercase headlines, the offset-block logo, the SMI logo,
and the vector-line pattern. Every screen can be restyled without touching the logic, because all
colours, fonts and corner sizes come from one place.

## Brand decisions

| Guideline                                    | On the site                                                                                                                                                                                                                                                            |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Palette: yellow `#FBED21`, black, white      | Tokens in `globals.css`. Light mode is white with black actions; dark mode is black with yellow                                                                                                                                                                        |
| Headings in Abolition                        | **Abolition** from `src/fonts/` (the supplied trial build, "Abolition Test", which only has letters, digits and `, - .`; **Anton** fills in any other character). Needs a web licence before launch                                                                    |
| Acumin Variable Concept (Condensed, Regular) | **Acumin Variable Concept** from `src/fonts/`: Regular for text, Condensed (`font-stretch: 75%`) for subheads, buttons and labels. Trimmed to weights 300 to 800 and widths 60 to 100% (148 KB). Adobe Fonts licences don't cover self-hosting, so confirm the licence |
| Logo: don't retype, stretch, fade or shadow  | The supplied artwork, cut from the guidelines PDF into `public/brand/` (`Logo` in `components/Brand.tsx`). Black 2026 block on light pages, white on dark, as the constraints page asks                                                                                |
| SMI logo stays on every piece                | Site footer, welcome screen, posters and the postcard, always on white                                                                                                                                                                                                 |
| Vector-line pattern                          | `public/brand/pattern-lines.png`, used as a tintable mask (`.brand-lines`) on the welcome screens, the next-stop card, interest tiles and posters                                                                                                                      |
| Srishti map (black plate, white buildings)   | Both maps use a fixed black plate: white buildings with pink outlines, route in yellow, "You are here" in pink                                                                                                                                                         |
| Cluster colours                              | Taken from the sister-show palettes (Interim pink, Intersections teal, gold and cyan, plus violet, orange and light pink)                                                                                                                                              |

Fonts are loaded in `src/app/layout.tsx` (`next/font/local`) and mapped to `--font-heading`,
`--font-sub` and `--font-body` in `globals.css`. To swap in the full, licensed Abolition, replace
`src/fonts/AbolitionTest-Regular.woff2` and its path in `layout.tsx`. The postcard image still uses
Anton and Barlow from Google Fonts, because its image renderer can't read WOFF2 or variable fonts.

## Where the look lives

| File                            | What it controls                                                                                        |
| ------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `src/app/globals.css` (`:root`) | Colour tokens (light and dark), corner radii. Change a value here and every screen follows              |
| `src/lib/theme.ts`              | The same brand colours for canvas drawing (badges, posters, mascots) and the phone's browser bar colour |
| `src/app/layout.tsx`            | Fonts (`next/font/google`: Anton for headlines, Barlow Condensed for subheads, Barlow for text)         |
| `src/components/ui.tsx`         | Shared buttons, cards, chips. Restyle these and most screens change with them                           |
| `src/components/Brand.tsx`      | The Interpretations logo and the SMI logo                                                               |
| `public/brand/`                 | Logo, SMI logo and line-pattern artwork from the guidelines                                             |
| `src/components/map3d/`         | The 3D campus map (scenery colours are in `readPalette` in `CampusScene.tsx`)                           |

Keep `globals.css` and `theme.ts` in step: a colour changed in one should change in the other.

## Working from Figma or Figma Make

1. Design the key screens in Figma at phone width (390 × 844) first, then desktop. Use Figma
   variables (or styles) for colours, type and radii, named like the tokens here (`blue` = primary, black/yellow; `coral` = highlight, yellow;
   `ink`, `paper`, `bg`, `card`, `line`, `muted`): that turns most of the restyle into a token swap.
2. Share with whoever applies it (Claude or a developer): a Figma link with view access, or exported
   frames (PNG at 2×) plus the variables (Figma → Variables → export, or a screenshot of the table). A
   Figma Make prototype link works too: its generated code is used as a reference, not pasted in,
   because the app's screens are wired to the database and the 3D map.
3. Changes land as a normal PR with before and after screenshots of each screen.

Screens to cover: start (onboarding and interest picker), journey, map, project badge tap, scrapbook and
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
