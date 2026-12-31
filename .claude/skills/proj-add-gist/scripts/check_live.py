#!/usr/bin/env python3
"""Check that a published gist is live and shares properly (AIB-168j).

    check_live.py SLUG [--wait SECONDS]

Compares the live page with the gist file in content/: the page answers, its
data is this version, its title and description are there, and its share image
loads. Exits 1 with what is wrong.
"""

import argparse
import html.parser
import json
import pathlib
import sys
import time

REPO = pathlib.Path(__file__).resolve().parents[4]
sys.path.insert(0, str(REPO / "packages" / "fetchers"))

from aibytes_fetchers import http  # noqa: E402

BASE_URL = "https://aibytes.io"
POLL = 15


class _Meta(html.parser.HTMLParser):
    def __init__(self):
        super().__init__()
        self.found = {}

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        name = attrs.get("property") or attrs.get("name")
        if tag == "meta" and name:
            self.found[name] = attrs.get("content") or ""


def problems(slug, content_root, base=BASE_URL, fetch=http.fetch):
    """What is wrong with the live gist, or []."""
    gist = json.loads((pathlib.Path(content_root) / "gists" / f"{slug}.json").read_text())
    page_url = f"{base}/gists/{slug}/"
    page = fetch(page_url)
    if not page.ok:
        return [f"{page_url} answered {page.status or page.error}"]
    found = []
    data = fetch(f"{base}/content/gists/{slug}.json")
    try:
        live = data.json() if data.ok else None
    except ValueError:
        live = None
    if live != gist:
        found.append("the live gist data is not the version in content/ yet")

    parser = _Meta()
    parser.feed(page.text())
    meta = parser.found
    if gist["title"] not in meta.get("og:title", ""):
        found.append(f"og:title is {meta.get('og:title')!r}, without the gist's title")
    if not meta.get("og:description"):
        found.append("og:description is missing")
    image = meta.get("og:image")
    figure = (gist.get("figure") or {}).get("url")
    if not image:
        found.append("og:image is missing")
    elif figure and image != figure:
        found.append(f"og:image is {image}, not the gist's picture {figure}")
    for url in sorted({u for u in (image, figure) if u}):
        picture = fetch(url)
        if not picture.ok or not (picture.header("Content-Type") or "").startswith("image/"):
            found.append(f"the picture {url} does not load ({picture.status or picture.error})")
    return found


def wait(slug, content_root, seconds, sleep=time.sleep, clock=time.monotonic, **kw):
    """`problems`, asked again until there are none or the time is up."""
    end = clock() + seconds
    while True:
        found = problems(slug, content_root, **kw)
        if not found or clock() + POLL > end:
            return found
        sleep(POLL)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("slug")
    parser.add_argument("--wait", type=int, default=0, metavar="SECONDS", help="keep trying this long; Pages takes minutes")
    parser.add_argument("--content-root", default=str(REPO / "content"))
    args = parser.parse_args(argv)
    if not (pathlib.Path(args.content_root) / "gists" / f"{args.slug}.json").exists():
        print(f"error: there is no gist {args.slug} in {args.content_root}", file=sys.stderr)
        return 1
    found = wait(args.slug, args.content_root, args.wait)
    for line in found:
        print(f"problem: {line}")
    if not found:
        print(f"live: {BASE_URL}/gists/{args.slug}/")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
