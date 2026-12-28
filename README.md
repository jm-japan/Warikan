# Warikan 割り勘

Record who paid for what on a group trip, split it by adults and children, and see who owes who.
English and Japanese: each person picks with the switch at the top, and their phone remembers it. No build step.

| File | What it does |
| --- | --- |
| `index.html` | The screens, both languages, saving and syncing |
| `split.js` | The money rules: shares, rounding, settling up |
| `flowers.svg` | The hibiscus and palm pattern (original artwork) |
| `config.js` | Your Firebase settings (sync is off while it says `null`) |
| `firestore.rules` | Who may read and write the shared list |

## 1. Publish on GitHub Pages

1. Create a public repository, for example `warikan`, and upload these files (**Add file > Upload files**).
2. **Settings > Pages**: deploy from branch `main`, folder `/ (root)`.
3. After a minute or so it is at `https://YOUR-NAME.github.io/warikan/`.

It now works, but only on one phone at a time.

## 2. Switch on sharing between phones

GitHub Pages only serves files, so the shared list lives in Firebase Firestore. The no-cost Spark plan is enough.

1. At <https://console.firebase.google.com> create a project. Google Analytics is not needed.
2. Open **Firestore Database** and create a database: Standard edition, production mode, Tokyo (`asia-northeast1`).
3. On its **Rules** tab, replace everything with the contents of `firestore.rules` and publish.
4. In **Project settings > Your apps**, add a web app (`</>`). Copy the `firebaseConfig` object.
5. Edit `config.js` so it reads `window.FIREBASE_CONFIG = { ...what you copied... };` and commit.
6. Reload the app. The top should say "Shared with everyone who has the link".
7. **Who owes who > Share trip link**, and send it to the family. Test with two phones before you leave.

Menu names in the consoles may change slightly. A trip you started before step 5 is uploaded automatically from the phone it was made on.

## Good to know

- Anyone with the trip link can see and edit that trip. Don't put the link in this repository.
- The Firebase settings in `config.js` are meant to be public. They are not a password.
- If signal drops while the app is open, entries are kept on the phone and sent later. Opening the app from scratch needs a connection.
- Changing a group's headcount in **Groups** changes every expense that doesn't have its own headcount.
- The exchange rate is one rate for the whole trip; changing it recalculates every expense in the second currency.

## How the split works

Weight of a group = adults + children x child share. Each group pays `cost x its weight / total weight`.
With a 50% child share, 2 adults + 2 children count as 3, and 2 adults count as 2.
