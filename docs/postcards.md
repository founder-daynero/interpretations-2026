# Visitor sign-in and journey postcards

## The visitor flow

1. **Welcome**: pick the gate, then "Pick your interests".
2. **Sign in**: Google (and Apple, when set up), email, or "Continue as a guest". A note hints that
   signing in brings a surprise after the show. The wording lives in `src/lib/copy.ts`.
   - **Email** only saves where the postcard goes. There is no inbox step, so nobody gets stuck at the
     gate. Badges stay on the phone, as for guests. The Account page can still send a sign-in link to
     move badges to another phone.
   - **Google or Apple** links the account to the visitor's session (badges carry over) and uses the
     account's email for the postcard.
3. **Pick interests** on one page, then the journey.

Visitors can change or cancel the postcard address on the Account page.

## The postcard

An image with the journey's stops and a sash of every badge collected, plus the same journey as text.
It is also online at `/postcard/<token>` with a download button. To preview the design without a
database, run the app without Supabase keys and open `/postcard/000000000000000000000000`.

Postcards go out automatically at **8 PM IST on 18, 19 and 20 December** (the cron in `vercel.json`),
and organisers can send queued ones at any time from **Admin → Reports → Journey postcards**.

Safeguards:

- Only visitors who collected at least one badge get a postcard. That needs a tap on a tag at the show, so the form
  can't be used to send mail to random addresses.
- Each address gets one postcard.
- The address is only used for the postcard. The consent line says so.

## Setup

1. **Email service: Resend.** Sign up at resend.com, then go to Domains → Add domain and add the DNS records it
   shows at your domain registrar. Create an API key under API Keys. The free plan sends 100 emails a day,
   and Pro ($20 a month) sends 50,000 a month.
2. **Vercel → Settings → Environment Variables** (Production), then redeploy:
   - `RESEND_API_KEY`: the key from step 1
   - `POSTCARD_FROM`: e.g. `Interpretations 2026 <postcards@yourdomain>` (on the verified domain)
   - `SUPABASE_SERVICE_ROLE_KEY`: Supabase → Project Settings → API Keys → `service_role` (secret)
   - `CRON_SECRET`: any long random string
3. **Database**: migration `20261128000004_postcards.sql` adds the `postcards` table. It applies on
   merge if the Supabase GitHub integration deploys migrations; otherwise run it in the SQL editor.

The admin Reports page shows what is still missing.
