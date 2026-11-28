# OneExchange

(Formerly Mantou. The repository, Firebase project and saved data keep the old name, so existing accounts and backups still work.)

An all-in-one app for an exchange semester at IE University in Madrid: budget and bill splitting, trips, flights, places to stay, timetable, deadlines, the IE 2026–27 calendar, a document wallet, packing lists, emergency info, saved places and a journal.

It's a website you add to your home screen. It works the same on iPhone and Android, and it opens offline.

- **Your own data** (budget, timetable, documents, notes) is saved to your Google account, with a copy on the phone so it opens offline. Only you can see it. **More › Settings › Export backup** saves a file. **Import backup** adds what's missing from a file and never deletes anything.
- **Shared trips** are stored online so the friends on them can see them. Friends join from an invite link and sign in with Google.

## Put it online with GitHub Pages

1. In this repository on GitHub, go to **Settings › Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, then pick `main` and `/ (root)`, and save.
3. After a minute the app is live at `https://<your-username>.github.io/<repo-name>/`.

To install it on a phone, open that link:
- **iPhone (Safari):** tap Share, then **Add to Home Screen**.
- **Android (Chrome):** tap the ⋮ menu, then **Add to Home screen** or **Install app**.

## Switch on accounts and shared trips (free Firebase project)

Everyone signs in with Google. Each person's data is saved to their own account, so they can switch phones, and you can see who has signed up.

1. Go to https://console.firebase.google.com, click **Create a project**, and give it a name.
2. **Build › Authentication › Get started › Sign-in method:** turn on **Google**. Anonymous can stay on for older phones.
3. **Build › Firestore Database › Create database:** pick a location near you, such as `eur3` or `europe-southwest1` (Madrid), and start in **production mode**.
4. In Firestore, open the **Rules** tab, replace everything with the contents of [`firestore.rules`](firestore.rules), and click **Publish**. Do this again whenever `firestore.rules` changes.
5. **Project settings (gear icon) › General › Your apps:** click the web icon `</>`, register an app (no hosting needed), and copy the `firebaseConfig` values.
6. Paste them into [`config.js`](config.js) so it reads `window.FIREBASE_CONFIG = { apiKey: "...", authDomain: "...", projectId: "...", appId: "..." };` and commit.
7. **Authentication › Settings › Authorized domains:** add `<your-username>.github.io`.

The Firebase config isn't a password: it's meant to be public. The rules in `firestore.rules` are what keep each person's data private and keep trips limited to the people invited.

If `config.js` is left empty, the app runs without accounts and keeps everything on the phone.

## Where the data lives

| Firestore path | What's in it |
| --- | --- |
| `users/{uid}` | Profile (name, email, first and last seen) and settings |
| `users/{uid}/expenses`, `/trips`, `/plans`, `/flights`, `/stays`, `/housing`, `/bucket`, `/classes`, `/deadlines`, `/wallet`, `/packing`, `/contacts`, `/places`, `/journal` | One collection per data type, one document per item |
| `shared/{tripId}` with `expenses` and `plans` | Shared trips and their bills |

- **Who's using it:** the **Authentication › Users** tab lists everyone who has signed up. Each `users/{uid}` doc shows when they last opened the app.
- **Exporting one type of data:** each type is its own collection, so it can be exported on its own. For example, `gcloud firestore export gs://<bucket> --collection-ids=expenses` exports every user's expenses. You can also query one type across all users with a collection-group query.
- **First sign-in on a phone:** anything already saved on that phone moves into the account. If a different person signs in on the same phone, the previous person's data is removed from the phone first. Signing out removes the phone's copy.
- **Offline:** the app keeps working offline, and changes upload when the phone is back online.

The free Spark plan covers a few thousand active users.

## How sharing works

