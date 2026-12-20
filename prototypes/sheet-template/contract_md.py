"""Render docs/architecture/sheet-contract.md (tab tables) from sheet-contract.schema.json."""
import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent.parent
C = json.loads((ROOT / "docs/architecture/sheet-contract.schema.json").read_text())
MODE = {"mutable": "editable rows (rev + updatedAt)", "append_only": "**append-only**", "formula": "formulas only", "config": "key/value"}
GROUP = {"summary": "Ringkasan", "stock": "Stok", "sales": "Penjualan", "purchase": "Pembelian", "people": "Orang", "assistant": "Asisten", "internal": "Internal (hidden)"}
out = []
for t in sorted(C["tabs"], key=lambda t: t["order"]):
    extra = []
    if t.get("templates"): extra.append("templates: " + ", ".join(t["templates"]))
    if t.get("hidden"): extra.append("hidden")
    if t.get("custom_fields_allowed"): extra.append("custom fields allowed")
    out.append(f"### {t['name']['id']} · `{t['key']}`\n\n{GROUP[t['group']]} · {MODE[t['mode']]}" + (" · " + " · ".join(extra) if extra else "") + "\n")
    if t.get("note"): out.append(f"> {t['note']}\n")
    if t["columns"]:
        out.append("| # | Key | Header (id / en) | Type | Req | Rule / note |\n|---|---|---|---|---|---|")
        for i, c in enumerate(t["columns"]):
            rule = []
            if c.get("enum"): rule.append(f"dropdown `{c['enum']}`")
            if c.get("ref"): rule.append(f"→ `{c['ref']}.id`")
            if c.get("prefix"): rule.append(f"`{c['prefix']}_` + ULID")
            if c.get("unique"): rule.append("unique")
            if c.get("snapshot"): rule.append("snapshot at write time")
            if c.get("protected"): rule.append("protected (warning)")
            if c.get("hidden"): rule.append("hidden column")
            if c.get("fnb_only"): rule.append("F&B only")
            if "default" in c: rule.append(f"default `{c['default']}`")
            if c["type"] == "formula": rule.append("array formula in header cell")
            if c.get("note"): rule.append(c["note"])
            out.append(f"| {i+1} | `{c['key']}` | {c['label']['id']} / {c['label']['en']} | {c['type']} | {'✓' if c['required'] else ''} | {'; '.join(rule)} |")
        out.append("")
lists = "\n".join(f"| `{k}` | {', '.join(v) if v else '(from template)'} |" for k, v in C["lists"].items())
tpl = "\n".join(f"| `{k}` | {v['label']} | {', '.join(v['categories']) or '—'} | {', '.join(v['skip_tabs']) or '—'} |" for k, v in C["templates"].items())
cfg = "\n".join(f"| `{r['key']}` | `{r['value']}` | {r['note']} |" for r in C["config"])
md = (ROOT / "docs/architecture/sheet-contract.md")
head = md.read_text().split("<!-- GENERATED:START -->")[0] if md.exists() else ""
md.write_text(head + "<!-- GENERATED:START -->\n\n## Tabs\n\n" + "\n".join(out) +
  f"\n## Dropdown lists (`_lists`)\n\n| List | Values |\n|---|---|\n{lists}\n\n## Templates\n\n| Key | Name | Starting categories | Tabs skipped |\n|---|---|---|---|\n{tpl}\n\n## `_config` keys\n\n| Key | Default | Note |\n|---|---|---|\n{cfg}\n\n`_meta` keys: " + ", ".join(f"`{k}`" for k in C["meta_keys"]) + "\n")
print("ok")
