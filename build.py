"""Build index.html from sign-ins.csv. Run: python3 build.py"""
import csv, json

rows = [(r['month'], int(r['ial1_sign_ins']), int(r['ial2_sign_ins'])) for r in csv.DictReader(open('sign-ins.csv'))]
MONTHS = 'January February March April May June July August September October November December'.split()
name = lambda k: f'{MONTHS[int(k[5:]) - 1]} {k[:4]}'
mil = lambda n: f'{n / 1e6:.1f} million'
year = lambda y: [sum(r[i] for r in rows if r[0][:4] == y) for i in (1, 2)]

last = rows[-1]
prev = next(r for r in rows if r[0] == f'{int(last[0][:4]) - 1}{last[0][4:]}')
y1, y0 = year(last[0][:4]), year(prev[0][:4])
total = last[1] + last[2]
assert total == max(a + b for _, a, b in rows), 'The headline says "biggest month yet". Rewrite it.'
up = lambda a, b: round(100 * (a - b) / b)

trs = ''.join(
    f'<tr><th scope="row">{name(k)}</th><td>{a + b:,}</td><td>{b:,}</td><td>{a:,}</td><td>{100 * b / (a + b):.1f}%</td></tr>'
    for k, a, b in reversed(rows))
page = open('template.html').read()
for key, value in {
    'MONTH': name(last[0]), 'PREV': name(prev[0]), 'YEAR': last[0][:4], 'PREVYEAR': prev[0][:4],
    'TOTAL': mil(total), 'VERIFIED': mil(last[2]), 'YEARTOTAL': f'{sum(y1) / 1e6:.0f} million',
    'UPTOTAL': up(total, prev[1] + prev[2]), 'UPVERIFIED': up(last[2], prev[2]), 'UPYEAR': up(sum(y1), sum(y0)),
    'SHARE': f'{100 * last[2] / total:.0f}', 'PREVSHARE': f'{100 * prev[2] / (prev[1] + prev[2]):.0f}',
    'ROWS': trs, 'DATA': json.dumps([[name(k), a, b] for k, a, b in rows]),
}.items():
    page = page.replace('{{' + key + '}}', str(value))
assert '{{' not in page
open('index.html', 'w').write(page)
print(total, last, prev, y1, y0)
