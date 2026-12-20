"""Build Stockbox template previews from the sheet contract.

Outputs (next to this file):
  stockbox-template-fnb.xlsx     preview: upload to Google Drive, open with Google Sheets
  stockbox-template.gs           Apps Script: paste into an empty Google Sheet and run

Source of truth: docs/architecture/sheet-contract.schema.json.
This is a prototype for founder review. Step 8 rebuilds the same thing as a
Cloud Function (one spreadsheets.create + one batchUpdate).

Run: python3 build.py   (needs openpyxl)
"""
import datetime as dt
import json
import pathlib
import re

HERE = pathlib.Path(__file__).parent
ROOT = HERE.parent.parent
C = json.loads((ROOT / "docs/architecture/sheet-contract.schema.json").read_text())
TABS = {t["key"]: t for t in C["tabs"]}
TODAY = dt.date(2026, 12, 20)  # xlsx sample dates are fixed; the .gs uses offsets from "today"

# ---------------------------------------------------------------- sample data (F&B)
_n = 0


def uid(prefix):
    global _n
    _n += 1
    return f"{prefix}_01JFSAMPLE{_n:06d}"


P = {}  # name -> product row


def product(name, kind, cat, unit, price=None, cost=None, pu=None, upp=None, min_stock=None, recipe=False, supplier=None):
    r = dict(id=uid("brg"), name=name, kind=kind, category=cat, labels="", unit=unit, price=price, cost=cost,
             purchase_unit=pu, units_per_purchase=upp, min_stock=min_stock, uses_recipe=recipe, barcode="",
             supplier_id=supplier, active=True, notes="")
    P[name] = r
    return r


S = {}
for n, wa, adr in [("CV Sumber Susu", "+6281277000011", "Jl. Cempaka 12"), ("Toko Plastik Jaya", "+6285711002233", "Pasar Baru blok C"),
                   ("Kopi Gayo Pak Amir", "+6281390004455", "Takengon")]:
    S[n] = dict(id=uid("pms"), name=n, whatsapp=wa, address=adr, notes="")

# ingredients (stock kept in usage unit)
product("Kopi bubuk", "Bahan", "Bahan baku", "g", cost=200, pu="kg", upp=1000, min_stock=1000, supplier=S["Kopi Gayo Pak Amir"]["id"])
product("Susu UHT", "Bahan", "Bahan baku", "ml", cost=18, pu="kotak", upp=1000, min_stock=6000, supplier=S["CV Sumber Susu"]["id"])
product("Gula aren", "Bahan", "Bahan baku", "g", cost=30, pu="kg", upp=1000, min_stock=1000)
product("Coklat bubuk", "Bahan", "Bahan baku", "g", cost=90, pu="kg", upp=1000, min_stock=500)
product("Roti tawar", "Bahan", "Bahan baku", "pcs", cost=1500, pu="pak", upp=12, min_stock=16)
product("Gelas plastik 16 oz", "Bahan", "Kemasan", "pcs", cost=600, pu="pak", upp=50, min_stock=100, supplier=S["Toko Plastik Jaya"]["id"])
# menu with recipe
product("Kopi Susu 250 ml", "Dijual", "Minuman", "gelas", 12500, recipe=True)
product("Es Kopi Aren", "Dijual", "Minuman", "gelas", 18000, recipe=True)
product("Americano", "Dijual", "Minuman", "gelas", 15000, recipe=True)
product("Roti Bakar Coklat", "Dijual", "Makanan", "porsi", 15000, recipe=True)
# bought ready, sold as-is
product("Croissant", "Dijual", "Snack", "pcs", 18000, cost=9000, min_stock=10)
product("Air Mineral 600 ml", "Dijual", "Minuman", "botol", 5000, cost=2500, min_stock=12)
P["Es Kopi Aren"]["labels"] = "Laris"

RECIPES = {
    "Kopi Susu 250 ml": [("Kopi bubuk", 15), ("Susu UHT", 120), ("Gelas plastik 16 oz", 1)],
    "Es Kopi Aren": [("Kopi bubuk", 18), ("Susu UHT", 150), ("Gula aren", 25), ("Gelas plastik 16 oz", 1)],
    "Americano": [("Kopi bubuk", 18), ("Gelas plastik 16 oz", 1)],
    "Roti Bakar Coklat": [("Roti tawar", 2), ("Coklat bubuk", 20)],
}
recipes = []
for menu, lines in RECIPES.items():
    for ing, q in lines:
        recipes.append(dict(id=uid("rsp"), menu_id=P[menu]["id"], menu_name=menu, ingredient_id=P[ing]["id"], ingredient_name=ing,
                            qty=q, unit=P[ing]["unit"], version=1, active=True))
