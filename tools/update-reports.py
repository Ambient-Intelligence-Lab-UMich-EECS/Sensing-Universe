"""Import approved cumulative statistics from a local release into the public site."""
import argparse
import json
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
datasets = {}
for name in (overview, venues, journal):
    source = (src/name).read_text(encoding='utf-8')
    assert 'sensing-universe-candidates' not in source
    start, end = payload(source)
    raw = source[start:end].replace('chen2026propeller', 'chen2026eventpro')
    data = json.loads(raw)
    assert data['records'] and data['counts'] and data['date']
    if name == 'Sensing-Statistics.html':
        assert 'inScope' in data
    else:
        assert data['journal'] == (name == 'IMWUT-Coverage.html')
    datasets[name] = raw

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
    csv = (src/'sensing-statistics'/f'{name}.csv').read_bytes()
    (ROOT/'statistics'/f'{name}.csv').write_bytes(csv.replace(b'chen2026propeller',b'chen2026eventpro'))
