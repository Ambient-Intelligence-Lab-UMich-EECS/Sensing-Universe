"""Rebuild Universe's local MiniLM search index without contacting any APIs.

Requires Node.js 22+, Python 3.11+, numpy, onnxruntime and tokenizers.
From the repository, run python3 tools/rebuild-universe-search.py --kb /path/to/kb.json
to index both paper cards and abstracts. Only public card text and numerical vectors
are emitted. Without --kb, or with a public KB lacking abstracts, preserve existing abstract vectors.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import subprocess

import numpy as np
import onnxruntime as ort
import tokenizers

ort.disable_telemetry_events()

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "semantic"
MANIFEST = BASE / "manifest.json"
M = json.loads(MANIFEST.read_text())
MODEL = BASE / M["model"]["dir"] / M["model"]["local"]
DIMS = M["universe"]["dims"]


def source(kb):
    # Use the same text recipe as the browser. Never add private KB fields to cards.
    command = """
        import {readFileSync} from 'node:fs'
        import {pathToFileURL} from 'node:url'
        const {cardText, abstractText, RECIPE} = await import(pathToFileURL(process.argv[1]))
        const html = readFileSync("pages/universe/index.html","utf8")
        const dataset = JSON.parse(html.split('id="kb-data">')[1].split('</script>')[0])
        const papers = dataset.papers.filter(p => ['listed','additional'].includes(p.status))
        const lookup = new Map()
        if(process.argv[2]){
            const db = JSON.parse(readFileSync(process.argv[2],"utf8"))
            for(const p of db.papers) {
                if (!['listed','additional'].includes(p.status)) continue
                lookup.set(p.key, p)
                if(p.doi) lookup.set(p.doi.toLowerCase(), p)
            }
        }
        const rows = papers.map(p=>{
            const ref = lookup.get(p.doi?.toLowerCase()) || lookup.get(p.key) ||
                (p.key === 'chen2026eventpro' && lookup.get('chen2026propeller'))
            return [p.key, cardText(p), ref ? abstractText(ref) : abstractText(p)]
        })
        process.stdout.write(JSON.stringify({recipe:RECIPE,rows}))
    """
    path = (BASE / M['worker']).with_name('texts.js')
    payload = subprocess.check_output(['node', '--input-type=module', '-e', command,
                                       str(path), str(kb) if kb else ''], cwd=ROOT)
    data = json.loads(payload)
    assert data['recipe'] == M['recipe']
    keys, cards, abstracts = map(list, zip(*data['rows']))
    assert len(keys) == len(set(keys)) and all(cards)
    return keys, cards, abstracts


def encoder():
    assert M['model']['pooling'] == 'mean' and M['model']['dtype'] == 'q8'
    tok = tokenizers.Tokenizer.from_file(str(MODEL / 'tokenizer.json'))
    if hasattr(tok, 'compile'):
        tok.truncation = tokenizers.Truncation(256)
        tok.padding = tokenizers.Padding()
        tok = tok.compile()
    else:
        tok.enable_truncation(256)
        tok.enable_padding()
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 4
    opts.inter_op_num_threads = 1
    model = ort.InferenceSession(str(MODEL / 'onnx/model_quantized.onnx'), opts,
                                 providers=['CPUExecutionProvider'])

    def encode(texts):
        inputs = tok.encode_batch(texts)
        feed = {name: np.array([getattr(row, attr) for row in inputs], np.int64)
                for name, attr in [('input_ids', 'ids'), ('attention_mask', 'attention_mask'),
                                   ('token_type_ids', 'type_ids')]}
        hidden = model.run(None, feed)[0]
        pooled = (hidden * feed['attention_mask'][:, :, None].astype(np.float32)).sum(axis=1)
        vectors = pooled / np.linalg.norm(pooled, axis=1, keepdims=True)
        scale = np.max(np.abs(vectors), axis=1) / 127
        assert np.all(np.isfinite(scale)) and np.all(scale > 0)
        return np.rint(vectors / scale[:, None]).astype(np.int8), scale
    return encode


def write_index(extension, content):
    name = f'universe-{sha256(content).hexdigest()[:10]}.{extension}'
    (BASE / name).write_bytes(content)
    return name


def pack(obj):
    return json.dumps(obj, separators=(',', ':'), ensure_ascii=False).encode()


def build(kb):
    old_index = M['universe']
    keys, cards, abstracts = source(kb)
    n = len(keys)
    vectors = np.zeros((2, n, DIMS), np.int8)
    scales = np.zeros((2, n), np.float32)
    if not kb or not any(abstracts):
        prior = json.loads((BASE / old_index['json']).read_text())
        previous = np.fromfile(BASE / old_index['bin'], dtype=np.int8).reshape(2, -1, DIMS)
        indices = {k: i for i, k in enumerate(prior['keys'])}
        for i, k in enumerate(keys):
            if k in indices and not abstracts[i]:
                j = indices[k]
                vectors[1, i] = previous[1, j]
                scales[1, i] = prior['abstract_scale'][j]

    encode = encoder()
    for part, texts in enumerate([cards, abstracts]):
        ordered = sorted((i for i in range(n) if texts[i]), key=lambda i: len(texts[i]))
        for step in range(0, len(ordered), 12):
            batch = ordered[step:step+12]
            vectors[part, batch], scales[part, batch] = encode(
                [M['model']['passage'] + texts[i] for i in batch])
            if step % 600 == 0:
                print(('cards', 'abstracts')[part], step, '/', len(ordered), flush=True)
    assert np.all(scales[0] > 0)
    index = dict(rows=n, dims=DIMS, keys=keys, card_scale=scales[0].tolist(),
                 abstract_scale=scales[1].tolist(), cards=cards)
    M['universe'] = dict(json=write_index('json', pack(index)),
                         bin=write_index('bin', vectors.tobytes()), rows=n, dims=DIMS,
                         abstracts=int(np.count_nonzero(scales[1])),
                         kb_sha256=sha256(pack([keys, cards])).hexdigest(), kb_form='public-cards')
    if 'commit' in M:
        M['upstream'] = {k: M.pop(k) for k in ('what', 'created', 'commit')}
    M['what'] = 'Sensing Universe and Sensing World search'
    MANIFEST.write_text(json.dumps(M, ensure_ascii=False, indent=1) + '\n')
    for kind in ('json', 'bin'):
        if old_index[kind] != M['universe'][kind]:
            print(f"Superseded asset, safe to remove after verification: semantic/{old_index[kind]}")
    print(M['universe'])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--kb', type=Path, help='Optional local KB for embedding abstracts.')
    args = parser.parse_args()
    build(args.kb.resolve() if args.kb else None)
