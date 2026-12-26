# ZipPick

Order ahead from a small shop and pick up without waiting. Customers order by chat, voice or menu.

**This is a test version.** Payments are pretend, and orders stay in the browser where they were placed.

## Addresses

| Page | Address |
|---|---|
| Demo and shop setup | `https://kittupssk.github.io/zippick/` |
| A shop, for customers | `https://kittupssk.github.io/zippick/sbbc` |
| The same shop, for staff | `https://kittupssk.github.io/zippick/sbbc/staff` |

The customer page has no link to the staff page. This only prevents accidents: the staff page has no login yet, so anyone with the address can open it. Add a real login, checked by a server, before orders travel between phones.

## Add a shop

1. Open the setup page, enter the shop name and add the menu. The short name is made from the first letters: Sri Balaji Bujji Center becomes `sbbc`. You can change it.
2. Press **Download the shop file**.
3. On GitHub, open the `shops` folder, choose **Add file > Upload files**, add the Excel file and commit.

The file name is the address: `shops/sbbc.xlsx` becomes `/zippick/sbbc`. Two shops cannot share a short name. Uploading a file with a name that exists replaces that shop.

## Change prices or items

Edit the shop's Excel file and upload it again with the same name. If a price is missing or wrong, the build stops, nothing changes, and the Actions tab says which row to fix.

To remove a shop, delete its Excel file.

## Take orders on WhatsApp

In the Shop sheet, set **Order by WhatsApp** to Yes and fill in the hours, notice and number. Customers choose a 15-minute pickup window and the order opens in WhatsApp, ready to send. It counts only when the shop replies.

- With no number, WhatsApp asks who to send it to, which is useful for testing.
- **Status** is Test until the owner agrees to go live. Live needs a number and removes the test label.
- The page cannot count orders per window, so the shop controls that by its replies.
- In the Menu sheet, **Section** groups items under headings.

## Keep out of this repo

It is public. Do not add UPI IDs, bank details, personal phone numbers or customer data. Add a shop's WhatsApp number only if the owner agrees to make it public.

## Build it yourself

```
pip install openpyxl
python3 scripts/build_shops.py
```

`.github/workflows/shops.yml` runs this after every change to `shops`, `assets` or `scripts`. Shop folders such as `sbbc` are generated, so do not edit them by hand.
