"""Preview this checkout on the local machine. Only serve the public site."""
import argparse
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit,unquote

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = {'index.html','pages','semantic','statistics','kb.json','CREDITS.md',
          'Sensing-Statistics.html','Sensing-Universe.html','IMWUT-Coverage.html',
          'Conference-Coverage.html','apple-touch-icon.png','favicon.png','favicon.svg',
          'icon-64.png','icon-180.png'}

class Site(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript',
                      '.wasm': 'application/wasm', '.glb': 'model/gltf-binary',
                      '.woff2':'font/woff2', '.json':'application/json'}
    def translate_path(self, path):
        rel=unquote(urlsplit(path).path).lstrip('/') or 'index.html'
        if rel == 'favicon.ico':
            rel='favicon.png'
        parts=Path(rel).parts
        target=(ROOT/rel).resolve()
        if (not parts or parts[0] not in PUBLIC or any(x.startswith('.') for x in parts)
            or ROOT not in target.parents):
            return str(ROOT/'unavailable')
        return str(target)
    def list_directory(self, path):
        self.send_error(404)
    def log_message(self, fmt, *args):
        if len(args)>1 and str(args[1]).startswith(('4','5')):
            super().log_message(fmt,*args)
    def end_headers(self):
        self.send_header('Cache-Control','no-cache')
        super().end_headers()

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port',type=int,default=8765)
    args=parser.parse_args()
    # A browser can request many scripts at once after a change of filters.
    class PreviewServer(ThreadingHTTPServer):
        request_queue_size = 64

    with PreviewServer(('127.0.0.1',args.port),Site) as server:
        print('Local preview at http://127.0.0.1:%d/'%server.server_port,flush=True)
        server.serve_forever()