for menu in RECIPES:  # menu cost = sum of ingredient cost
    P[menu]["cost"] = sum(P[i]["cost"] * q for i, q in RECIPES[menu])

customers = {}
for n, wa, opt in [("Warung Pak Darto", "+6281277812291", True), ("Bu Rina", "+6281322190071", True), ("Kantor CV Maju", "+6285600112233", False)]:
    customers[n] = dict(id=uid("plg"), name=n, whatsapp=wa, address="", labels="Langganan" if opt else "", wa_opt_in=opt,
                        wa_opt_in_at=(-30, "10:00") if opt else None, preferred_contact="WhatsApp", notes="")

moves, sales, lines, pays, purchases, plines, pouts, cash = [], [], [], [], [], [], [], []


def move(when, name, typ, qty, ref="", reason="", by="Sari", surface="web", cost=None, rv=None):
    p = P[name]
    moves.append(dict(id=uid("mut"), at=when, product_id=p["id"], product_name=name, type=typ, qty=qty, unit=p["unit"],
                      unit_cost=p["cost"] if cost is None else cost, ref_id=ref, reason=reason, recipe_version=rv, by=by, surface=surface))


# opening stock 7 days ago
for name, q in [("Kopi bubuk", 3000), ("Susu UHT", 12000), ("Gula aren", 4000), ("Coklat bubuk", 1500), ("Roti tawar", 36),
                ("Gelas plastik 16 oz", 250), ("Croissant", 12), ("Air Mineral 600 ml", 48)]:
    move((-7, "08:00"), name, "Awal", q, reason="", surface="sistem")

# purchases
def purchase(no, day, sup, items, paid):
    pid = uid("bl")
    total = 0
    for name, q_pu, price_pu in items:
        p = P[name]
        q = q_pu * (p["units_per_purchase"] or 1)
        total += q_pu * price_pu
        plines.append(dict(id=uid("blr"), purchase_id=pid, product_id=p["id"], product_name=name, qty_ordered=q, qty_received=q,
                           unit=p["unit"], price=round(price_pu / (p["units_per_purchase"] or 1)), total=q_pu * price_pu))
        move((day, "10:30"), name, "Barang datang", q, ref=pid)
    purchases.append(dict(id=pid, number=no, date=(day, "10:30"), supplier_id=S[sup]["id"], supplier_name=sup, status="Datang",
                          total=total, paid=paid, due_date=(day + 14, None) if paid < total else None, photo="", notes=""))
    if paid:
        pouts.append(dict(id=uid("bpm"), at=(day, "10:35"), purchase_id=pid, supplier_name=sup, amount=paid, method="Transfer", by="Sari"))


purchase("PB-1", -3, "CV Sumber Susu", [("Susu UHT", 24, 18000)], 0)
purchase("PB-2", -2, "Kopi Gayo Pak Amir", [("Kopi bubuk", 2, 200000)], 400000)

# sales
_no = 140


def sale(day, time, items, method, customer=None, paid=True, cashier="Dimas", surface="kasir", cancel=False):
    global _no
    _no += 1
    sid, num = uid("jl"), f"#{_no}"
    total = 0
    for name, q in items:
        p = P[name]
        t = p["price"] * q
        total += t
        lines.append(dict(id=uid("jlr"), sale_id=sid, sale_number=num, date=(day, time), product_id=p["id"], product_name=name,
                          qty=q, unit=p["unit"], price=p["price"], discount=0, total=t, cost_total=p["cost"] * q))
        if p["uses_recipe"]:
            for ing, iq in RECIPES[name]:
                move((day, time), ing, "Resep", -iq * q, ref=sid, by=cashier, surface=surface, rv=1)
        else:
            move((day, time), name, "Jual", -q, ref=sid, by=cashier, surface=surface)
    status = "Lunas" if paid else "Belum dibayar"
    c = customers.get(customer)
    sales.append(dict(id=sid, number=num, date=(day, time), customer_id=c["id"] if c else "", customer_name=customer or "Pelanggan umum",
                      subtotal=total, discount=0, tax=0, total=total, paid=total if paid else 0, status=status,
                      pay_method=method, due_date=(day + 7, None) if not paid else None,
                      link=f"https://stockbox.app/n/{sid[-4:]}" if customer else "", cashier=cashier, surface=surface, notes=""))
    if paid:
        pays.append(dict(id=uid("byr"), at=(day, time), sale_id=sid, sale_number=num, amount=total, method=method,
                         gateway_ref=f"QR-{_no}-8812" if method == "QRIS" else "", by=cashier, surface=surface))
    if cancel:  # reversal rows
        sales[-1]["status"] = "Dibatalkan"
        sales[-1]["notes"] = "Salah input"
        for ln in [l for l in lines if l["sale_id"] == sid]:
            lines.append(dict(ln, id=uid("jlr"), qty=-ln["qty"], total=-ln["total"], cost_total=-ln["cost_total"]))
        for mv in [m for m in moves if m["ref_id"] == sid]:
            moves.append(dict(mv, id=uid("mut"), type="Batal", qty=-mv["qty"]))
        pays.append(dict(pays[-1], id=uid("byr"), amount=-total, gateway_ref=""))
        sales[-1]["paid"] = 0


