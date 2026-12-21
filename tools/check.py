"""Verify the standalone site's public paper data without modifying the checkout."""
from pathlib import Path
import csv
import json
from collections import Counter
import subprocess

root = Path(__file__).resolve().parents[1]


def read(path):
    return (root / path).read_text(encoding='utf-8')


def embedded(path, element='data'):
    page = read(path)
    start = page.index('>', page.index('id="' + element + '"')) + 1
    return json.loads(page[start:page.index('</script>', start)])


db = json.loads(read('kb.json'))
assert db == embedded('pages/universe/index.html', 'kb-data')
papers = {p['key']: p for p in db['papers']}
assert len(papers) == len(db['papers'])
assert all(p['status'] == 'listed' and 'considered' not in p for p in papers.values())
doi = {p['doi'].lower() for p in papers.values() if p.get('doi')}
assert len(doi) == sum(bool(p.get('doi')) for p in papers.values())
for key, p in papers.items():
    assert all(key in papers[other]['cited_by'] for other in p['refs'])
    assert all(key in papers[other]['refs'] for other in p['cited_by'])
assert db['links'] == sum(len(p['refs']) for p in papers.values())

library = embedded('Sensing-Universe.html', 'papers-data')
assert len(library) == len(papers)
assert {p['key'] for p in library} == set(papers)
profiles = {a['orcid'] for p in papers.values() for a in p['authors'] if a.get('orcid')}
assert profiles == {oid for p in library for _, oid in p['authors'] if oid}


# Regional author ranks use the same affiliation as the author label. Faculty
# should be in the same country in both ranking tabs.
def catalog_index(filename, variable, directory='catalog'):
    script = read(f'pages/{directory}/{filename}.js')
    return json.loads(script.split('window.' + variable + '=', 1)[1].strip().removesuffix(';'))


sites = catalog_index('author-sites', 'authorSites')
faculty = catalog_index('faculty', 'facultyIndex')
schools = {**faculty['schools'], **catalog_index('universities', 'universityIndex')['schools']}
for oid, site in sites.items():
    if site.get('affiliation'):
        codes = site['countries']
        assert codes == sorted(set(codes)), oid
        assert all(len(c) == 2 and c.isascii() and c.isalpha() and c.isupper() for c in codes), oid
    else:
        assert not site.get('countries'), oid
for oid, job in faculty['records'].items():
    country = schools[job['id']][1]
    assert sites[oid]['countries'] == ([country] if country else []), oid

# The same reviewed homepage must appear in both ranking tabs and their CSV exports.
reviewed = set()
for directory in ('faculty-homepages', 'author-homepages'):
    with (root/'tools'/f'{directory}.tsv').open(encoding='utf-8') as f:
        links = list(csv.DictReader(f, delimiter='\t'))
    for link in links:
        oid = link['ORCID']
        assert oid not in reviewed and link['Name'], oid
        reviewed.add(oid)
        if oid in profiles:
            assert sites[oid]['home'] == link['Homepage'], oid
            assert sites[oid]['homeSource'] == link.get('Source', 'reviewed'), oid
            if oid in faculty['records']:
                assert faculty['records'][oid]['home'] == link['Homepage'], oid

manifest = json.loads(read('semantic/manifest.json'))
for section in ['universe', 'world']:
    meta = manifest[section]
    assert (root/'semantic'/meta['bin']).is_file()
    assert (root/'semantic'/meta['json']).is_file()
assert set(json.loads(read('semantic/' + manifest['universe']['json']))['keys']) == set(papers)

stats = embedded('Sensing-Statistics.html')
assert len(stats['records']) == len(papers)
assert {(r[0], r[3], r[4]) for r in stats['records']} == {
    (key, paper['venue']['year'], paper['venue']['short'])
    for key, paper in papers.items()
}, 'Overview years or venues disagree with the released papers'
with (root/'statistics/publication-scope.csv').open(encoding='utf-8-sig') as f:
    rows = list(csv.DictReader(f))
assert len(rows) == sum(n for _, _, n, _ in stats['counts'])
assert set(stats['inScope']) == doi & {r['DOI'].lower() for r in rows}
assert len(stats['inScope']) == sum(n for _, _, _, n in stats['counts'])
assert all((row[1] or '').lower() == (papers[row[0]].get('doi') or '').lower()
           for row in stats['records']), 'Overview DOI differs from the public library'
# Evidence for one paper does not establish the total for a whole conference.
inventory = Counter((int(r['Year']), r['Venue']) for r in rows)
linked = Counter((int(r['Year']), r['Venue']) for r in rows if r['Library key'])
assert inventory == {(y, v): n for y, v, n, _ in stats['counts']}
assert all(linked[y, v] == n for y, v, _, n in stats['counts'])
for row in rows:
    if row['Library key']:
        item = papers[row['Library key']]
        assert row['DOI'].lower() == item['doi'].lower()
        assert (row['Venue'], int(row['Year'])) == (item['venue']['short'], item['venue']['year'])
