# 360° video and Gaussian splats

The map has three confusing areas (RIZQ corridors, the ROOH and RAAH passage, the RAS atrium) with a
360° walk-through and a 3D scan each. They show labelled placeholders until a URL is set in
**Admin → Campus and settings → 360° video and 3D scans**.

## From the Insta360 X3 to the site

1. Export each take from Insta360 Studio as **360° (equirectangular), 5760 × 2880, H.265**, with
   FlowState and Direction Lock on. Name it `area_route_take_date.mp4`.
2. Run the script (needs ffmpeg 5+):

   ```bash
   scripts/insta360-to-stills.sh -i RIZQ_north-corridor_t1_2026-12-01.mp4 -s 00:00:12,00:00:31 -w
   ```

   | Output    | What it is                                     | Where it goes                                      |
   | --------- | ---------------------------------------------- | -------------------------------------------------- |
   | `frames/` | 360° frames at 2 per second, stick cropped off | Agisoft Metashape (takes 360° directly)            |
   | `views/`  | 8 flat 90° views per frame around the horizon  | COLMAP, then Jawset Postshot or Nerfstudio         |
   | `stills/` | Full 360° stills at the junction pauses (`-s`) | Upload; set as the area's 360° URL with type Photo |
   | `web/`    | 2880 × 1440 H.264 clip, a few MB               | Upload; set as the area's 360° URL with type Video |

   Options: `-f` frames per second, `-v 6` for six views, `-p -15` to tilt views down, `-n` how much
   of the bottom to crop (default 12%). Run with `-h` for all of them.

3. Train the splat on an NVIDIA GPU with 8 GB or more, then clean, crop and compress it in
   SuperSplat to **under 15 MB**. Export `.splat` (the viewer loads `.splat` files).
4. Upload the files to Supabase Storage (a public bucket such as `media`) and paste the public URLs
   into the admin. Phones see them within a minute.

`media/` is git-ignored, so the script's output never ends up in the repository.

If an area isn't ready by 8 December, leave the 360° still there and the splat URL empty: the
placeholder scan stays labelled as such.