cash.append(dict(id=uid("kas"), at=(-1, "07:58"), type="Buka kasir", amount=200000, expected=None, difference=None, cashier="Dimas", notes=""))
sale(-1, "08:40", [("Kopi Susu 250 ml", 2)], "Tunai")
sale(-1, "09:12", [("Es Kopi Aren", 3), ("Croissant", 2)], "QRIS")
sale(-1, "12:05", [("Americano", 1), ("Air Mineral 600 ml", 2)], "Tunai")
sale(-1, "14:30", [("Kopi Susu 250 ml", 20), ("Roti Bakar Coklat", 10)], "Bayar nanti", customer="Warung Pak Darto", paid=False, cashier="Sari", surface="web")
cash.append(dict(id=uid("kas"), at=(-1, "21:00"), type="Tutup kasir", amount=245000, expected=250000, difference=-5000, cashier="Dimas", notes="Kembalian salah 1x"))
cash.append(dict(id=uid("kas"), at=(0, "07:55"), type="Buka kasir", amount=200000, expected=None, difference=None, cashier="Dimas", notes=""))
sale(0, "08:55", [("Kopi Susu 250 ml", 2)], "QRIS")
sale(0, "09:12", [("Roti Bakar Coklat", 1)], "Tunai", cancel=True)
sale(0, "09:48", [("Americano", 1), ("Croissant", 1)], "QRIS")
sale(0, "10:05", [("Es Kopi Aren", 2)], "Tunai")
sale(0, "10:21", [("Kopi Susu 250 ml", 3), ("Roti Bakar Coklat", 1)], "QRIS", customer="Bu Rina")
# a stock count with a difference
move((0, "07:30"), "Susu UHT", "Hitung stok", -2000, reason="Rusak / tumpah", by="Sari")
moves.sort(key=lambda m: (m["at"][0], m["at"][1]))

notes = [dict(id=uid("ctt"), text="Pak Darto minta diantar jam 2 siang setiap Sabtu", linked=customers["Warung Pak Darto"]["id"], author="Sari")]
tasks = [dict(id=uid("tgs"), title="Tagih nota Warung Pak Darto", due_at=(6, "09:00"), repeat="Sekali", status="Belum",
              linked=sales[3]["id"], assignee="Sari")]
outbox = []

SAMPLE = {"products": list(P.values()), "stock_movements": moves, "sales": sales, "sale_lines": lines, "payments_in": pays,
          "purchases": purchases, "purchase_lines": plines, "payments_out": pouts, "customers": list(customers.values()),
          "suppliers": list(S.values()), "recipes": recipes, "cash": cash, "notes": notes, "tasks": tasks, "outbox": outbox}
SYSTEM_TS = (-7, "08:00")
for rows in SAMPLE.values():
    for r in rows:
        r.setdefault("created_at", r.get("at") or r.get("date") or SYSTEM_TS)
        r.setdefault("updated_at", r["created_at"])
        r.setdefault("rev", 1)


# ---------------------------------------------------------------- contract helpers
def tabs_for(template):
    skip = set(C["templates"][template]["skip_tabs"])
    return sorted([t for t in C["tabs"] if t["key"] not in skip], key=lambda t: t["order"])


