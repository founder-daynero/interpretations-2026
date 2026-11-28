# NFC tags and QR codes

Tags hold nothing but a link. A lost or broken tag is cheap to replace, and every tag has a printed
QR code with the same link for phones without NFC.

## Links

| Tag                     | Link                         | What happens                                                       |
| ----------------------- | ---------------------------- | ------------------------------------------------------------------ |
| Gate (one per entry)    | `https://<site>/g/<gate-id>` | Logs the gate scan, then opens onboarding or the visitor's journey |
| Badge (one per project) | `https://<site>/t/<token>`   | Collects that project's badge (server checks the token and timing) |

Gate ids are in the admin (`main`, `rizq`, and `north` and `west` until confirmed). Badge tokens are
16 hex characters, generated per project by the database and listed in the admin; they are never
visible to visitors' phones. Admins can add spare tags or rotate a token if a photo of a tag circulates.

**Until the NTAG213 tags arrive**, print the QR codes from the admin and use those. The dry run at the
7th Semester show can run on QR codes alone. In previews without a database, `/t/demo-12` collects
project 12's badge for testing.

## Writing NTAG213 tags

NTAG213 has 144 bytes of user memory. A URL record stores `https://` as a one-byte prefix, so a link
like `https://interpretations.example.app/t/3f9c2a1b7d4e8f60` (about 50 characters) fits comfortably.
Keep the production domain short.

1. Install **NFC Tools** (Android or iPhone).
2. Write → Add a record → URL/URI → paste the link from the admin.
3. Write, then tap the tag to test it opens the site.
4. Once tested, lock the tag (Other → Lock tag) so it can't be overwritten. Locking is permanent.
5. Label the back of each tag with the project number or gate id.

iPhones (XS and later) and Android phones open the link from the tag without an app. On Android
Chrome, the project page also has a **Scan badge tag** button that reads tags with Web NFC.

## Placement

Badge tags go at the back or end of each exhibit only, inside the mascot or on the holographic card.
Together with the minimum time after a gate scan and between badges (set in the admin), this stops
scan-and-leave.
