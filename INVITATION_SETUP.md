# Private invitation links

Each invitation is created with a random URL token and a separate six-digit PIN. The PIN is stored as an HMAC hash. After a correct PIN is entered, the server records an HMAC of that browser's local device ID. A different browser profile/device is denied.

This is a first-browser lock, not proof of a person's real-world identity or hardware-level security. Send the PIN separately from the link. Clearing browser storage or changing browser/device requires the owner to reset that invitation.

The current invitation is a Vite static site, so its JavaScript bundle and media files are still publicly downloadable. This flow blocks ordinary viewing through the page until activation, but it is not a confidentiality boundary against someone inspecting the site's files. For truly private event details or media, those details/assets must also be served from authenticated server routes or private storage after activation.

## 1. Create the Supabase table

Create a Supabase project, open **SQL Editor**, and run `supabase/schema.sql`.

## 2. Configure Vercel

In Vercel project settings, add these Production environment variables:

- `SUPABASE_URL`: the project's URL
- `SUPABASE_SECRET_KEY`: the project's server-only secret key (`sb_secret_...`), never the publishable key
- `INVITATION_PEPPER`: a private random value of at least 32 characters

Keep `SUPABASE_SECRET_KEY` and `INVITATION_PEPPER` out of the frontend and Git. Redeploy after adding them.

## 3. Create guest links

Copy `guests.example.json` to `guests.json` and replace the sample names and phone numbers. Use an Indonesian number such as `081234567890` or `+6281234567890`. Put the same Supabase URL, secret key, and pepper in a local `.env.local` file. Keep that file and guest names private; `.gitignore` excludes them.

Run from the project directory:

```powershell
node --env-file=.env.local scripts/create-invitations.mjs
```

The script writes `generated-invitations.csv` with each guest name, phone, private link, PIN, prefilled WhatsApp message, and clickable WhatsApp action. That file is ignored by Git. Share each link and its PIN separately. The link becomes active only after a valid PIN is entered; first successful activation binds it to that browser.

To add guests later, add their names and phone numbers to `guests.json` while keeping the existing entries there. For automatic updates while editing, start the watcher from this project folder and leave its terminal open:

```powershell
npm run guests:watch
```

Each time you save `guests.json`, it creates invitations for new names and updates the CSV with WhatsApp actions. Names are matched case-insensitively; if two guests share a name, make each entry distinct (for example, `Ayu (Office)`). Keep `generated-invitations.csv` closed in Excel while it is updating. Press `Ctrl+C` to stop the watcher. You can still run `node --env-file=.env.local scripts/create-invitations.mjs` for a one-time update.

## 4. Reset a guest's device

If a guest changes device or activated the wrong browser, run:

```powershell
node --env-file=.env.local scripts/reset-invitation-device.mjs "PASTE_THE_GUEST_LINK_HERE"
```

The script keeps the link, creates a new PIN, and clears the device lock. Send the new PIN privately.
