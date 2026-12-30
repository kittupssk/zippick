"""Writes a shop's Excel file for a test. Reads {"path", "shop": {label: value}, "menu": [[...]], "sheets": [...]} from stdin."""
import json, sys
from openpyxl import Workbook

spec = json.load(sys.stdin)
wb = Workbook()
wb.remove(wb.active)
if "Shop" in spec["sheets"]:
    ws = wb.create_sheet("Shop")
    for row in spec["shop"].items():
        ws.append(row)
if "Menu" in spec["sheets"]:
    ws = wb.create_sheet("Menu")
    for row in spec["menu"]:
        ws.append(row)
wb.save(spec["path"])