def col_letter(i):
    s = ""
    i += 1
    while i:
        i, r = divmod(i - 1, 26)
        s = chr(65 + r) + s
    return s


def cols_for(tab, template):
    return [c for c in tab["columns"] if not (c.get("fnb_only") and template != "fnb")]


def resolve(f, template, label):
    def sub(m):
        kind, ref = m.group(1), m.group(2)
        if kind == "T":
            return "'" + TABS[ref]["name"]["id"] + "'"
        tk, ck = ref.split(".")
        keys = [c["key"] for c in cols_for(TABS[tk], template)]
        return col_letter(keys.index(ck))
    return re.sub(r"\{([TA]):([a-z_.]+)\}", sub, f).replace("%LABEL%", label)


LISTS = dict(C["lists"])


def lists_for(template):
    d = dict(LISTS)
    d["categories"] = C["templates"][template]["categories"]
    d["labels"] = C["templates"][template]["labels"]
    return d


DASH = [  # (label, formula) — Excel- and Sheets-compatible
    ("Penjualan hari ini", "=SUMIFS({T:sale_lines}!{A:sale_lines.total}:{A:sale_lines.total},{T:sale_lines}!{A:sale_lines.date}:{A:sale_lines.date},\">=\"&TODAY(),{T:sale_lines}!{A:sale_lines.date}:{A:sale_lines.date},\"<\"&(TODAY()+1))", "money"),
    ("Untung hari ini", "=SUMIFS({T:sale_lines}!{A:sale_lines.total}:{A:sale_lines.total},{T:sale_lines}!{A:sale_lines.date}:{A:sale_lines.date},\">=\"&TODAY(),{T:sale_lines}!{A:sale_lines.date}:{A:sale_lines.date},\"<\"&(TODAY()+1))-SUMIFS({T:sale_lines}!{A:sale_lines.cost_total}:{A:sale_lines.cost_total},{T:sale_lines}!{A:sale_lines.date}:{A:sale_lines.date},\">=\"&TODAY(),{T:sale_lines}!{A:sale_lines.date}:{A:sale_lines.date},\"<\"&(TODAY()+1))", "money"),
    ("Belum dibayar pelanggan", "=SUM({T:sales}!{A:sales.due}:{A:sales.due})", "money"),
    ("Hutang ke pemasok", "=SUM({T:purchases}!{A:purchases.due}:{A:purchases.due})", "money"),
    ("Barang hampir habis", "=SUMPRODUCT(({T:products}!{A:products.on_hand}2:{A:products.on_hand}1000<={T:products}!{A:products.min_stock}2:{A:products.min_stock}1000)*({T:products}!{A:products.min_stock}2:{A:products.min_stock}1000>0))", "int"),
]
DAY_FORMULA = "=SUMIFS({T:sale_lines}!{A:sale_lines.total}:{A:sale_lines.total},{T:sale_lines}!{A:sale_lines.date}:{A:sale_lines.date},\">=\"&A{r},{T:sale_lines}!{A:sale_lines.date}:{A:sale_lines.date},\"<\"&(A{r}+1))"


