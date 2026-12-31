"""`gists draft` and `gists build` (AIB-145y), and `gists add` (AIB-168j)."""

import argparse
import json
import pathlib
import sys

from . import DEFAULT_CACHE_ROOT, DEFAULT_CONTENT_ROOT, DEFAULT_DATA_ROOT, DEFAULT_PUBLIC_ROOT
from . import add as add_mod
from . import build as build_mod
from . import draft as draft_mod


def _common(sub):
    target = sub.add_mutually_exclusive_group(required=True)
    target.add_argument("--date", help="the edition date, YYYY-MM-DD")
    target.add_argument("--issue", help="the weekly issue slug, issue-N")
    sub.add_argument("--content-root", default=DEFAULT_CONTENT_ROOT,
                     help=f"the published content tree (default {DEFAULT_CONTENT_ROOT})")
    sub.add_argument("--cache-root", default=DEFAULT_CACHE_ROOT,
                     help=f"where fetched material is kept, git-ignored (default {DEFAULT_CACHE_ROOT})")


def parser():
    top = argparse.ArgumentParser(prog="gists", description=__doc__)
    subs = top.add_subparsers(dest="command", required=True)
    draft = subs.add_parser("draft", help="fetch material for new items; write draft.json")
    _common(draft)
    draft.add_argument("--data-root", default=DEFAULT_DATA_ROOT,
                       help=f"the raw snapshots (default {DEFAULT_DATA_ROOT})")
    draft.add_argument("--item", default=None, metavar="ID",
                       help="only this item of the edition, writing its gist again if it has one")
    build = subs.add_parser("build", help="check gists.json; write content/gists/, the index and item gists")
    _common(build)
    build.add_argument("--gists", default=None,
                       help="what Claude wrote (default <cache-root>/DATE-or-issue/gists.json)")
    add = subs.add_parser("add", help="put one item and its gist into a published edition")
    add.add_argument("--item", required=True, help="the item, as JSON; `id` may be left out")
    add.add_argument("--gist", default=None,
                     help="the gist, as JSON; needed unless the item's source already has one")
    add.add_argument("--date", default=None, help="the edition (default: the latest published one)")
    add.add_argument("--rank", type=_rank, default=None,
                     help="top (of its category) or a position; default top, or its place if already there")
    add.add_argument("--figure", default=None, help="a picture for the gist's page: jpg, png or webp, up to 200 KB")
    add.add_argument("--alt", default=None, help="what the picture shows, in words")
    add.add_argument("--public-root", default=DEFAULT_PUBLIC_ROOT,
                     help=f"where the site serves files from (default {DEFAULT_PUBLIC_ROOT})")
    add.add_argument("--dry-run", action="store_true", help="check it and print the diff; write nothing")
    add.add_argument("--content-root", default=DEFAULT_CONTENT_ROOT,
                     help=f"the published content tree (default {DEFAULT_CONTENT_ROOT})")
    return top


def _rank(value):
    return value if value == "top" else int(value)


def _load(path):
    try:
        return json.loads(pathlib.Path(path).read_text())
    except (OSError, ValueError) as exc:
        raise add_mod.AddError(f"cannot read {path}: {exc}")


def main(argv=None):
    args = parser().parse_args(argv)
    try:
        if args.command == "draft":
            draft_mod.draft(args.date, issue=args.issue, content_root=args.content_root,
                            data_root=args.data_root, cache_root=args.cache_root, item_id=args.item)
        elif args.command == "build":
            build_mod.build(args.date, issue=args.issue, gists_path=args.gists,
                            content_root=args.content_root, cache_root=args.cache_root)
        elif args.command == "add":
            print("\n".join(add_mod.add(
                _load(args.item), _load(args.gist) if args.gist else None, date=args.date,
                rank=args.rank, figure=args.figure, alt=args.alt, dry_run=args.dry_run,
                content_root=args.content_root, public_root=args.public_root)))
    except (draft_mod.DraftError, build_mod.BuildError, add_mod.AddError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
    return 0
