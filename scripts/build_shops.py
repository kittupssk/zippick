#!/usr/bin/env python3
"""Turn every Excel file in shops/ into a shop page. The finished website goes into _site/.

shops/sbbc.xlsx  ->  _site/sbbc/index.html  ->  https://<user>.github.io/zippick/sbbc
Run:  pip install openpyxl && python3 scripts/build_shops.py
"""
import datetime, hashlib, html, json, pathlib, re, shutil, sys
from openpyxl import load_workbook

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "_site"  # only this folder is published
icon_version = hashlib.sha256((ROOT / "assets/icon-512.png").read_bytes()).hexdigest()[:8]  # a new icon gets a new address, so phones fetch it
RESERVED = {"assets", "shops", "scripts", "src", "tests", "config", "join", "admin", "staff"}
FIREBASE = ROOT / "config/firebase-web.json"  # public web settings, not a secret key
MARK = "<!-- built from shops/"


def text(v):
    return "" if v is None else str(v).strip()


def number(v, low, high, default=None):
    try:
        n = float(re.sub(r"[₹,\s]", "", text(v)))
    except ValueError:
        return default
    return (int(n) if n == int(n) else n) if low <= n <= high else default


def clock(v, label):
    """Minutes after midnight, from an Excel time or text such as 5:30 PM."""
    if isinstance(v, (datetime.time, datetime.datetime)):
        return v.hour * 60 + v.minute
    m = re.fullmatch(r"(\d{1,2})(?:[:.](\d{2}))?\s*([ap])\.?m\.?", text(v).lower())
    if not m or not 1 <= int(m[1]) <= 12 or int(m[2] or 0) > 59:
        raise ValueError(f"{label} should look like 5:00 PM")
    return (int(m[1]) % 12 + (12 if m[3] == "p" else 0)) * 60 + int(m[2] or 0)


def pickup(find, live):
    """Settings for a shop with pickup times (orders on ZipPick or WhatsApp), or None."""
    way = text(find("orders arrive")).lower()
    if way not in ("", "zippick", "whatsapp"):
        raise ValueError("Orders arrive on should be ZipPick or WhatsApp")
    direct = way == "zippick"
    if not way and text(find("order by whatsapp")).lower() not in ("yes", "y", "true"):
        return None
    if direct and live and not FIREBASE.exists():
        raise ValueError("a Live shop needs config/firebase-web.json first")
    num = re.sub(r"\.0$", "", text(find("whatsapp number")))
    num = re.sub(r"\D", "", num)
    if len(num) == 10:
        num = "91" + num
    if num and not re.fullmatch(r"91[6-9]\d{9}", num):
        raise ValueError("the WhatsApp number should have 10 digits")
    if live and not num and not direct:
        raise ValueError("a Live shop needs its WhatsApp number")
    start, end = clock(find("opens at"), "Opens at"), clock(find("closes at"), "Closes at")
    if end - start < 15:
        raise ValueError("Closes at must be later than Opens at, on the same day")
    return {"direct": direct, "number": "" if direct else num, "open": start, "close": end, "window": 15, "notice": int(number(find("notice"), 0, 240, 20)),
            "pay": text(find("payment note"))[:120] or "Pay at the stall when you collect."}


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
    ci, ct, cp, cm, cs, ca, cx = col("item"), col("telugu"), col("price"), col("minute"), col("stock"), col("available"), col("section")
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
                     "st": None if stock is None else int(stock), "off": text(get(ca)).lower() in ("no", "n", "false"), "sec": text(get(cx))[:40]})
    if bad:  # stop, so that a wrong price is never quietly dropped
        raise ValueError("fix the name or price, or remove the duplicate: " + ", ".join(bad))
    if not menu:
        raise ValueError("the Menu sheet has no items")
    fssai = re.sub(r"\.0$", "", text(find("fssai")))
    live = text(find("status")).lower() == "live"
    shop = {"live": live, "wa": pickup(find, live), "code": path.stem, "name": name[:50], "area": text(find("area"))[:60], "fssai": fssai if re.fullmatch(r"\d{14}", fssai) else "",
            "veg": text(find("vegetarian")).lower() in ("yes", "y", "true"), "plates": int(number(find("plates"), 1, 100, 4)),
            "cap": int(number(find("most orders"), 1, 100, 5)), "menu": menu}
    shop["rev"] = hashlib.sha1(json.dumps(shop, sort_keys=True).encode()).hexdigest()[:10]
    return shop


def app_file(ident, name, short, about, base):
    """What a phone needs to install a staff page as an app."""
    return json.dumps({
        "id": ident, "name": name, "short_name": short, "description": about, "start_url": "./", "scope": "./", "display": "standalone", "lang": "en-IN",
        "background_color": "#dbf1ee", "theme_color": "#0b6b6b",
        "icons": [{"src": f"{base}assets/icon-{n}.png?v={icon_version}", "sizes": f"{n}x{n}", "type": "image/png", "purpose": p} for n, p in ((192, "any"), (512, "any"), (512, "maskable"))],
    }, ensure_ascii=False, indent=1)