# ---------------------------------------------------------------- xlsx preview
def build_xlsx(template="fnb"):
    from openpyxl import Workbook
    from openpyxl.formatting.rule import FormulaRule
    from openpyxl.styles import Alignment, Font, PatternFill
    from openpyxl.worksheet.datavalidation import DataValidation

    FMT = {"money": '"Rp "#,##0;-"Rp "#,##0', "qty": "#,##0.###", "int": "0", "datetime": "dd mmm yyyy hh:mm", "date": "dd mmm yyyy"}
    green = "0F7B5F"
    head_font = Font(name="Arial", bold=True, color="FFFFFF")
    lists = lists_for(template)
    list_keys = list(lists)

    def val(v):
        if isinstance(v, tuple):
            d = TODAY + dt.timedelta(days=v[0])
            if v[1] is None:
                return d
            h, m = map(int, v[1].split(":"))
            return dt.datetime(d.year, d.month, d.day, h, m)
        return v

    wb = Workbook()
    wb.remove(wb.active)
    for t in tabs_for(template):
        ws = wb.create_sheet(t["name"]["id"])
        ws.sheet_properties.tabColor = t.get("color", "#94A3B8").lstrip("#")
        if t.get("hidden"):
            ws.sheet_state = "hidden"
        if t["key"] == "dashboard":
            continue
        if t["key"] == "_lists":
            for j, k in enumerate(list_keys):
                ws.cell(1, j + 1, k).font = Font(bold=True)
                for i, v in enumerate(lists[k]):
                    ws.cell(i + 2, j + 1, v)
            continue
        if t["key"] == "_config":
            ws.append(["key", "value", "note"])
            for r in C["config"]:
                ws.append([r["key"], r["value"], r["note"]])
            ws.append(["template", template, ""])
            continue
        if t["key"] == "_meta":
            ws.append(["key", "value"])
            for k, v in [("schema_version", C["schemaVersion"]), ("database_id", "db_01JFSAMPLE"), ("template", template),
                         ("created_by", "(pemilik)"), ("created_at", TODAY.isoformat()), ("app", "Stockbox preview")]:
                ws.append([k, v])
            continue
        cols = cols_for(t, template)
        rows = SAMPLE.get(t["key"], [])
        for j, c in enumerate(cols):
            cell = ws.cell(1, j + 1, c["label"]["id"])
            cell.font = head_font
            cell.fill = PatternFill("solid", fgColor=(t.get("color") or "#475569").lstrip("#"))
            cell.alignment = Alignment(vertical="center")
            ws.column_dimensions[col_letter(j)].width = (c.get("width") or (16 if c["type"] != "text" else 22)) / 7 + 2
            if c.get("hidden"):
                ws.column_dimensions[col_letter(j)].hidden = True
        for i, r in enumerate(rows):
            for j, c in enumerate(cols):
                if c["type"] == "formula":
                    v = resolve(c["formula"]["row"], template, c["label"]["id"]).replace("{r}", str(i + 2))
                else:
                    v = val(r.get(c["key"]))
                cell = ws.cell(i + 2, j + 1, v)
                f = FMT.get(c["type"])
                if c["type"] == "formula":
                    f = FMT["qty"] if t["key"] == "products" else FMT["money"]
                if f:
                    cell.number_format = f
        n = max(len(rows) + 50, 200)
        for j, c in enumerate(cols):
            L = col_letter(j)
            if c["type"] == "enum":
                li = list_keys.index(c["enum"])
                dv = DataValidation(type="list", formula1=f"'_lists'!${col_letter(li)}$2:${col_letter(li)}$200", allow_blank=True)
                dv.add(f"{L}2:{L}{n}")
                ws.add_data_validation(dv)
            elif c["type"] == "bool":
                dv = DataValidation(type="list", formula1='"TRUE,FALSE"', allow_blank=True)
                dv.add(f"{L}2:{L}{n}")
                ws.add_data_validation(dv)
        ws.freeze_panes = "C2" if t["mode"] == "mutable" else "B2"
        ws.auto_filter.ref = f"A1:{col_letter(len(cols) - 1)}{max(len(rows) + 1, 2)}"
        keys = [c["key"] for c in cols]
        if t["key"] == "products":
            oh, mn = col_letter(keys.index("on_hand")), col_letter(keys.index("min_stock"))
            ws.conditional_formatting.add(f"{oh}2:{oh}{n}", FormulaRule(formula=[f"AND(ISNUMBER({oh}2),{mn}2>0,{oh}2<={mn}2)"],
                                          fill=PatternFill("solid", fgColor="FDE2E1"), font=Font(color="B42318", bold=True)))
        if t["key"] == "sales":
            st = col_letter(keys.index("status"))
            for word, color in [("Lunas", "067647"), ("Belum dibayar", "B54708"), ("Dibatalkan", "98A2B3")]:
                ws.conditional_formatting.add(f"{st}2:{st}{n}", FormulaRule(formula=[f'{st}2="{word}"'], font=Font(color=color, bold=True)))
    # dashboard
    ws = wb[TABS["dashboard"]["name"]["id"]]
    ws["A1"] = "Ringkasan toko"
    ws["A1"].font = Font(size=16, bold=True, color=green)
    ws["A2"] = "Angka di sini dihitung otomatis dari tab lain."
    ws["A2"].font = Font(color="667085")
    for i, (lbl, f, kind) in enumerate(DASH):
        ws.cell(4 + i, 1, lbl)
        c = ws.cell(4 + i, 2, resolve(f, template, lbl))
        c.number_format = FMT["money"] if kind == "money" else "0"
        c.font = Font(bold=True, size=13)
    ws.cell(11, 1, "Penjualan 7 hari terakhir").font = Font(bold=True)
    for k in range(7):
        r = 12 + k
        ws.cell(r, 1, f"=TODAY()-{6 - k}").number_format = "ddd, dd mmm"
        ws.cell(r, 2, resolve(DAY_FORMULA, template, "").replace("{r}", str(r))).number_format = FMT["money"]
    ws.column_dimensions["A"].width = 30
    ws.column_dimensions["B"].width = 20
    out = HERE / f"stockbox-template-{template}.xlsx"
    wb.save(out)
    return out


