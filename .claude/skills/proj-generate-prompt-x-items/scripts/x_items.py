#!/usr/bin/env python3
"""Save the week's X posts and record the shortlist.

Thin CLI wrapper. The logic lives in packages/fetchers
(aibytes_fetchers.x_paste). Used by /proj-fetch-from-x and
/proj-generate-prompt-x-items.

    x_items.py prompt    [--date D]                          print the Grok prompt for the week
    x_items.py save      --input PASTE [--date D]            check JSON and save the snapshot
    x_items.py review    [--date D] [--insight URL...] [--announcement URL...]
    x_items.py move      URL... --to BUCKET [--date D]       re-file posts put in the wrong list
    x_items.py title     URL --text TITLE [--date D]         2-line newsletter title for a long post
    x_items.py shortlist --insight URL... --announcement URL... [--date D]
    x_items.py emoji     URL EMOJI [URL EMOJI ...] [--date D]  the emoji each Viral on X row opens with
    x_items.py render    [--format html|substack|beehiiv] [--section S] [--number 0x02] [--date D]
                         [--issue-slug issue-N] [--content-root content]
    x_items.py verify    [--issue ISSUE.html] [--substack EXPORT.html] [--export EXPORT.html] [--section S] [--date D]
                         [--issue-slug issue-N] [--content-root content]

`review` writes x_review.md (Insights and Announcements tables) next to
x_data.json so the publisher can pick. save/move/title/shortlist/emoji also
refresh that file. render prints the shortlisted posts as newsletter HTML
for /generate-newsletter-content; verify checks a built issue carries them
unchanged and in order.

Every command takes --output-root. The snapshot is
newsletter/data/<yyyy>/<mm>/weeks/week-<NN>/x/x_data.json, with the week taken
from --date (default today).
"""

import argparse
import datetime as dt
import json
import pathlib
import sys

REPO_ROOT = pathlib.Path(__file__).resolve().parents[4]
sys.path.insert(0, str(REPO_ROOT / "packages" / "fetchers"))
sys.path.insert(0, str(REPO_ROOT / "packages" / "feed-schema"))