- Starting a shared trip makes you its owner. **Invite friends** makes a link that works for 14 days. Opening it and signing in adds that person to the trip. The owner can **Turn off invite links** at any time, which stops every link sent so far.
- Members can edit the trip details, add plans and expenses, see who owes who, mark payments as settled, and leave the trip. A bill or plan can be changed or removed by whoever added it, or by the owner. Only the owner can remove people or delete the trip.
- Invite links from before this change no longer work. Send a new one.
- Because trips are tied to the Google account, they follow you to a new phone.

## Link your Google Sheets (two-way sync)

The app can stay in step with the WooHoo sheets: expenses with **sPAIN $$$ › Input (Actual)**, Flat hunt with **WooHoo Madrid Exchange Planning › Accommodations**, and Bucket list with **WOOHOO Places to Visit › Bucket List**. A small Google Apps Script, running under your Google account, connects the app to the sheets.

1. Open the budget `.xlsx` in Google Sheets and choose **File › Save as Google Sheets**, keeping it in the WooHoo folder. The script finds the copy by its name. From then on, edit that copy.
2. Go to [script.google.com](https://script.google.com) and click **New project**. Delete what's there and paste in [`sheets-sync/Code.gs`](sheets-sync/Code.gs).
3. On the `TOKEN` line at the top, replace the placeholder with a long random secret.
4. Click **Deploy › New deployment**. Choose **Web app**, set **Execute as: Me** and **Who has access: Anyone**, then click **Deploy**. Approve the permissions; Google warns that the app is unverified because you wrote it yourself. Click **Advanced › Go to project** to continue.
5. Copy the **Web app URL**.
6. In the app, open **More › Settings & backup › Google Sheets**. Paste the URL and the secret, then tap **Link and sync**.

How it behaves:

- Syncs when the app opens, every couple of minutes while it's open, and a few seconds after you change an expense, flat or bucket-list entry. **Sync now** forces a sync.
- If the same row changed in both places since the last sync, the sheet's version wins.
- Rows you delete in the app are deleted in the sheet, and the reverse. Erasing the app or importing a backup never deletes sheet rows: the sheet rows come back on the next sync.
- Formula columns (Month, SGD Actual, Price SGD) are never overwritten. New rows get the formulas copied down.
- Friends' tier columns in the bucket list show in the app but can only be edited in the sheet. Your own column, Tier (G), can be edited in both.
- Each linked row carries an invisible tag (developer metadata), so sorting or moving rows doesn't break the link.
- If you change `Code.gs` later, use **Deploy › Manage deployments › Edit › New version** so the URL stays the same.
- If your school account doesn't allow **Anyone** access, deploy from your personal Gmail account instead. Make sure that account can edit the three sheets.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The page and its styles |
| `app.js` | The app itself |
| `config.js` | Your Firebase settings (empty by default) |
| `firestore.rules` | Database security rules |
| `tests/rules.test.mjs` | Tests for the rules. Run `npm install` then `npm test` (needs Java for the Firestore emulator) |
| `manifest.webmanifest`, `icons/` | Home-screen name and icon |
| `sw.js` | Offline support |
| `sheets-sync/Code.gs` | Google Apps Script that links the app to the Google Sheets |

The IE calendar dates come from IE's published 2026–27 academic calendar, which notes that dates may change. Segovia-only holidays are left out.

## Credits

The interface was cleaned up with [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0. The look follows Linear's design system as written up in `DESIGN.md`, taken from [awesome-design-md](https://github.com/VoltAgent/awesome-design-md) by VoltAgent (MIT). The moving gradient is [ShaderGradient](https://github.com/ruucm/shadergradient) by ruucm (MIT), bundled with React and three.js in `vendor/shadergradient/`. The glass tab bar uses [Liquid Glass JS](https://github.com/dashersw/liquid-glass-js) by Armagan Amcalar (MIT) with [html2canvas](https://html2canvas.hertzen.com) (MIT), in `vendor/liquid-glass/`. Icons are from [Lucide](https://lucide.dev) (ISC).