# ---------------------------------------------------------------- Apps Script
GS = r"""/**
 * Stockbox — pembuat template (prototipe untuk dicoba pemilik)
 * Dibuat otomatis dari docs/architecture/sheet-contract.schema.json. Jangan diedit manual.
 *
 * Cara pakai:
 *  1. Buka sheets.new (spreadsheet kosong baru).
 *  2. Ekstensi → Apps Script. Hapus isi Code.gs, tempel seluruh file ini, simpan.
 *  3. Pilih fungsi buatTemplateStockbox → Jalankan → izinkan (hanya untuk file ini).
 *  4. Kembali ke spreadsheet. Ubah TEMPLATE / DATA_CONTOH di bawah lalu jalankan lagi kalau mau mencoba yang lain.
 *
 * @OnlyCurrentDoc
 */
var TEMPLATE = 'fnb';      // 'fnb' | 'retail' | 'blank'
var DATA_CONTOH = true;    // isi data contoh Toko Kopi Sari (hanya untuk fnb)

var CONTRACT = __CONTRACT__;
var SAMPLE = __SAMPLE__;
var DASH = __DASH__;
var DAY_FORMULA = __DAYF__;

var FMT = {money: '"Rp "#,##0;-"Rp "#,##0', qty: '#,##0.###', int: '0', datetime: 'dd mmm yyyy hh:mm', date: 'dd mmm yyyy'};

function buatTemplateStockbox() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var ui = SpreadsheetApp.getUi();
  if (ss.getSheets().length > 1 || ss.getSheets()[0].getLastRow() > 0) {
    var ok = ui.alert('Spreadsheet ini tidak kosong', 'Semua tab akan diganti dengan template Stockbox. Lanjut?', ui.ButtonSet.YES_NO);
    if (ok !== ui.Button.YES) return;
  }
  ss.setSpreadsheetLocale('id_ID');
  ss.setSpreadsheetTimeZone('Asia/Jakarta');
  var tpl = CONTRACT.templates[TEMPLATE];
  var tabs = CONTRACT.tabs.filter(function (t) { return tpl.skip_tabs.indexOf(t.key) < 0; })
                          .sort(function (a, b) { return a.order - b.order; });
  var tabByKey = {}; CONTRACT.tabs.forEach(function (t) { tabByKey[t.key] = t; });

  // fresh sheets
  var tmp = ss.insertSheet('__tmp__');
  ss.getSheets().forEach(function (s) { if (s.getName() !== '__tmp__') ss.deleteSheet(s); });
  ss.getDeveloperMetadata().forEach(function (m) { m.remove(); });

  var lists = JSON.parse(JSON.stringify(CONTRACT.lists));
  lists.categories = tpl.categories; lists.labels = tpl.labels;
  var listKeys = Object.keys(lists);

  function cols(t) { return t.columns.filter(function (c) { return !(c.fnb_only && TEMPLATE !== 'fnb'); }); }
  function letter(i) { var s = ''; i += 1; while (i) { var r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); } return s; }
  function resolve(f, label) {
    return f.replace(/\{([TA]):([a-z_.]+)\}/g, function (_, kind, ref) {
      if (kind === 'T') return "'" + tabByKey[ref].name.id + "'";
      var p = ref.split('.'); var keys = cols(tabByKey[p[0]]).map(function (c) { return c.key; });
      return letter(keys.indexOf(p[1]));
    }).replace('%LABEL%', label);
  }
  function when(v) {
    if (!Array.isArray(v)) return v;
    var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + v[0]);
    if (v[1]) { var hm = v[1].split(':'); d.setHours(+hm[0], +hm[1]); }
    return d;
  }

  var sheets = {};
  tabs.forEach(function (t) {
    var sh = ss.insertSheet(t.name.id);
    sheets[t.key] = sh;
    if (t.color) sh.setTabColor(t.color);
    sh.addDeveloperMetadata('stockbox.tab', t.key, SpreadsheetApp.DeveloperMetadataVisibility.DOCUMENT);
  });
  ss.deleteSheet(tmp);

  // _lists
  var L = sheets['_lists'];
  listKeys.forEach(function (k, j) {
    var vals = [[k]].concat(lists[k].map(function (v) { return [v]; }));
    L.getRange(1, j + 1, vals.length, 1).setValues(vals);
  });
  L.getRange(1, 1, 1, listKeys.length).setFontWeight('bold');
  // _config / _meta
  var cfg = [['key', 'value', 'note']].concat(CONTRACT.config.map(function (r) { return [r.key, r.value, r.note]; }));
  sheets['_config'].getRange(1, 1, cfg.length, 3).setValues(cfg);
  var meta = [['key', 'value'], ['schema_version', CONTRACT.schemaVersion], ['database_id', 'db_' + Utilities.getUuid()],
              ['template', TEMPLATE], ['created_by', '(pemilik)'], ['created_at', new Date()], ['app', 'Stockbox prototype']];
  sheets['_meta'].getRange(1, 1, meta.length, 2).setValues(meta);

  // data tabs
  tabs.forEach(function (t) {
    if (!t.columns.length || t.key.charAt(0) === '_' && t.key !== '_audit') return;
    var sh = sheets[t.key], cs = cols(t);
    var head = cs.map(function (c) { return c.type === 'formula' ? '' : c.label.id; });
    sh.getRange(1, 1, 1, cs.length).setValues([head]).setFontWeight('bold').setFontColor('#FFFFFF').setBackground(t.color || '#475569');
    sh.setFrozenRows(1);
    if (t.mode === 'mutable') sh.setFrozenColumns(2);
    var rows = (DATA_CONTOH && TEMPLATE === 'fnb' && SAMPLE[t.key]) ? SAMPLE[t.key] : [];
    if (rows.length) {
      var data = rows.map(function (r) { return cs.map(function (c) { return c.type === 'formula' ? '' : (r[c.key] === undefined || r[c.key] === null ? '' : when(r[c.key])); }); });
      sh.getRange(2, 1, data.length, cs.length).setValues(data);
    }
    var maxR = sh.getMaxRows();
    cs.forEach(function (c, j) {
      var col = sh.getRange(2, j + 1, maxR - 1, 1);
      sh.getRange(1, j + 1, maxR, 1).addDeveloperMetadata('stockbox.col', c.key, SpreadsheetApp.DeveloperMetadataVisibility.DOCUMENT);
      if (c.type === 'formula') { sh.getRange(1, j + 1).setFormula(resolve(c.formula.array, c.label.id)); }
      var f = c.type === 'formula' ? (t.key === 'products' ? FMT.qty : FMT.money) : FMT[c.type];
      if (f) col.setNumberFormat(f);
      if (c.type === 'enum') {
        var li = listKeys.indexOf(c.enum);
        col.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(L.getRange(2, li + 1, 200, 1), true).setAllowInvalid(false).build());
      } else if (c.type === 'bool') {
        col.setDataValidation(SpreadsheetApp.newDataValidation().requireCheckbox().build());
      } else if (c.type === 'money' || c.type === 'qty' || c.type === 'int') {
        col.setDataValidation(SpreadsheetApp.newDataValidation().requireNumberBetween(-1e12, 1e12).setAllowInvalid(false)
          .setHelpText('Isi dengan angka saja').build());
      } else if (c.type === 'ref') {
        var rt = sheets[c.ref]; if (rt) {
          col.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(rt.getRange('A2:A'), false).setAllowInvalid(true).build());
        }
      }
      if (c.width) sh.setColumnWidth(j + 1, c.width);
      if (c.hidden) sh.hideColumns(j + 1);
      if (c.type === 'formula' || c.protected) {
        var p = sh.getRange(1, j + 1, maxR, 1).protect().setDescription('Stockbox: dihitung otomatis');
        p.setWarningOnly(true);
      }
    });
    sh.getRange(1, 1, 1, cs.length).protect().setDescription('Stockbox: judul kolom').setWarningOnly(true);
    if (t.mode === 'append_only') sh.protect().setDescription('Stockbox: riwayat, jangan diubah').setWarningOnly(true);
    if (t.key === '_audit' || t.key === '_meta') sh.protect().setDescription('Stockbox: internal').setWarningOnly(true);
    var keys = cs.map(function (c) { return c.key; });
    var rules = sh.getConditionalFormatRules();
    if (t.key === 'products') {
      var oh = letter(keys.indexOf('on_hand')), mn = letter(keys.indexOf('min_stock'));
      rules.push(SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=AND(ISNUMBER(' + oh + '2),' + mn + '2>0,' + oh + '2<=' + mn + '2)')
        .setBackground('#FDE2E1').setFontColor('#B42318').setBold(true).setRanges([sh.getRange(oh + '2:' + oh)]).build());
    }
    if (t.key === 'sales') {
      var st = sh.getRange(letter(keys.indexOf('status')) + '2:' + letter(keys.indexOf('status')));
      [['Lunas', '#067647'], ['Belum dibayar', '#B54708'], ['Dibatalkan', '#98A2B3']].forEach(function (w) {
        rules.push(SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(w[0]).setFontColor(w[1]).setBold(true).setRanges([st]).build());
      });
    }
    sh.setConditionalFormatRules(rules);
    if (sh.getFilter()) sh.getFilter().remove();
    sh.getRange(1, 1, Math.max(rows.length + 1, 2), cs.length).createFilter();
  });

  // dashboard
  var D = sheets['dashboard'];
  D.getRange('A1').setValue('Ringkasan toko').setFontSize(18).setFontWeight('bold').setFontColor('#0F7B5F');
  D.getRange('A2').setValue('Angka di sini dihitung otomatis dari tab lain.').setFontColor('#667085');
  DASH.forEach(function (d, i) {
    D.getRange(4 + i, 1).setValue(d[0]);
    D.getRange(4 + i, 2).setFormula(resolve(d[1], d[0])).setNumberFormat(d[2] === 'money' ? FMT.money : '0').setFontWeight('bold').setFontSize(13);
  });
  D.getRange('A11').setValue('Penjualan 7 hari terakhir').setFontWeight('bold');
  for (var k = 0; k < 7; k++) {
    var r = 12 + k;
    D.getRange(r, 1).setFormula('=TODAY()-' + (6 - k)).setNumberFormat('ddd, dd mmm');
    D.getRange(r, 2).setFormula(resolve(DAY_FORMULA, '').replace(/\{r\}/g, r)).setNumberFormat(FMT.money);
  }
  D.getRange('D11').setValue('Barang hampir habis').setFontWeight('bold');
  var P = tabByKey.products, pk = cols(P).map(function (c) { return c.key; });
  var nm = letter(pk.indexOf('name')), oh2 = letter(pk.indexOf('on_hand')), mn2 = letter(pk.indexOf('min_stock')), un = letter(pk.indexOf('unit'));
  D.getRange('D12').setFormula("=IFERROR(FILTER({'Barang'!" + nm + "2:" + nm + ",'Barang'!" + oh2 + "2:" + oh2 + ",'Barang'!" + un + "2:" + un + "},'Barang'!" + mn2 + "2:" + mn2 + ">0,'Barang'!" + oh2 + "2:" + oh2 + "<='Barang'!" + mn2 + "2:" + mn2 + "),\"Semua stok aman\")");
  D.setColumnWidth(1, 220); D.setColumnWidth(2, 160); D.setColumnWidth(4, 200);
  D.setHiddenGridlines(true);

  tabs.forEach(function (t) { if (t.hidden) sheets[t.key].hideSheet(); });
  ss.setActiveSheet(D);
  ss.moveActiveSheet(1);
  ui.alert('Template Stockbox selesai', 'Tab tersembunyi (_lists, _config, _meta, _audit) bisa dilihat lewat menu Lihat → Sheet tersembunyi.', ui.ButtonSet.OK);
}
"""


def build_gs():
    def enc(o):
        return json.dumps(o, ensure_ascii=False, default=lambda x: x if not isinstance(x, tuple) else list(x))
    sample = json.loads(enc(SAMPLE))
    s = (GS.replace("__CONTRACT__", enc(C)).replace("__SAMPLE__", json.dumps(sample, ensure_ascii=False))
         .replace("__DASH__", json.dumps(DASH, ensure_ascii=False)).replace("__DAYF__", json.dumps(DAY_FORMULA)))
    out = HERE / "stockbox-template.gs"
    out.write_text(s)
    return out


if __name__ == "__main__":
    print(build_xlsx("fnb"))
    print(build_gs())
    print({k: len(v) for k, v in SAMPLE.items()})