from aibytes_fetchers import x_paste, x_render
import gist_contract


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    common = argparse.ArgumentParser(add_help=False)
    common.add_argument("--date", default=dt.date.today().isoformat(), help="snapshot date, YYYY-MM-DD (default today)")
    common.add_argument("--output-root", default="newsletter/data", help="root data directory (default newsletter/data)")
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("prompt", parents=[common], help="print the Grok prompt with the week filled in")
    save = sub.add_parser("save", parents=[common], help="check Grok's paste and save the snapshot")
    save.add_argument("--input", required=True, help="file holding Grok's reply ('-' for stdin)")
    mv = sub.add_parser("move", parents=[common], help="move posts to another bucket")
    mv.add_argument("urls", nargs="+")
    mv.add_argument("--to", required=True, choices=x_paste.BUCKETS)
    rv = sub.add_parser("review", parents=[common], help="write Insights and Announcements markdown tables")
    rv.add_argument("--insight", nargs="*", default=None, metavar="URL",
                    help="tick these insight URLs (default: recorded shortlist)")
    rv.add_argument("--announcement", nargs="*", default=None, metavar="URL",
                    help="tick these announcement URLs (default: recorded shortlist)")
    sl = sub.add_parser("shortlist", parents=[common], help="record the posts that go into the issue")
    sl.add_argument("--insight", nargs="+", required=True, metavar="URL")
    sl.add_argument("--announcement", nargs="+", required=True, metavar="URL")
    tl = sub.add_parser("title", parents=[common], help="set a 2-line newsletter title for a long post")
    tl.add_argument("url", help="https://x.com/<handle>/status/<id>")
    tl.add_argument("--text", required=True, help="the title; use \\n for a second line")
    em = sub.add_parser("emoji", parents=[common], help="set the emoji each Viral on X row opens with")
    em.add_argument("pairs", nargs="+", metavar="URL EMOJI", help="shortlisted insight url, then its emoji; repeatable")
    rd = sub.add_parser("render", parents=[common], help="print the shortlisted posts as newsletter HTML")
    rd.add_argument("--format", choices=("html", "substack", "beehiiv"), default="html",
                    help="html fills the issue template; substack is the Substack export's markup; "
                         "beehiiv is the old Beehiiv export snippet (default html)")
    rd.add_argument("--section", choices=("announcements", "viral", "both"), default="both")
    rd.add_argument("--number", default="0x02", help="Viral on X section number, beehiiv only (default 0x02)")
    rd.add_argument("--issue-slug", help="issue-N: look up gist slugs in content/gists/index.json")
    rd.add_argument("--content-root", default="content", help="content tree for --issue-slug (default content)")
    vf = sub.add_parser("verify", parents=[common], help="check an issue carries the shortlisted posts unchanged")
    vf.add_argument("--issue", help="the issue HTML (checked against the html format)")
    vf.add_argument("--substack", help="the Substack export page (checked against the substack format)")
    vf.add_argument("--export", help="the Beehiiv export page (checked against the beehiiv format)")
    vf.add_argument("--section", choices=("announcements", "viral", "both"), default="both",
                    help="the X sections the issue carries (default both); viral when it has no announcements card")
    vf.add_argument("--issue-slug", help="issue-N: the same gist lookup render used")
    vf.add_argument("--content-root", default="content", help="content tree for --issue-slug (default content)")

    args = parser.parse_args(argv)
    as_of = dt.date.fromisoformat(args.date)
    path = x_paste.snapshot_path(as_of, args.output_root)

    if args.command == "prompt":
        print(x_paste.prompt(as_of))
        return 0

    if args.command == "save":
        raw = sys.stdin.read() if args.input == "-" else pathlib.Path(args.input).read_text()
        try:
            paste = x_paste.parse_paste(raw)
        except ValueError as exc:
            print(f"error: {exc}", file=sys.stderr)
            return 1
        errors, warnings = x_paste.check(paste, as_of)
        for line in errors:
            print(f"error: {line}", file=sys.stderr)
        for line in warnings:
            print(f"warning: {line}")
        if errors:
            print(f"not saved: {len(errors)} error(s)", file=sys.stderr)
            return 1
        snapshot = x_paste.build(paste, as_of)
        x_paste.write(path, snapshot)
        review = _write_review(as_of, args.output_root, snapshot)
        print(f"wrote {_shown(path)} ({len(paste['announcements'])} announcements, "
              f"{len(paste['insights'])} insights, {len(warnings)} warning(s))")
        print(f"wrote {_shown(review)}")
        return 0

    if not path.is_file():
        print(f"error: no snapshot at {_shown(path)}; run save first", file=sys.stderr)
        return 1
    snapshot = x_paste.load(path)
    if args.command in ("render", "verify"):
        if not snapshot.get("shortlist"):
            print(f"error: {_shown(path)} has no shortlist; run shortlist first", file=sys.stderr)
            return 1
        return _render(args, snapshot) if args.command == "render" else _verify(args, snapshot)
    if args.command == "review":
        review = _write_review(
            as_of, args.output_root, snapshot,
            insight=args.insight, announcement=args.announcement,
        )
        print(f"wrote {_shown(review)}")
        return 0
    try:
        if args.command == "emoji":
            if len(args.pairs) % 2:
                raise ValueError("give each url its emoji: URL EMOJI [URL EMOJI ...]")
            pairs = list(zip(args.pairs[::2], args.pairs[1::2]))
            x_paste.set_emoji(snapshot, pairs)
            print(f"set {len(pairs)} emoji")
        elif args.command == "move":
            x_paste.move(snapshot, args.urls, args.to)
            print(f"moved {len(args.urls)} post(s) to {args.to}")
        elif args.command == "title":
            x_paste.set_newsletter_title(snapshot, args.url, args.text.replace("\\n", "\n"))
            print(f"set newsletter_title on {args.url}")
        else:
            for line in x_paste.set_shortlist(snapshot, args.insight, args.announcement):
                print(f"warning: {line}")
            print(f"shortlisted {len(args.insight)} insight(s), {len(args.announcement)} announcement(s)")
    except ValueError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    x_paste.write(path, snapshot)
    review = _write_review(as_of, args.output_root, snapshot)
    print(f"wrote {_shown(path)}")
    print(f"wrote {_shown(review)}")
    return 0


