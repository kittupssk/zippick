#!/usr/bin/env python3
"""Turn every Excel file in shops/ into a shop page.

shops/sbbc.xlsx  ->  sbbc/index.html  ->  https://<user>.github.io/zippick/sbbc
Run:  pip install openpyxl && python3 scripts/build_shops.py
"""
import hashlib, html, json, pathlib, re, shutil, sys
from openpyxl import load_workbook

ROOT = pathlib.Path(__file__).resolve().parent.parent
RESERVED = {"assets", "shops", "scripts"}
MARK = "<!-- built from shops/"


def text(v):
    return "" if v is None else str(v).strip()


def number(v, low, high, default=None):
    try:
        n = float(re.sub(r"[₹,\s]", "", text(v)))
    except ValueError:
        return default
    return (int(n) if n == int(n) else n) if low <= n <= high else default


def read_shop(path):
    wb = load_workbook(path, read_only=True, data_only=True)
    if not {"Shop", "Menu"} <= set(wb.sheetnames):
        raise ValueError("needs two sheets named Shop and Menu")
    info = {text(r[0]).lower(): r[1] for r in wb["Shop"].iter_rows(values_only=True) if r and len(r) > 1 and r[0]}
    find = lambda word: next((v for k, v in info.items() if word in k), None)
    name = text(find("shop name"))
    if not name:
        raise ValueError("the Shop sheet has no shop name")
    rows = list(wb["Menu"].iter_rows(values_only=True))
    head = [text(c).lower() for c in rows[0]] if rows else []
    col = lambda *w: next((i for i, h in enumerate(head) if any(x in h for x in w)), None)
    ci, ct, cp, cm, cs, ca = col("item"), col("telugu"), col("price"), col("minute"), col("stock"), col("available")
    if ci is None or cp is None:
        raise ValueError("the Menu sheet needs Item and Price headings in row 1")
    menu, seen, bad = [], set(), []
    for n, row in enumerate(rows[1:], 2):
        get = lambda i: row[i] if i is not None and i < len(row) else None
        item, price = text(get(ci))[:60], number(get(cp), 0.01, 10000)
        if not item and not text(get(cp)):
            continue
        if not item or price is None or item.lower() in seen:
            bad.append(f"row {n} ({item or 'no name'})")
            continue
        seen.add(item.lower())
        stock = number(get(cs), 0, 100000)
        menu.append({"n": item, "te": text(get(ct))[:60], "p": price, "m": int(number(get(cm), 1, 120, 5)),
                     "st": None if stock is None else int(stock), "off": text(get(ca)).lower() in ("no", "n", "false")})
    if bad:  # stop, so that a wrong price is never quietly dropped
        raise ValueError("fix the name or price, or remove the duplicate: " + ", ".join(bad))
    if not menu:
        raise ValueError("the Menu sheet has no items")
    fssai = re.sub(r"\.0$", "", text(find("fssai")))
    shop = {"code": path.stem, "name": name[:50], "area": text(find("area"))[:60], "fssai": fssai if re.fullmatch(r"\d{14}", fssai) else "",
            "veg": text(find("vegetarian")).lower() in ("yes", "y", "true"), "plates": int(number(find("plates"), 1, 100, 4)),
            "cap": int(number(find("orders"), 1, 100, 5)), "menu": menu}
    shop["rev"] = hashlib.sha1(json.dumps(shop, sort_keys=True).encode()).hexdigest()[:10]
    return shop


def main():
    page = (ROOT / "scripts/page.html").read_text("utf-8")
    ver = hashlib.sha1(b"".join((ROOT / "assets" / f).read_bytes() for f in ("app.js", "app.css"))).hexdigest()[:8]

    def render(title, desc, base, shop=None, staff=False):
        data = json.dumps(shop, ensure_ascii=False).replace("<", "\\u003c") if shop else ""
        out = page.replace("{{title}}", html.escape(title)).replace("{{description}}", html.escape(desc))
        out = out.replace("{{base}}", base).replace("{{v}}", ver)
        return out.replace("{{shop}}", f"<script>window.SHOP={data}{';window.STAFF=true' if staff else ''}</script>\n{MARK}{shop['code']}.xlsx; edit that file, not this one -->\n" if shop else "")

    errors, shops = [], {}
    for f in sorted((ROOT / "shops").glob("*.xlsx")):
        if f.name.startswith("~$"):
            continue
        try:
            if not re.fullmatch(r"[a-z0-9]{2,20}", f.stem) or f.stem in RESERVED:
                raise ValueError("file name must be 2 to 20 small letters or numbers, such as sbbc.xlsx")
            shops[f.stem] = read_shop(f)
        except Exception as x:
            errors.append(f"shops/{f.name}: {x}")
    if errors:
        sys.exit("Nothing was changed.\n" + "\n".join(errors))
    for d in ROOT.iterdir():  # a shop whose Excel file was removed goes away
        p = d / "index.html"
        if d.is_dir() and d.name not in shops and p.exists() and MARK in p.read_text("utf-8"):
            shutil.rmtree(d)
            print("removed", d.name)
    (ROOT / "index.html").write_text(render("ZipPick", "Order ahead and pick up without waiting.", ""), "utf-8")
    for code, s in shops.items():
        (ROOT / code).mkdir(exist_ok=True)
        (ROOT / code / "index.html").write_text(render(f"{s['name']} | Order ahead", f"Order ahead from {s['name']} and pick up without waiting.", "../", s), "utf-8")
        (ROOT / code / "staff").mkdir(exist_ok=True)
        (ROOT / code / "staff/index.html").write_text(render(f"{s['name']} | Staff", f"Staff screen for {s['name']}.", "../../", s, True), "utf-8")
        print(f"{code}: {s['name']}, {len(s['menu'])} items")


if __name__ == "__main__":
    main()
