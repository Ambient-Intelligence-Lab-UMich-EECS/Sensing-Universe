"""Create the public paper dataset and refresh the offline copy in the graph."""
from pathlib import Path
import argparse
import json

ROOT = Path(__file__).resolve().parents[1]
PAGE = ROOT / 'pages/universe/index.html'
MARK = '<script type="application/json" id="kb-data">'
FIELDS = """
key name title authors venue published pages article_number doi url open_copy
ours xref award award_checked artifacts citations tldr labels refs refs_total
refs_known cited_by tags tags_by_hand scenario bibtex sensing annotation
""".split()


def public_records(raw):
    if not raw.get('public'):
        raise ValueError('Expected a public Hub graph export, not the internal database')
    data = {k: raw[k] for k in ('public', 'built', 'updated', 'cross_referenced',
                               'cross_referenced_with', 'venues', 'scenarios', 'institutions')}
    data['scenarios'].pop('status', None)
    selected = [p for p in raw['papers'] if p['status'] in ('listed', 'additional')]
    keys = {p['key'] for p in selected}
    assert len(keys) == len(selected) > 0
    results = {}
    for p in selected:
        row = {k: p.get(k) for k in FIELDS}
        assert p['ours'] and p['title']
        row['status'] = 'listed'
        row['authors'] = [{k:a[k] for k in ('name', 'orcid', 'inst', 'affiliations') if k in a} for a in p['authors']]
        for k in ('refs', 'cited_by'):
            row[k] = [key for key in p[k] if key in keys]
        if row['xref']:
            row['xref'].pop('notes', None)
        if row['sensing']:
            row['sensing'].pop('note', None)
        if row['award']:
            row['award'].pop('note', None)
        results[row['key']] = row
    for key, row in results.items():
        assert all(key in results[q]['cited_by'] for q in row['refs'])
        assert all(key in results[q]['refs'] for q in row['cited_by'])
    data['links'] = sum(len(p['refs']) for p in results.values())
    data['papers'] = list(results.values())
    return data


def pack(data):
    payload = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    assert '/Users/' not in payload and 'file:///' not in payload
    return payload.replace('<', r'\u003c')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--hub', type=Path, help='Read paper data from an updated public Hub Universe HTML file')
    args = parser.parse_args()
    filename = ROOT / 'kb.json'
    if args.hub:
        block = args.hub.read_text(encoding='utf8').split(MARK, 1)[1].split('</script>', 1)[0]
        data = public_records(json.loads(block))
    else:
        data = public_records(json.loads(filename.read_text(encoding='utf8')))
    packed = pack(data)
    before, tail = PAGE.read_text(encoding='utf8').split(MARK, 1)
    after = tail.split('</script>', 1)[1]
    filename.write_text(packed + '\n', encoding='utf8')
    PAGE.write_text(before + MARK + packed + '</script>' + after, encoding='utf8')
    print('Public papers', len(data['papers']), 'citation links', data['links'])

