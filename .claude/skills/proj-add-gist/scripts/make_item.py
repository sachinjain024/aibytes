#!/usr/bin/env python3
"""Build item.json for `gists.py add` from a link (AIB-168j).

    make_item.py URL [--hn ID] [--summary TEXT] [--tag NAME ...] [--output FILE]

Fills in every fact the source gives: title, source, thread, category, signals
and post time. The summary and tags are the writer's; without them the file is
written anyway, and the script says what is still missing.

An edition item needs one of the four sources, so a link that is not a
TechCrunch, GitHub or Product Hunt page needs its Hacker News thread. It is
looked up by URL when --hn is not given.
"""

import argparse
import json
import pathlib
import sys
import urllib.parse

REPO = pathlib.Path(__file__).resolve().parents[4]
for package in ("gists", "curate", "feed-schema", "fetchers"):
    sys.path.insert(0, str(REPO / "packages" / package))

from aibytes_curate import adapters, merge  # noqa: E402
from aibytes_fetchers import article, github_repo, hn_thread  # noqa: E402
import gist_contract  # noqa: E402
import validate as contract  # noqa: E402

DEFAULT_OUTPUT = ".cache/gists/add/item.json"


class ItemError(Exception):
    """No item can be made from this link. Nothing was written."""


def make_item(url, hn=None, title=None, category=None, summary=None, tags=()):
    """The item, with facts from the source. Raises ItemError."""
    url = adapters.clean_url(url)
    if not url:
        raise ItemError("the link must be a full http(s) address")
    parts = urllib.parse.urlsplit(url)
    host = (parts.hostname or "").lower()
    host = host[4:] if host.startswith("www.") else host
    path = [p for p in parts.path.split("/") if p]
    if host == "news.ycombinator.com":
        hn = hn or (urllib.parse.parse_qs(parts.query).get("id") or [None])[0]
        url = None  # the thread says what it links to

    item = {"title": title, "summary": summary, "url": url}
    if hn is not None:
        _from_hn(item, hn)
    elif host == "techcrunch.com":
        page = article.article_text(url)
        item.update(source="techcrunch", source_url=url, category="news")
        item["title"] = title or page.get("title")
    elif host == "github.com" and len(path) >= 2:
        url = f"https://github.com/{path[0]}/{path[1]}"
        repo = github_repo.repo_details(path[0], path[1])
        if not repo["ok"]:
            raise ItemError(f"GitHub did not answer for {path[0]}/{path[1]}: {repo['error']}")
        item.update(title=title or f"{path[0]}/{path[1]}", url=url, source="github", source_url=url, category="repos",
                    image={"type": "avatar", "url": f"https://github.com/{urllib.parse.quote(path[0])}.png?size=80"},
                    signals=_counts(stars=repo["stats"].get("stars"), forks=repo["stats"].get("forks")))
        if repo["stats"].get("language"):
            item["meta"] = {"language": repo["stats"]["language"]}
    elif host == "producthunt.com" and path[:1] in (["products"], ["posts"]):
        item.update(source="producthunt", source_url=url, category="launches")
    else:
        story = hn_thread.find_story(url)
        if story is None:
            raise ItemError("this link is not on TechCrunch, GitHub or Product Hunt, and no Hacker News thread "
                            "was submitted with it. Find a thread about the story and pass --hn ID")
        _from_hn(item, story["id"])

    if category:
        item["category"] = category
    if not item.get("title"):
        raise ItemError("the source gave no title; pass --title")
    item["tags"] = list(tags)
    item.setdefault("image", {"type": "none"})
    order = ("title", "summary", "url", "source", "source_url", "category", "tags", "image",
             "signals", "meta", "published_at")
    return {key: item[key] for key in order if item.get(key) not in (None, {})}


def _from_hn(item, hn_id):
    if not str(hn_id).isdigit():
        raise ItemError(f"--hn {hn_id!r} must be the number in the thread's address")
    found = hn_thread.hn_thread(int(hn_id))
    if not found.get("title"):
        raise ItemError(f"Hacker News did not answer for thread {hn_id}: {found.get('error') or 'no such story'}")
    thread = hn_thread.ITEM_URL.format(id=int(hn_id))
    item.update(title=item["title"] or found["title"], source="hackernews", source_url=thread, category="news",
                url=item["url"] or adapters.clean_url(found.get("url")) or thread,
                signals=_counts(points=found.get("points"), comments=found.get("descendants")))
    if found.get("by"):
        item["meta"] = {"author": found["by"]}
    if found.get("posted_at"):
        item["published_at"] = found["posted_at"]


def _counts(**values):
    return {key: value for key, value in values.items() if isinstance(value, int) and value >= 0}


def notes(item, content_root):
    """What the writer still has to do, and what is already published."""
    out = []
    root = pathlib.Path(content_root)
    if not item.get("summary"):
        out.append(f"still to write: summary (at most {contract.SUMMARY_MAX} characters)")
    if not item["tags"]:
        out.append("still to pick: tags, from content/tags.json")
    key = gist_contract.source_key(item["source_url"])
    index = json.loads((root / "gists" / "index.json").read_text())
    launch = item["source"] == "producthunt"
    published = []  # more than one only for launches
    for entry in index["gists"]:
        if entry["source_key"].split("#")[0] == key:
            published.append(entry["slug"])
    if launch:
        out.append("still to find: launch_id for gist.json, Product Hunt's number for this launch"
                   + (f"; its page already has {', '.join(sorted(published))}" if published else ""))
    elif published:
        out.append(f"this source already has a gist, {min(published)}: adding will update it")
    latest = max(e["date"] for e in json.loads((root / "index.json").read_text())["editions"])
    edition = json.loads((root / "editions" / f"{latest}.json").read_text())
    for other in edition["items"]:
        same_page = gist_contract.source_key(other["source_url"]) == key
        if same_page and launch and other["title"].casefold() != item["title"].casefold():
            out.append(f"the latest edition, {latest}, already carries another launch of this product, "
                       f"{other['id']}: adding will be refused, so use another date")
        elif same_page:
            out.append(f"the latest edition, {latest}, already carries it as {other['id']}: "
                       "adding will replace that item")
        elif merge.keys(other) & merge.keys(item):
            out.append(f"the latest edition, {latest}, already carries this link as {other['id']}: "
                       "adding will be refused, so correct that item instead")
    return out


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("url", help="the story: an article, a repo, a launch page or a Hacker News thread")
    parser.add_argument("--hn", default=None, metavar="ID", help="the Hacker News thread about it")
    parser.add_argument("--title", default=None, help="default: the source's own title")
    parser.add_argument("--category", default=None, choices=contract.CATEGORIES)
    parser.add_argument("--summary", default=None)
    parser.add_argument("--tag", action="append", default=[], dest="tags", help="repeat for more than one")
    parser.add_argument("--output", default=str(REPO / DEFAULT_OUTPUT))
    parser.add_argument("--content-root", default=str(REPO / "content"))
    args = parser.parse_args(argv)
    try:
        item = make_item(args.url, args.hn, args.title, args.category, args.summary, args.tags)
    except ItemError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    output = pathlib.Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(item, indent=2, ensure_ascii=False) + "\n")
    print(f"wrote {output}")
    for line in notes(item, args.content_root):
        print(f"  {line}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
