#!/usr/bin/env python3
"""Build the Substack export page for a link-list aiBytes_ issue.

The link-list layout (references/substack-link-list-layout.md) is already
made of the blocks Substack's editor keeps, so the body passes through almost
as written. The export only:

- drops the page chrome: the h1, subtitle and meta lines (they go into
  Substack's own fields), the preview note and every comment;
- turns each section header's logo into an emoji, because Substack splits an
  image in a heading into its own large block (Issue 23 paste test);
- points every "Summary" link at the row's live gist, with the three UTM
  tags, found in content/gists/index.json by the row's source link.

    link_list_export.py --issue newsletter/issues/2026/week-52-Issue-23/aiBytes-issue-23.html
    link_list_export.py --issue ... --body-only      print the body HTML instead

The page lands beside the issue as aiBytes-substack-export-issue-{num}.html,
in the same shell as substack_export.py's page.
"""

import argparse
import html
import importlib.util
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
REPO_ROOT = HERE.parents[3]
sys.path.insert(0, str(REPO_ROOT / "packages" / "feed-schema"))
from gist_contract import source_key  # noqa: E402
from item_id import weekly_item_id  # noqa: E402

_spec = importlib.util.spec_from_file_location("substack_export", HERE / "substack_export.py")
substack_export = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(substack_export)

GIST_URL = "https://aibytes.io/gists/{slug}?utm_source=newsletter&utm_medium=email&utm_campaign=issue-{num}"

# Header -> the emoji that replaces its logo in the export.
HEADER_EMOJI = {
    "Frontier Labs": "🏛️",
    "Worth Reading on X": "𝕏",
    "GitHub Projects": "🐙",
    "New AI Products": "🚀",
    "Hacker News": "🧵",
}


def gist_slugs(content_root):
    """source_key -> gist slug, from content/gists/index.json."""
    index = json.loads((pathlib.Path(content_root) / "gists" / "index.json").read_text(encoding="utf-8"))
    return {g["source_key"]: g["slug"] for g in index["gists"]}


def launch_slugs(content_root, num):
    """Product page key -> [(title, item id, slug)] for the launch gists in
    issue `num`.

    Every launch of a product links the same Product Hunt page, so the page
    alone can't name the gist; being in this issue, by name, does (AIB-180j)."""
    root = pathlib.Path(content_root)
    index = json.loads((root / "gists" / "index.json").read_text(encoding="utf-8"))
    found = {}
    for entry in index["gists"]:
        key = entry["source_key"].split("#")[0]
        path = root / "gists" / f"{entry['slug']}.json"
        if not key.startswith("producthunt.com/") or not path.exists():
            continue
        gist = json.loads(path.read_text(encoding="utf-8"))
        for appearance in gist["appearances"]:
            if appearance.get("issue_slug") == f"issue-{num}":
                found.setdefault(key, []).append((gist["title"], appearance["item_id"], entry["slug"]))
    return found


def _launch_slug(li, key, num, launches):
    """The gist of the launch this row names, or None. The row's name has to be
    the gist's title or the one its item id in this issue was made from: another
    launch's gist is worse than a link left pending."""
    bold = re.search(r"<(b|strong)>(.*?)</\1>", li, re.S)
    if not bold:
        return None
    name = " ".join(html.unescape(re.sub(r"<[^>]+>", "", bold.group(2))).split())
    item_id = weekly_item_id("producthunt", name, num)
    found = {slug for title, row_id, slug in launches.get(key, [])
             if title.casefold() == name.casefold() or row_id == item_id}
    return found.pop() if len(found) == 1 else None


def _header(inner):
    """An <h2>'s inner HTML -> its text, with any logo swapped for the section's emoji."""
    name = re.sub(r"<[^>]+>", "", inner).strip()
    if "<img" in inner:
        emoji = HEADER_EMOJI.get(name)
        if not emoji:
            raise ValueError(f"header {name!r} has a logo and no emoji in HEADER_EMOJI")
        name = f"{emoji} {name}"
    return name


