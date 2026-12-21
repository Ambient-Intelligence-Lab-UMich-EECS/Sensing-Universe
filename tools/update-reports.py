"""Import approved cumulative statistics from a local release into the public site."""
import argparse
import json
import csv
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
src = parser.parse_args().source


def payload(page, element='data'):
    marker = f'<script id="{element}" type="application/json">'
    start = page.index(marker) + len(marker)
    return start, page.index('</script>', start)


# Keep the local report UI, including its navigation, when refreshing the release.
overview, venues, journal = 'Sensing-Statistics.html', 'Conference-Coverage.html', 'IMWUT-Coverage.html'
# Input files may still contain a second translation column. Preserve the
# numeric indexes used by released pages while publishing only English text.
def check_text(value, record_id):
    if re.search(r'[\u3400-\u9fff]', value or ''):
        raise ValueError(f'Check the English report text for {record_id}')


datasets = {}
kb = {p['key']: p for p in json.loads((ROOT/'kb.json').read_text(encoding='utf-8'))['papers']}
for name in (overview, venues, journal):
    source = (src/name).read_text(encoding='utf-8')
    assert 'sensing-universe-candidates' not in source
    start, end = payload(source)
    raw = source[start:end].replace('chen2026propeller', 'chen2026eventpro')
    data = json.loads(raw)
    assert data['records'] and data['counts'] and data['date']
    if name == 'Sensing-Statistics.html':
        assert 'inScope' in data
        inventory = set(data['inScope'])
        data['sources'] = {}
        for key, paper in sorted(kb.items()):
            if (paper.get('doi') or '').lower() in inventory:
                continue
            record = (paper.get('xref') or {}).get('dblp')
            if record and not record.startswith('journals/corr/'):
                data['sources'][key] = 'https://dblp.org/rec/' + record
    else:
        assert data['journal'] == (name == 'IMWUT-Coverage.html')
    for row in data['records']:
        if name == overview:
            check_text(row[5], row[0])
        else:
            check_text(row[6], row[0])
            if row[7] and not row[6]:
                raise ValueError(f'Missing English inclusion reason for {row[0]}')
            row[7] = ''
    datasets[name] = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')

with (src/'sensing-statistics'/'library.csv').open(encoding='utf-8-sig', newline='') as file:
    for row in csv.DictReader(file):
        check_text(row['Topic'], row['Key'])

# Preserve the release subsets and embed both in the standalone venue report.
combined = [row[1].lower() for name in (venues, journal)
            for row in json.loads(datasets[name])['records']]
assert len(combined) == len(set(combined))
assert set(combined) == set(json.loads(datasets[overview])['inScope'])
for name, raw in datasets.items():
    template = (ROOT/name).read_text(encoding='utf-8')
    start, end = payload(template)
    page = template[:start] + raw + template[end:]
    if name == venues:
        start, end = payload(page, 'imwut-data')
        page = page[:start] + datasets[journal] + page[end:]
    (ROOT/name).write_text(page, encoding='utf-8')

for name in ('by-year','by-venue','venue-years','library','publication-scope'):
    content = (src/'sensing-statistics'/f'{name}.csv').read_bytes()
    (ROOT/'statistics'/f'{name}.csv').write_bytes(content.replace(b'chen2026propeller',b'chen2026eventpro'))