def main():
    page = (ROOT / "scripts/page.html").read_text("utf-8")
    ver = hashlib.sha1(b"".join((ROOT / "assets" / f).read_bytes() for f in ("app.js", "app.css", "practice.js", "live.js", "common.js", "shop.js", "join.js", "admin.js"))).hexdigest()[:8]

    fb = json.dumps(json.loads(FIREBASE.read_text("utf-8"))).replace("<", "\\u003c") if FIREBASE.exists() else ""

    def render(title, desc, base, shop=None, staff=False):
        data = json.dumps(shop, ensure_ascii=False).replace("<", "\\u003c") if shop else ""
        out = page.replace("{{title}}", html.escape(title)).replace("{{description}}", html.escape(desc))
        out = out.replace("{{base}}", base).replace("{{v}}", ver)
        app = staff and (shop["wa"] or {}).get("direct")
        out = out.replace("{{app}}", f'<link rel="manifest" href="manifest.webmanifest">\n' if app else "").replace("{{icon}}", icon_version)
        return out.replace("{{shop}}", f"<script>window.SHOP={data}{';window.FB=' + fb if fb and (shop['wa'] or {}).get('direct') else ''}{';window.STAFF=true' if staff else ''}</script>\n{MARK}{shop['code']}.xlsx; edit that file, not this one -->\n" if shop else "")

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
    shutil.rmtree(OUT, ignore_errors=True)  # a shop whose Excel file was removed goes away
    shutil.copytree(ROOT / "assets", OUT / "assets")
    # Shops that registered themselves have no files here. GitHub shows 404.html for their address, and it opens the shop.
    data = f"window.FILESHOPS={json.dumps(list(shops))}" + (f";window.FB={fb}" if fb else "")
    mode = re.search(r'<button id="mode".*?</button>', page, re.S).group(0)
    wait = '<style id="wait">nav,#demo,#bar{display:none!important}</style>\n'
    app_tag = f'<script src="{{base}}assets/app.js?v={ver}"></script>'

    def opener(base, extra):  # the shop app, started by shop.js once the shop has been read from the database
        out = render("ZipPick", "Order ahead and pick up without waiting.", base)
        out = out.replace("Tiffin Centre", "ZipPick").replace("Order ahead, pick up hot", "Opening the shop").replace("</head>", wait + "</head>", 1)
        tag = app_tag.replace("{base}", base)
        assert tag in out
        return out.replace(tag, f'<script>{data}{extra}</script>\n<script src="{base}assets/shop.js?v={ver}"></script>')

    find_root = """<script>var p=location.pathname,m=p.match(/^(\\/[^\\/]+\\/)(.+)$/);if(m&&m[2]!==m[2].toLowerCase())location.replace(m[1]+m[2].toLowerCase()+location.search+location.hash);document.write('<base href="'+(m?m[1]:'/')+'">')</script>\n"""
    (OUT / "404.html").write_text(opener("", "").replace("<title>", find_root + "<title>", 1), "utf-8")
    (OUT / "staff").mkdir()
    (OUT / "staff/index.html").write_text(opener("../", ";window.STAFF=true").replace("</head>", '<link rel="manifest" href="manifest.webmanifest">\n</head>', 1), "utf-8")
    (OUT / "staff/manifest.webmanifest").write_text(app_file("zippick-staff", "ZipPick Staff", "ZipPick Staff", "Orders for your shop", "../"), "utf-8")
    form = (ROOT / "scripts/form.html").read_text("utf-8")
    for name, title, heading, line in (("join", "Join ZipPick", "Join ZipPick", "Register your shop"), ("admin", "ZipPick admin", "ZipPick admin", "Check and approve shops")):
        out = form
        for k, v in {"title": title, "description": line, "heading": heading, "line": line, "mode": mode, "data": data, "script": name, "base": "../", "v": ver, "icon": icon_version}.items():
            out = out.replace("{{" + k + "}}", v)
        (OUT / name).mkdir()
        (OUT / name / "index.html").write_text(out, "utf-8")
    (OUT / "index.html").write_text(render("ZipPick", "Order ahead and pick up without waiting.", ""), "utf-8")
    for code, s in shops.items():
        (OUT / code).mkdir(exist_ok=True)
        (OUT / code / "index.html").write_text(render(f"{s['name']} | Order ahead", f"Order ahead from {s['name']} and pick up without waiting.", "../", s), "utf-8")
        (OUT / code / "staff").mkdir(exist_ok=True)
        (OUT / code / "staff/index.html").write_text(render(f"{s['name']} | Staff", f"Staff screen for {s['name']}.", "../../", s, True), "utf-8")
        manifest = OUT / code / "staff/manifest.webmanifest"
        if (s["wa"] or {}).get("direct"):  # lets staff install their page as an app
            manifest.write_text(app_file(f"zippick-{code}-staff", f"{s['name']} Staff", f"{s['name'].split()[0][:12]} Staff", f"Orders for {s['name']}", "../../"), "utf-8")
        else:
            manifest.unlink(missing_ok=True)
        print(f"{code}: {s['name']}, {len(s['menu'])} items")


if __name__ == "__main__":
    main()
