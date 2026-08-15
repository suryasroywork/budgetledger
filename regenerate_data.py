import openpyxl, json, datetime, re

wb = openpyxl.load_workbook('/mnt/user-data/uploads/EXP__1_.xlsx', data_only=True)

# sheet name -> (year, month number)
sheet_month_map = {
    'JUN-25': (2025,6), 'JUL-25': (2025,7), 'AUG-25': (2025,8), 'SEP-25': (2025,9),
    'OCT-25': (2025,10), 'NOV-25': (2025,11), 'DEC-25': (2025,12), 'JAN-26': (2026,1),
    'FEB-26': (2026,2), 'MAR-26': (2026,3), 'JUN-26': (2026,6)
}

def norm_bank(b):
    if not b: return "Unknown"
    b = str(b).strip().upper()
    fixes = {'HDFC CC':'HDFC CC', 'CC HDFC':'HDFC CC', 'AMAZ CC':'AMAZON CC', 'AMAZOM':'AMAZON CC',
             'AMAZON CC':'AMAZON CC', 'CC AXIS':'AXIS CC'}
    return fixes.get(b, b)

def norm_cat(c):
    if not c: return "Uncategorized"
    c = str(c).strip()
    up = c.upper()
    if 'ESSENTIAL' in up: return 'Essentials (Needs)'
    if 'LIFESTYLE' in up: return 'Lifestyle (Wants)'
    if 'SAVING' in up: return 'Savings & Investments'
    if 'EMERGENCY' in up: return 'Emergency Fund & Buffer'
    if up == 'CC': return 'Credit Card Payment'
    if up == 'MONTHLY': return 'Monthly Bills'
    return c.title()

records = []

# --- Standard sheets: DATE, EXPENSE, DETAIL, VALUE, BANK ---
for name,(year,month) in sheet_month_map.items():
    if name == 'JUN-25':
        continue
    ws = wb[name]
    last_date = datetime.datetime(year, month, 1)
    for row in ws.iter_rows(min_row=2, max_col=5):
        date, exp, det, val, bank = [c.value for c in row]
        if val is None or not isinstance(val, (int,float)):
            continue
        if isinstance(date, datetime.datetime):
            last_date = date
        d = last_date
        records.append({
            "date": d.strftime("%Y-%m-%d"),
            "category": norm_cat(exp),
            "detail": (str(det).strip() if det else "N/A"),
            "value": round(float(val),2),
            "bank": norm_bank(bank),
            "month": d.strftime("%b %Y"),
            "year": d.year
        })

# --- JUN-25 special layout: NOTE/DATE, DETAIL(as EXPENSE col), VALUE, BANK ---
ws = wb['JUN-25']
last_date = datetime.datetime(2025,6,1)
for row in ws.iter_rows(min_row=2, max_col=4):
    a, exp, val, bank = [c.value for c in row]
    if val is None or not isinstance(val, (int,float)):
        continue
    if isinstance(a, datetime.datetime):
        last_date = a
    d = last_date
    records.append({
        "date": d.strftime("%Y-%m-%d"),
        "category": "Uncategorized",
        "detail": (str(exp).strip() if exp else "N/A"),
        "value": round(float(val),2),
        "bank": norm_bank(bank),
        "month": d.strftime("%b %Y"),
        "year": d.year
    })

records.sort(key=lambda r: r["date"])
print("Total records:", len(records))
print("Total value:", sum(r["value"] for r in records))
print("Months:", sorted(set(r["month"] for r in records)))
print("Categories:", sorted(set(r["category"] for r in records)))
print("Banks:", sorted(set(r["bank"] for r in records)))

with open('data.json','w') as f:
    json.dump(records, f, indent=1)