covered = {r['Library key'] for r in rows if r['Library key']}
for key in papers.keys() - covered:
    item = papers[key]
    record = (item.get('xref') or {}).get('dblp')
    if record and not record.startswith('journals/corr/'):
        assert stats['sources'].get(key) == 'https://dblp.org/rec/' + record, key
    else:
        assert item.get('doi') or item.get('url'), key
assert set(stats['sources']) <= papers.keys() - covered
for journal, name in [(True, 'IMWUT'), (False, 'Conference')]:
    data = embedded(name + '-Coverage.html')
    assert {r[0] for r in data['records']} == {
        r['Library key'] for r in rows if r['Library key'] and (r['Venue'] == 'IMWUT') == journal
    }
print(f"{len(papers):,} papers, {len(profiles):,} ORCIDs, {db['links']:,} citation links. Coverage lists match.")

# Counts, graph labels and the library must use the same input roles.
metrics = catalog_index('metrics', 'HistoryMetrics', 'history')
display = set(metrics['multi'])
assert display <= set(papers)
aliases = set()
counts = {'multimodal': 0, 'review': 0}
for card in library:
    paper = papers[card['key']]
    sense = paper.get('sensing') or {}
    inputs = [s for s in sense.get('signals', []) if s.get('role') == 'input']
    families = list(dict.fromkeys(s['family'] for s in inputs if s.get('family')))
    assert set(families) == set(sense.get('modalities', [])), card['key']
    assert set(card['families']) == set(families), card['key']
    joint = sense.get('mode') == 'joint' and len(families) > 1
    assert (card['mode'] == 'multi') == joint, card['key']
    assert (paper['ours']['modality'] == 'Multimodal') == joint, card['key']
    assert 'abstract' not in paper and 'evidence' not in paper
    if card['key'] in display:
        assert joint
    counts['multimodal'] += int(card['key'] in display)
    targets = [ref for ref in paper['refs'] if papers[ref]['venue']['short'] != paper['venue']['short']]
    assert metrics['crossTargets'].get(card['key'], []) == targets
    assert metrics['cross'].get(card['key'], 0) == len(targets)
    other_dois = (paper.get('xref') or {}).get('doi_aliases', [])
    assert card.get('doiAliases', []) == other_dois
    for other in other_dois:
        assert other.lower() not in doi and other.lower() not in aliases
        aliases.add(other.lower())
        if paper['venue']['short'] == 'IPSN' and other.startswith('10.1109/'):
            assert paper['doi'].startswith('10.1145/')
    annotation = paper.get('annotation') or {}
    if annotation:
        counts['review'] += int(bool(annotation['review']))
        for tag, field, missing in [('modality','signal','Unclassified'),
                                    ('phenomenon','physics','Unassigned'),
                                    ('simulator','scene','Unassigned')]:
            if paper['ours'][tag] == missing:
                assert field in annotation['review'], card['key']
print(f"{counts['multimodal']:,} multimodal papers. {counts['review']:,} papers have fields to verify.")

# Cross-view release invariants. Counts may change every quarter.
import re
import struct
actual = set(papers)
stars = catalog_index('stars', 'SensingStars', 'home')
assert len(stars) == len(actual) and {r[0] for r in stars} == actual
scope = catalog_index('scope', 'SensingScope')
assert scope['authors'] == len(profiles) and scope['papers'] == len(actual)
assert sum(scope['annual']) == len(actual)
assert all(n == sum(x['venue']['year'] == year for x in papers.values())
           for year, n in enumerate(scope['annual'], scope['from']))
assert set(faculty['records']) <= profiles
assert set(sites) <= profiles
assert faculty['checked'] + len(faculty['inactive']) + len(faculty['missing']) == len(profiles)
for card in library:
    p = papers[card['key']]
    assert card['authors'] == [[a['name'], a.get('orcid') or ''] for a in p['authors']]
    assert (card['doi'] or '').lower() == (p['doi'] or '').lower()
    assert (card['year'], card['venue']) == (p['venue']['year'], p['venue']['short'])
with (root/'pages/history/phrases.bin').open('rb') as f:
    header = json.loads(f.read(struct.unpack('<I', f.read(4))[0]))
    assert set(header['offsets']) == actual and len(f.read()) == header['end'] * 4
assert embedded('Conference-Coverage.html', 'imwut-data') == embedded('IMWUT-Coverage.html')
for name in ['Sensing-Universe.html','Conference-Coverage.html','IMWUT-Coverage.html','Sensing-Statistics.html']:
    html = read(name)
    assert 'id="lang"' not in html and 'lang="en"' in html and 'lang=zh' not in html, name
# Preserve original scholarly titles, including Japanese characters in Satori.
for folder in [root, root/'pages', root/'statistics']:
    paths = folder.glob('*') if folder == root else folder.rglob('*')
    for path in paths:
        if path.suffix not in {'.html', '.js', '.css', '.json', '.csv'}:
            continue
        content = path.read_text(encoding='utf-8-sig').replace('Satori 悟り','Satori')
        assert not re.search(r'[\u3400-\u9fff]', content), f'Check public English text in {path}'
print('English pages, graph, rankings, history and overview data agree.')
subprocess.run(['node', str(root/'tools/check-rankings.cjs')], check=True)