def _gist_urls(args, snapshot):
    """post url → newsletter gist URL, from content/gists/index.json.

    None without --issue-slug. Raises ValueError when the slug is given and
    the index is missing or not JSON, so render/verify cannot silently ship
    the Issues 1–18 layout.
    """
    slug = getattr(args, "issue_slug", None)
    if not slug:
        return None
    path = pathlib.Path(args.content_root) / "gists" / "index.json"
    if not path.is_file():
        raise ValueError(f"no gist index at {path}; run gists build --issue {slug} first")
    try:
        entries = {e["source_key"]: e["slug"] for e in json.loads(path.read_text()).get("gists") or []
                   if isinstance(e, dict) and e.get("source_key") and e.get("slug")}
    except ValueError as exc:
        raise ValueError(f"{path} is not valid JSON") from exc
    linked = None
    urls = {}
    shortlisted = set()
    for bucket in ("insight", "announcement"):
        shortlisted.update((snapshot.get("shortlist") or {}).get(bucket) or [])
    for post in snapshot.get("posts") or []:
        if post.get("url") not in shortlisted:
            continue
        try:
            key = gist_contract.source_key(post["url"])
        except ValueError:
            continue
        gist_slug = entries.get(key)
        if not gist_slug:
            # The post may be a source of a gist made for the same story.
            if linked is None:
                linked = gist_contract.linked_sources(path.parent)
            gist_slug = linked.get(key)
        if gist_slug:
            urls[post["url"]] = x_render.gist_newsletter_url(gist_slug, slug)
    return urls


def _render(args, snapshot):
    try:
        gist_urls = _gist_urls(args, snapshot)
    except ValueError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    blocks, warnings = x_render.render(snapshot, args.format, args.number, gist_urls=gist_urls)
    for line in warnings:
        print(f"warning: {line}", file=sys.stderr)
    wanted = ("announcements", "viral") if args.section == "both" else (args.section,)
    for name in wanted:
        if args.section == "both":
            print(f"<!-- x_render: {name} -->")
        print(blocks[name])
    return 0


def _verify(args, snapshot):
    pages = [(f, fmt) for f, fmt in ((args.issue, "html"), (args.substack, "substack"), (args.export, "beehiiv")) if f]
    if not pages:
        print("error: pass --issue, --substack and/or --export", file=sys.stderr)
        return 1
    failed = False
    try:
        gist_urls = _gist_urls(args, snapshot)
    except ValueError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    for file, fmt in pages:
        sections = ("announcements", "viral") if args.section == "both" else (args.section,)
        problems = x_render.verify(snapshot, pathlib.Path(file).read_text(), fmt, sections, gist_urls=gist_urls)
        for line in problems:
            print(f"error: {file}: {line}", file=sys.stderr)
        failed |= bool(problems)
        if not problems:
            print(f"ok: {file} carries every shortlisted post unchanged")
    return 1 if failed else 0


def _write_review(as_of, output_root, snapshot, insight=None, announcement=None):
    path = x_paste.review_path(as_of, output_root)
    x_paste.write_review(path, snapshot, insight=insight, announcement=announcement)
    return path


def _shown(path):
    try:
        return path.relative_to(REPO_ROOT)
    except ValueError:
        return path


if __name__ == "__main__":
    sys.exit(main())
