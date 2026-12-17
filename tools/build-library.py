#!/usr/bin/env python3
"""Refresh the embedded public library from a bilingual Sensing Universe catalog."""
import argparse
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'Sensing-Universe.html'


def read_dataset(doc, element):
    start = doc.index('>', doc.index(f'id="{element}"')) + 1
    return json.loads(doc[start:doc.index('</script>', start)])


def public_papers(catalog):
    """Construct fresh records, carrying over only public bibliographic fields."""
    records = read_dataset(catalog, 'dataset')['old']
    locale = read_dataset(catalog, 'locale-zh')
    for pos, paper in enumerate(records):
        if paper['status'] not in ('listed', 'additional'):
            continue
        changes = locale['changes']['old'].get(str(pos), {})

        def localized(field):
            values = [paper.get(field) or '']
            if field in changes:
                delta = changes[field]
                # The bilingual catalog stores a phrase ID or a literal replacement.
                values.append(delta[0] if isinstance(delta, list) else locale['phrases'][delta])
            assert all(isinstance(x, str) for x in values)
            return values

        authors = []
        for author in paper['authors']:
            oid = author.get('orcid') or ''
            if oid and not re.fullmatch(r'\d{4}-\d{4}-\d{4}-\d{3}[0-9X]', oid):
                raise ValueError(f'Unexpected ORCID format in {paper["key"]}')
            authors.append([author['name'], oid])
        sense = paper['sensing']
        mode = sense['mode']
        if mode == 'joint':
            if len(sense['modalities']) > 1:
                mode = 'multi'
            elif all(a.get('family') for a in sense['signals']):
                mode = 'same'
            else:
                mode = 'uncertain'
        key = paper['key']
        yield {
            'key': 'chen2026eventpro' if key == 'chen2026propeller' else key,
            'doi': (paper.get('doi') or '').lower(),
            'title': paper['title'], 'year': paper['year'], 'venue': paper['venue'],
            'authors': authors, 'mode': mode, 'families': sense['modalities'],
            'application': localized('application'), 'signal': localized('signal')
        }


# The public snapshot has incomplete type metadata. The following allowlist
# covers higher-education names without University/College in the untyped set.
ACADEMIC_NAMES = {
    'Worcester Polytechnic Institute', 'Télécom Paris', 'TU Wien',
    'Korea Advanced Institute of Science and Technology', 'William & Mary',
    'Colorado School of Mines', 'Politecnico di Torino', 'Politecnico di Milano',
    'Japan Advanced Institute of Science and Technology', 'EURECOM',
    'UNSW Sydney', 'Medizinische Hochschule Hannover', 'ETH Zurich',
    'Gwangju Institute of Science and Technology', 'Institut Polytechnique de Paris',
    'Télécom SudParis', 'Institute of Science Tokyo',
    'Technological and Higher Education Institute of Hong Kong',
    'Ulsan National Institute of Science and Technology',
    'École Polytechnique Fédérale de Lausanne', 'Weizmann Institute of Science',
    'Pratt Institute', 'Nara Institute of Science and Technology', 'Virginia Tech',
}


def is_university(record):
    name = record['name']
    if name.endswith(' System') or name in {
            'Seattle Academy of Arts and Sciences', 'Munich Center for Machine Learning'}:
        return False
    if record.get('type'):
        return record['type'] == 'education'
    if re.search(r'Hospital|Medical Center|Laboratory|Research Institute|Centre Inria', name, re.I):
        return False
    return name in ACADEMIC_NAMES or bool(re.search(
        r'\b(?:universi\w*|college|institute of technology)\b', name, re.I))


def build_universities(items):
    """Create a small, lazy-loaded index without changing the embedded papers."""
    kb = json.loads((ROOT/'kb.json').read_text(encoding='utf-8'))
    institutions = kb['institutions']
    schools = {k: r for k, r in institutions.items() if is_university(r)}
    records = {p['key']: p for p in kb['papers']}

    # Match missing IDs conservatively. Only accept a unique, complete name
    # before an address, never an acronym, author identity or fuzzy substring.
    names = {}
    normalize = lambda s: ' '.join(s.casefold().split())
    for k, record in institutions.items():
        names.setdefault(normalize(record['name']), set()).add(k)

    def resolve(author):
        ids = set(author.get('inst') or [])
        if not ids:
            for text in author.get('affiliations', []):
                parts = normalize(text).split(',')
                for end in range(len(parts), 0, -1):
                    matches = names.get(','.join(parts[:end]).strip())
                    if matches:
                        if len(matches) == 1:
                            ids.update(matches)
                        break
        return sorted(ids & schools.keys())

    by_paper = {}
    used = set()
    for item in items:
        paper = records[item['key']]
        authors = paper['authors']
        if [a['name'] for a in authors] != [a[0] for a in item['authors']]:
            raise ValueError(f'Check author order for {item["key"]}')
        matches = [resolve(a) for a in authors]
        if any(matches):
            by_paper[item['key']] = matches
            for ids in matches:
                used.update(ids)
    index = {
        'schools': {k: [schools[k]['name'], schools[k]['country'],
                        schools[k]['acronyms'], schools[k]['alternatives']] for k in sorted(used)},
        'papers': by_paper,
    }
    body = json.dumps(index, ensure_ascii=False, separators=(',', ':'))
    (ROOT/'pages/catalog/universities.js').write_text(
        '// Generated by tools/build-library.py --rankings-only\n'
        'window.universityIndex=' + body + ';\n', encoding='utf-8')
    print(f'{len(used):,} universities matched on {len(by_paper):,} of {len(items):,} papers.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--rankings-only', action='store_true', help='Refresh only the university ranking index')
    parser.add_argument('catalog', type=Path, nargs='?', help='Input bilingual catalog, outside this site')
    args = parser.parse_args()
    if args.rankings_only:
        build_universities(read_dataset(OUTPUT.read_text(encoding='utf-8'), 'papers-data'))
        return
    if not args.catalog:
        parser.error('Provide a catalog or --rankings-only')
    if args.catalog.resolve() == OUTPUT:
        parser.error("The input catalog and output page must differ")
    items = sorted(public_papers(args.catalog.read_text(encoding='utf-8')),
                   key=lambda p: (-p['year'], p['venue'], p['title'].casefold()))
    ids = [p['doi'] or p['key'] for p in items]
    assert items and len(ids) == len(set(ids)) == len({p['key'] for p in items})
    body = json.dumps(items, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
    build_universities(items)
    template = OUTPUT.read_text(encoding='utf-8')
    start = template.index('>', template.index('id="papers-data"')) + 1
    end = template.index('</script>', start)
    OUTPUT.write_text(template[:start] + body + template[end:], encoding='utf-8')
    profiles = {oid for p in items for _, oid in p['authors'] if oid}
    print(f'Library contains {len(items):,} papers and {len(profiles):,} distinct ORCIDs.')


if __name__ == '__main__':
    main()

