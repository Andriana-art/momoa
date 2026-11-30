import argparse
from functools import partial
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit


DOCS = Path(__file__).resolve().parents[1] / "docs"
PREFIX = "/momoa/"


class PreviewHandler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        return super().translate_path("/" + path.removeprefix(PREFIX))

    def send_head(self):
        request = urlsplit(self.path)
        if request.path in ("/", PREFIX.rstrip("/")):
            self.send_response(HTTPStatus.MOVED_PERMANENTLY)
            self.send_header("Location", urlunsplit(("", "", PREFIX, request.query, "")))
            self.send_header("Content-Length", "0")
            self.end_headers()
            return None

        if (
            not request.path.startswith(PREFIX)
            or not Path(self.translate_path(self.path)).resolve().is_relative_to(DOCS)
        ):
            self.send_error(HTTPStatus.NOT_FOUND)
            return None

        return super().send_head()

    def list_directory(self, path):
        self.send_error(HTTPStatus.NOT_FOUND)
        return None

    def send_error(self, code, message=None, explain=None):
        if code != HTTPStatus.NOT_FOUND:
            return super().send_error(code, message, explain)

        content = (DOCS / "404.html").read_bytes()
        self.send_response(HTTPStatus.NOT_FOUND)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(content)


def main():
    parser = argparse.ArgumentParser(description="Aperçu local de MOMOA")
    parser.add_argument("port", nargs="?", type=int, default=8000, help="port local (8000 par défaut)")
    args = parser.parse_args()

    handler = partial(PreviewHandler, directory=DOCS)
    with ThreadingHTTPServer(("127.0.0.1", args.port), handler) as server:
        print(f"http://127.0.0.1:{server.server_port}{PREFIX}", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    main()