def _link_row(li, num, slugs, missing, launches):
    """Point a row's Summary link at its gist; the row's other links are its sources."""
    hrefs = [html.unescape(h) for h in re.findall(r'<a href="([^"]*)"', li)]
    sources = [h for h in hrefs if h.startswith("http") and "aibytes.io/gists/" not in h]
    keys = [source_key(h) for h in sources]
    # A Product Hunt page's own key belongs to one of its launches, not to this row's.
    found = (_launch_slug(li, k, num, launches) if k.startswith("producthunt.com/") else slugs.get(k) for k in keys)
    slug = next((s for s in found if s), None)

    def summary(m):
        if not slug:
            missing.append(re.sub(r"<[^>]+>", "", li)[:80])
            return m.group(0)
        return f'<a href="{html.escape(GIST_URL.format(slug=slug, num=num))}">Summary</a>'

    return re.sub(r'<a href="[^"]*">Summary</a>', summary, li)


def convert(src, content_root):
    """{"title", "subtitle", "num", "body", "counts", "missing"} for one link-list issue."""
    if "{{" in src:
        raise ValueError("the issue still has unfilled {{TOKENS}}; finish it first")
    art = re.search(r'<article class="post">(.*?)</article>', src, re.S)
    if not art:
        raise ValueError('no <article class="post">: not a link-list issue')
    s = re.sub(r"<!--.*?-->", "", art.group(1), flags=re.S)
    title = html.unescape(re.search(r"<h1>(.*?)</h1>", s, re.S).group(1).strip())
    subtitle = html.unescape(re.search(r'<p class="sub">(.*?)</p>', s, re.S).group(1).strip())
    num = int(re.search(r"aiBytes_ #(\d+)", s).group(1))
    slugs, launches = gist_slugs(content_root), launch_slugs(content_root, num)

    out, counts, missing, section = [], {}, [], None
    body = s[s.find('<div class="intro">'):] if '<div class="intro">' in s else s
    for m in re.finditer(r'<h2>(.*?)</h2>|<hr class="close">|<hr>|<p[^>]*>(.*?)</p>|<ul[^>]*>(.*?)</ul>', body, re.S):
        tag = m.group(0)
        if tag.startswith("<h2>"):
            section = _header(m.group(1))
            out.append(f"<h2>{section}</h2>")
        elif tag.startswith("<hr"):
            out.append("<hr>")
        elif tag.startswith("<p"):
            if 'class="meta"' in tag or 'class="sub"' in tag:
                continue
            out.append(f"<p>{substack_export.clean(m.group(2))}</p>")
        else:
            lis = re.findall(r"<li[^>]*>(.*?)</li>", m.group(3), re.S)
            rows = [_link_row(substack_export.clean(li), num, slugs, missing, launches) for li in lis]
            out += ["<ul>", *(f"<li>{r}</li>" for r in rows), "</ul>"]
            if section:
                counts[section] = len(rows)
    return {"title": title, "subtitle": subtitle, "num": num, "body": "\n".join(out),
            "counts": counts, "missing": missing}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--issue", required=True, help="the finished link-list issue HTML")
    parser.add_argument("--content-root", default=str(REPO_ROOT / "content"), help="where gists/index.json is")
    parser.add_argument("--output", help="default: aiBytes-substack-export-issue-{num}.html beside the issue")
    parser.add_argument("--body-only", action="store_true", help="print the body HTML and write nothing")
    args = parser.parse_args(argv)

    issue = pathlib.Path(args.issue)
    try:
        result = convert(issue.read_text(encoding="utf-8"), args.content_root)
    except (ValueError, AttributeError, OSError) as err:
        print(f"error: {issue}: {err}", file=sys.stderr)
        return 1
    for row in result["missing"]:
        print(f"warning: no gist for row, Summary link left as is: {row}", file=sys.stderr)
    if args.body_only:
        print(result["body"])
        return 0
    out = pathlib.Path(args.output) if args.output else issue.with_name(f"aiBytes-substack-export-issue-{result['num']}.html")
    out.write_text(substack_export.page(result), encoding="utf-8")
    print(f"wrote {out}")
    for label, n in result["counts"].items():
        print(f"  {label}: {n}")
    return 1 if result["missing"] else 0


if __name__ == "__main__":
    sys.exit(main())
