# ZipPick

Order ahead from a small shop and pick up without waiting. Customers order by chat, voice or menu.

**This is a test version.** `bcd` takes orders between phones, with no online payment: customers pay at the stall. The demo page and `sbbc` are samples with pretend payments.

## Addresses

| Page | Address |
|---|---|
| Demo and shop setup | `https://kittupssk.github.io/zippick/` |
| A shop, for customers | `https://kittupssk.github.io/zippick/sbbc` |
| The same shop, for staff | `https://kittupssk.github.io/zippick/sbbc/staff` |

The customer page has no link to the staff page. For shops that take orders on ZipPick, staff must also sign in with a Google account that the owner has added in Firebase.

## Add a shop

1. Open the setup page, enter the shop name and add the menu. The short name is made from the first letters: Sri Balaji Bujji Center becomes `sbbc`. You can change it.
2. Press **Download the shop file**.
3. On GitHub, open the `shops` folder, choose **Add file > Upload files**, add the Excel file and commit.

The file name is the address: `shops/sbbc.xlsx` becomes `/zippick/sbbc`. Two shops cannot share a short name. Uploading a file with a name that exists replaces that shop.

## Change prices or items

Edit the shop's Excel file and upload it again with the same name. If a price is missing or wrong, the build stops, nothing changes, and the Actions tab says which row to fix.

To remove a shop, delete its Excel file.

## Vendors who register themselves

1. The vendor opens `/zippick/join`, signs in with Google and sends the shop's details and menu.
2. The admin opens `/zippick/admin`, checks the FSSAI number and approves, or asks for changes.
3. The shop opens at `/zippick/(short name)` and its staff screen at `/zippick/staff/?shop=(short name)`. No Excel file or new release is needed.

- To make someone an admin, add `admins > (their Gmail address in small letters)` in Firestore by hand. No page can do this.
- `vendors` holds applications, seen only by that vendor and the admin. `shopPages` holds what customers see.
- These shops have no files in `_site`. GitHub shows `404.html` for their address, and `assets/shop.js` opens the shop.
- Vendors type these details, so `assets/shop.js` cleans every value before a page uses it. Keep it that way.

## Take orders on ZipPick

In the Shop sheet, set **Orders arrive on** to ZipPick and fill in the hours, notice and most orders in 15 minutes. Then, in Firestore, add each staff member as `shops > (short name) > staff > (their Gmail address in small letters)`.

- `config/firebase-web.json` holds the public web settings. It is not a secret key.
- `firestore.rules` decides who can see and change what. After changing it, publish it again in the Firebase console.
- `src/live.js` is bundled into `assets/live.js` with `npm run build`.
- Every push is tested against the Firebase emulator. See **Tests** below.
- Staff can install their page as an app from the button at the bottom of the Orders screen. Customers are not asked to install anything.
- While the shop is open, the staff page reports in every minute. If it stops for 4 minutes (closed, signed out, flat battery, no internet), customers cannot order until it is back.
- Each finished day is saved as a summary with no customer details. Orders older than 30 days are then deleted. Both happen when staff open their page.

## Take orders on WhatsApp

In the Shop sheet, set **Orders arrive on** to WhatsApp and fill in the hours, notice and number. Customers choose a 15-minute pickup window and the order opens in WhatsApp, ready to send. It counts only when the shop replies.

- With no number, WhatsApp asks who to send it to, which is useful for testing.
- **Status** is Test until the owner agrees to go live. Live needs a number and removes the test label.
- The page cannot count orders per window, so the shop controls that by its replies.
- In the Menu sheet, **Section** groups items under headings.

## Keep out of this repo

It is public. Do not add UPI IDs, bank details, personal phone numbers or customer data. Add a shop's WhatsApp number only if the owner agrees to make it public.

## Tests

The tests are plain-English scenarios in `tests/bdd/features`, run by [playwright-bdd](https://github.com/vitalets/playwright-bdd).

| Folder | Covers |
|---|---|
| `functional` | Ordering, typed and Telugu orders, pickup times, order status, staff orders, menu and prices, daily summary, shop setup |
| `operational` | Opening and closing, new-order sound, lost internet, orders at the same moment, loading, layout, accessibility, Excel files, 30-day deletion |
| `security` | Database rules, staff access, harmful input, privacy, secrets |

The tag on a scenario decides where it runs:

| Tag | Runs in |
|---|---|
| `@practice` | One browser with a pretend clock. No Firebase needed. |
| `@live` | Separate phones and the Firebase emulator |
| `@rules` | The access rules directly, without the pages |
| `@build` | The Excel page builder and the published files |
| `@iphone` | The iPhone browser engine (WebKit) |
| `@android` | The staff page ringing on locked Android emulators (several sizes and versions). Runs weekly and by hand in the "Android ring" workflow, not on every push: it takes 40 to 50 minutes. |
| `@deployed` | The real site, after publishing. It only looks and never orders. |

```
npm ci && npx playwright install chromium
pip install openpyxl==3.1.5
npm run site            # build the site into _site
npm test                # @practice and @build
npm run test:firebase   # @live and @rules (needs Java 25)
```

Each scenario uses its own shop code, so scenarios can run side by side. A scenario that passes only on its second try is reported as flaky.

Not covered, so check by hand: a real locked phone, real Google sign-in, real voice input and loudness at the stall.

## CI/CD

`.github/workflows/ci-cd.yml` runs on every push: build, then all tests. On `main` it then publishes `_site` and checks the published site. If a price is wrong in an Excel file or a test fails, nothing is published and the site stays as it was. Reports are attached to each run in the Actions tab.

- In the repo, **Settings > Pages > Source** must be **GitHub Actions**.
- The pipeline does not publish `firestore.rules`. Do that in the Firebase console, before pushing a page that needs the new rules.
- `_site` is generated, so do not edit it by hand.
