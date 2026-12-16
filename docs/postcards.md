# Visitor sign-in and journey postcards

## The visitor flow

1. **Welcome**: pick the gate, then "Pick your interests".
2. **Sign in** (optional): Google (and Apple, when set up), an email link, or "Skip, no email needed".
   Signing in only keeps the plan (and the scrapbook) on any phone. The wording lives in `src/lib/copy.ts`.
3. **Pick interests** on one page, then the journey.

## The postcard

Every visitor has a postcard of their journey on the site: the stops, and a sash of every mascot badge
they collected. It opens from an envelope, flips over, its mascots say hi, and it shares as a picture
on WhatsApp or as a story-sized image. Nothing is emailed; visitors share it themselves.

Where visitors find it:

- **My plan**: "See my postcard" at the end of the journey, and "Open my postcard" on the "You saw every
  stop" card.
- **Scrapbook**: "See my postcard" once they have a badge.
- **Account page**: "Your postcard".

The button asks the database for the visitor's postcard token (`my_postcard()`, made on first use) and
opens `/postcard/<token>`. The page and its image (`/postcard/<token>/card`) are built on the server, so
the host needs `SUPABASE_SERVICE_ROLE_KEY`. To preview the design without a database, run the app without
Supabase keys and open `/postcard/000000000000000000000000`.

**Admin → Reports → Journey postcards** shows how many visitors have opened theirs.

## Database

`20261128000004_postcards.sql` made the `postcards` table. `20261216000002_postcards_on_site.sql` drops the
email address and send status from it, removes `set_postcard()` and adds `my_postcard()`. Run it in the
Supabase SQL editor if migrations aren't applied automatically.
