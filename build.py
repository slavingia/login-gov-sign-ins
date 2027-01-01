"""Build index.html from the two CSV files. Run: python3 build.py"""
import csv, html, json

rows = [(r['month'], int(r['ial1_sign_ins']), int(r['ial2_sign_ins'])) for r in csv.DictReader(open('sign-ins.csv'))]
MONTHS = 'January February March April May June July August September October November December'.split()
name = lambda k: f'{MONTHS[int(k[5:]) - 1]} {k[:4]}'
mil = lambda n: f'{n / 1e6:.1f} million'
year = lambda y: [sum(r[i] for r in rows if r[0][:4] == y) for i in (1, 2)]

index = {r[0]: j for j, r in enumerate(rows)}
agencies = {}
for r in csv.DictReader(open('sign-ins-by-agency.csv')):
    pair = agencies.setdefault(r['agency'], [[0] * len(rows), [0] * len(rows)])
    pair[0][index[r['month']]] = int(r['ial1_sign_ins'])
    pair[1][index[r['month']]] = int(r['ial2_sign_ins'])
options = ''.join(f'<option>{html.escape(a)}</option>' for a in sorted(agencies))

last = rows[-1]
prev = next(r for r in rows if r[0] == f'{int(last[0][:4]) - 1}{last[0][4:]}')
y1, y0 = year(last[0][:4]), year(prev[0][:4])
total = last[1] + last[2]
assert total == max(a + b for _, a, b in rows), 'The headline says "biggest month yet". Rewrite it.'
up = lambda a, b: round(100 * (a - b) / b)

page = open('template.html').read()
for key, value in {
    'MONTH': name(last[0]), 'PREV': name(prev[0]), 'YEAR': last[0][:4], 'PREVYEAR': prev[0][:4],
    'TOTAL': mil(total), 'VERIFIED': mil(last[2]), 'YEARTOTAL': f'{sum(y1) / 1e6:.0f} million',
    'UPTOTAL': up(total, prev[1] + prev[2]), 'UPVERIFIED': up(last[2], prev[2]), 'UPYEAR': up(sum(y1), sum(y0)),
    'SHARE': f'{100 * last[2] / total:.0f}', 'PREVSHARE': f'{100 * prev[2] / (prev[1] + prev[2]):.0f}',
    'OPTIONS': options, 'MONTHS': json.dumps([name(r[0]) for r in rows]),
    'ALL': json.dumps([[r[1] for r in rows], [r[2] for r in rows]], separators=(',', ':')),
    'AGENCIES': json.dumps(agencies, separators=(',', ':')),
}.items():
    page = page.replace('{{' + key + '}}', str(value))
assert '{{' not in page
open('index.html', 'w').write(page)
print(total, last, prev, y1, y0)
