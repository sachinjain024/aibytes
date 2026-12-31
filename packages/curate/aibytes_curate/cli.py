"""The three commands, and the pipeline they share.

    curate_edition.py draft --date 2026-08-31
    curate_edition.py build --date 2026-08-31 --summaries summaries.json
    curate_edition.py rank  --date 2026-08-31

`rank` is not part of the daily run: it adds `rank` to an edition published
before `build` wrote one, and changes nothing else.

On a date that already has an edition, both work from it (merge.py, AIB-168j):
published items are kept as they are, and only stories that are not there yet
are written up and added.

Both start by re-deriving the day's drafts from the snapshots, so `build` never
trusts the curation request as state - a stale or hand-edited curation.json
cannot change what gets published, it can only be out of date, and then `build`
says so by rejecting an id it does not recognise.
"""

import argparse
import json
import pathlib
import sys

from . import adapters, edition as edition_mod, links, merge, rank, relevance, summaries as summaries_mod
# `contract` is packages/feed-schema/validate.py, which edition.py puts on the
# path; going through it keeps one copy of that import in the package.
from .edition import contract, CurateError, REPO_ROOT


def prepare(args):
    """Snapshots -> (kept drafts, rejections, missing sources).

    Writes nothing under content/. It may write the day's link cache beside the
    snapshots, which is a fetched fact about the day rather than an output.
    """
    snapshots, missing = edition_mod.load_snapshots(args.data_root, args.date, args.cadence)
    if not snapshots:
        raise CurateError(
            f"no snapshots for {args.date} under {args.data_root} "
            f"({args.cadence}); run the fetchers first")

    drafts, unusable = adapters.adapt_all(snapshots, args.date)
    # Links are resolved before dedup, because a Show HN and the Product Hunt
    # launch of the same product only collide once the launch points at the
    # product's own URL rather than at its launch page. That would make
    # membership depend on a network call, which is exactly what the cache is
    # for: draft resolves once and writes the map, build reuses it, and the two
    # cannot disagree about which items are in the edition.
    resolved = _resolve_links(args, drafts)
    kept, rejected = relevance.apply(drafts)
    return kept, unusable + rejected, missing, resolved


def _resolve_links(args, drafts):
    """Upgrade Product Hunt launches to their own site, through the day's cache.

    `draft` fills the cache; `build` reuses it, so the published URL is the one
    the writer saw in curation.json, dedup reaches the same answer both times,
    and a build after a draft needs no network at all. A hint the cache does
    not know is still looked up, so `build` on its own still works.
    """
    path = edition_mod.day_path(args.data_root, args.date,
                                edition_mod.LINKS_FILENAME, args.cadence)
    cache = edition_mod.read_links(path)
    before = dict(cache)
    # Redoing one item reads the saved links and never adds to them: it may be
    # refused, and a refusal promises that nothing was written.
    if not (args.no_resolve_links or getattr(args, "item", None)):
        links.lookup(drafts, cache)
    upgraded = links.apply_cache(drafts, cache)
    if cache != before:
        edition_mod.write_json(path, edition_mod.links_document(
            edition_mod.now_stamp(), cache))
    return upgraded


def cmd_draft(args):
    kept, rejected, missing, resolved = prepare(args)
    if args.item:
        return _draft_item(args, kept)
    planned = merge.plan(kept, args.content_root, args.date)
    stamp = edition_mod.now_stamp()
    tags_doc = edition_mod.read_json(
        pathlib.Path(args.content_root) / "tags.json", "tags.json")

    request = summaries_mod.curation_request(planned.new, tags_doc, args.date, stamp)
    # The runner reads these two: they decide whether Claude and build run.
    request["published"] = planned.carried
    request["repairs"] = [item["id"] for item in planned.repairs]
    request_path = edition_mod.write_json(
        edition_mod.day_path(args.data_root, args.date,
                             edition_mod.CURATION_FILENAME, args.cadence),
        request)
    rejected_path = edition_mod.write_json(
        edition_mod.day_path(args.data_root, args.date,
                             edition_mod.REJECTED_FILENAME, args.cadence),
        edition_mod.rejected_document(args.date, stamp, rejected, len(kept)))

    _report_sources(missing)
    if resolved:
        print(f"resolved {resolved} launch link(s) to the product's own site")
    print(f"wrote {_shown(request_path)} ({len(planned.new)} item(s) needing a summary and tags)")
    if planned.published:
        print(f"{planned.carried} item(s) already published for {args.date}; they stay as they are")
    for item in planned.repairs:
        print(f"hand-added item to put back: {item['id']}")
    print(f"wrote {_shown(rejected_path)} ({len(rejected)} rejected)")
    _report_counts(edition_mod.tally([d.item for d in planned.new]))
    _report_rejections(rejected)
    if planned.new:
        print("\nnext: write the summaries file, then run "
              f"`build --date {args.date} --summaries <file>`")
    elif planned.repairs:
        print(f"\nnext: no summaries needed; run `build --date {args.date}`")
    else:
        print("\nnothing new to add")
    return 0


def _draft_item(args, kept):
    """The curation request for one published item (AIB-168j)."""
    published, _, draft = merge.find(kept, args.content_root, args.date, args.item)
    tags_doc = edition_mod.read_json(
        pathlib.Path(args.content_root) / "tags.json", "tags.json")
    request = summaries_mod.curation_request(
        [draft], tags_doc, args.date, edition_mod.now_stamp())
    request["published"] = len(published["items"])
    request["repairs"] = []
    path = edition_mod.day_path(
        args.data_root, args.date, edition_mod.CURATION_FILENAME, args.cadence)
    edition_mod.write_json(path, request)
    print(f"wrote {_shown(path)} (1 item to redo: {args.item})")
    return 0


def _build_item(args, kept):
    """One item's new summary and tags, and nothing else in the edition."""
    if not args.summaries:
        raise CurateError("--item needs --summaries")
    published, item, draft = merge.find(kept, args.content_root, args.date, args.item)
    content_root = pathlib.Path(args.content_root)
    tags_doc = edition_mod.read_json(content_root / "tags.json", "tags.json")
    written = summaries_mod.load(args.summaries)
    tag_names = contract.tag_names(tags_doc)
    problems, warnings = summaries_mod.check(written, [draft], tag_names)
    for warning in warnings:
        print(f"warning: {warning}")
    if problems:
        print(f"{args.summaries} does not match the 1 item(s) in this edition, "
              "so nothing was written:\n" + "\n".join(problems), file=sys.stderr)
        return 1
    item["summary"] = written[args.item]["summary"].strip()
    item["tags"] = list(written[args.item]["tags"])
    index = edition_mod.read_json(content_root / "index.json", "index.json")
    edition_mod.check(published, index, tag_names)
    path = edition_mod.edition_path(content_root, args.date)
    edition_mod.write_json(path, published)
    contract.validate_content_root(content_root)
    print(f"wrote {_shown(path)}; only {args.item} changed")
    return 0


def cmd_build(args):
    # The resolved-link count is draft's news, not build's: by here the cache
    # normally answers every hint and nothing was looked up.
    kept, rejected, missing, _ = prepare(args)
    if args.item:
        return _build_item(args, kept)
    stamp = edition_mod.now_stamp()
    content_root = pathlib.Path(args.content_root)
    planned = merge.plan(kept, content_root, args.date)

    tags_doc = edition_mod.read_json(content_root / "tags.json", "tags.json")
    tag_names = contract.tag_names(tags_doc)

    if planned.new and not args.summaries:
        raise CurateError(f"{len(planned.new)} new item(s) need a summary; pass --summaries")
    written = summaries_mod.load(args.summaries) if args.summaries else {}
    if planned.published:
        already = {item["id"] for item in planned.published["items"]} & set(written)
        already -= {draft.id for draft in planned.new}
        if already:
            print(f"{len(already)} summary(ies) ignored: those items are already published")
            written = {i: entry for i, entry in written.items() if i not in already}
    problems, warnings = summaries_mod.check(written, planned.new, tag_names)
    if problems:
        raise CurateError(
            f"{args.summaries} does not match the {len(planned.new)} item(s) in this "
            f"edition, so nothing was written:\n" + "\n".join(problems))
    for warning in warnings:
        print(f"warning: {warning}", file=sys.stderr)

    # Ranked before any hide is applied, so a hide never renumbers.
    items = merge.assemble(planned, summaries_mod.merge(planned.new, written))
    hidden_doc = edition_mod.read_json(content_root / "hidden.json", "hidden.json")
    items, orphans = edition_mod.apply_hidden(items, hidden_doc, args.date)
    if orphans:
        raise CurateError(
            "hidden.json logs item(s) that are neither published nor in this "
            "run, so nothing was written. Un-hide them first, or restore the "
            "snapshot they came from:\n" + "\n".join(f"  {i}" for i in orphans))

    old_index = edition_mod.read_json(content_root / "index.json", "index.json")
    if planned.published and items == planned.published["items"]:
        # Same items, so the same edition: its "updated" time does not move.
        document = planned.published
        index = edition_mod.update_index(old_index, document)
        if index["editions"] == old_index.get("editions"):
            _report_sources(missing)
            print(f"nothing new for {args.date}; the edition is unchanged")
            _report_counts(document["counts"])
            return 0
    else:
        document = edition_mod.build(items, args.date, stamp)
        index = edition_mod.update_index(old_index, document)
    edition_mod.check(document, index, tag_names)

    edition_path = edition_mod.write_json(
        edition_mod.edition_path(content_root, args.date), document)
    edition_mod.write_json(content_root / "index.json", index)
    edition_mod.write_json(
        edition_mod.day_path(args.data_root, args.date,
                             edition_mod.REJECTED_FILENAME, args.cadence),
        edition_mod.rejected_document(args.date, stamp, rejected, len(kept)))

    # Backstop, as in hide.py: the two documents were checked above, so this
    # only fires on a problem the tree already had - and it is now published.
    try:
        contract.validate_content_root(content_root)
    except contract.FeedValidationError as exc:
        raise CurateError(
            f"{args.date} was written, but {content_root} has problems this "
            f"run did not cause:\n{exc}") from exc

    _report_sources(missing)
    total = sum(document["counts"].values())
    print(f"wrote {_shown(edition_path)} ({total} visible item(s))")
    if planned.published:
        print(f"added {len(planned.new)}, put back {len(planned.repairs)}, "
              f"kept {planned.carried} as published")
    print(f"wrote {_shown(content_root / 'index.json')}")
    _report_counts(document["counts"])
    hidden_now = sum(1 for i in items if i.get("hidden"))
    if hidden_now:
        print(f"{hidden_now} item(s) carried forward as hidden")
    return 0


def cmd_rank(args):
    """Add `rank` to a published edition, without rebuilding it.

    A re-run of `build` would do it too, but would also reset `generated_at`
    (the app's "updated 4h ago"), rewrite the index, and re-merge the
    summaries. This writes one line per item and nothing else.
    """
    # Offline whatever the flags say: the ranks must be over exactly the items
    # that were published, and a fresh lookup could change which survive dedup.
    # With no lookup the link cache cannot change, so prepare() writes nothing.
    args.no_resolve_links = True
    kept, _, _, _ = prepare(args)
    content_root = pathlib.Path(args.content_root)
    path = edition_mod.edition_path(content_root, args.date)
    original = path.read_text() if path.exists() else None
    document = edition_mod.read_json(path, f"editions/{args.date}.json")

    published = {item["id"] for item in document["items"]}
    derived = {draft.id for draft in kept}
    if published != derived:
        raise CurateError(
            f"the {args.date} snapshots no longer produce the published items, "
            "so nothing was written:\n" + _id_diff(published, derived))

    ranks = rank.assign(kept)
    current = {item["id"]: item.get("rank") for item in document["items"]}
    if current == ranks:
        print(f"{_shown(path)} already carries these ranks; unchanged")
        return 0
    if any(value is not None for value in current.values()) and not args.force:
        raise CurateError(
            f"{_shown(path)} already has different ranks, so nothing was "
            "written. Pass --force to replace them.")

    # Same bytes as before for everything but rank: hide.py writes escaped
    # ASCII and build does not, so keep whichever this file already uses.
    serialise = _serialiser_for(original, document)
    for item in document["items"]:
        item.pop("rank", None)
        item["rank"] = ranks[item["id"]]

    tag_names = contract.tag_names(
        edition_mod.read_json(content_root / "tags.json", "tags.json"))
    index = edition_mod.read_json(content_root / "index.json", "index.json")
    edition_mod.check(document, index, tag_names)
    path.write_text(serialise(document))

    try:
        contract.validate_content_root(content_root)
    except contract.FeedValidationError as exc:
        raise CurateError(
            f"{args.date} was ranked, but {content_root} has problems this "
            f"run did not cause:\n{exc}") from exc
    print(f"ranked {_shown(path)} ({len(ranks)} item(s), hidden ones included)")
    return 0


def _serialiser_for(original, document):
    """The json.dumps that reproduces this file exactly, or refuse."""
    stripped = {**document, "items": [
        {k: v for k, v in item.items() if k != "rank"} for item in document["items"]]}
    for ensure_ascii in (False, True):
        def serialise(doc, ensure_ascii=ensure_ascii):
            return json.dumps(doc, indent=2, ensure_ascii=ensure_ascii) + "\n"
        if original in (serialise(document), serialise(stripped)):
            return serialise
    raise CurateError(
        "the edition is not laid out the way curate writes it, so adding rank "
        "would rewrite more than rank. Nothing was written.")


def _id_diff(published, derived):
    lines = [f"  published only: {i}" for i in sorted(published - derived)]
    lines += [f"  snapshots only: {i}" for i in sorted(derived - published)]
    return "\n".join(lines)


# --------------------------------------------------------------------------
# Reporting
# --------------------------------------------------------------------------

def _shown(path):
    try:
        return pathlib.Path(path).relative_to(REPO_ROOT)
    except ValueError:  # a root outside the repo, which is how the tests run
        return path


def _report_sources(missing):
    if missing:
        print(f"warning: no snapshot for {', '.join(missing)}; "
              f"the edition is built from the rest", file=sys.stderr)


def _report_counts(counts):
    print("  " + "  ".join(f"{name} {counts[name]}" for name in counts))


def _report_rejections(rejected):
    by_reason = {}
    for entry in rejected:
        by_reason.setdefault(entry["reason"], []).append(entry)
    for reason in relevance.REASONS:
        for entry in by_reason.get(reason, []):
            print(f"  rejected [{reason}] {entry['source']}: {entry['title']}")


# --------------------------------------------------------------------------
# CLI
# --------------------------------------------------------------------------

def build_parser():
    parser = argparse.ArgumentParser(
        prog="curate_edition.py", description=__doc__.splitlines()[0],
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    subparsers = parser.add_subparsers(dest="command", required=True)

    for name, help_text, handler in (
        ("draft", "snapshots -> the curation request Claude writes against", cmd_draft),
        ("build", "snapshots + written summaries -> the published edition", cmd_build),
        ("rank", "add rank to a published edition, changing nothing else (offline)", cmd_rank),
    ):
        sub = subparsers.add_parser(name, help=help_text, description=help_text)
        sub.add_argument("--date", required=True, help="the edition date, YYYY-MM-DD")
        sub.add_argument(
            "--data-root", default=edition_mod.DEFAULT_DATA_ROOT,
            help=f"where the raw snapshots are (default {edition_mod.DEFAULT_DATA_ROOT})",
        )
        # --output-root is the name every other skill script uses for where it
        # writes; --content-root is what validate.py and hide.py call the same
        # tree. Both work, because this script is the one that meets both.
        sub.add_argument(
            "--content-root", "--output-root", dest="content_root",
            default=edition_mod.DEFAULT_CONTENT_ROOT,
            help=f"the published content tree (default {edition_mod.DEFAULT_CONTENT_ROOT})",
        )
        sub.add_argument(
            "--cadence", default=edition_mod.DEFAULT_CADENCE,
            choices=("daily", "weekly", "monthly"),
            help=f"which snapshot folder to read (default {edition_mod.DEFAULT_CADENCE})",
        )
        sub.add_argument(
            "--no-resolve-links", action="store_true",
            help="skip the Product Hunt website lookup, the only network call"
                 + (" (rank never makes it)" if name == "rank" else ""),
        )
        sub.set_defaults(handler=handler)

    for name in ("draft", "build"):
        subparsers.choices[name].add_argument(
            "--item", default=None, metavar="ID",
            help="redo the summary and tags of this one published item")
    build_sub = subparsers.choices["build"]
    build_sub.add_argument(
        "--summaries", default=None,
        help="the summaries file: {id: {summary, tags}} written by Claude "
             "(needed when there are new items)",
    )
    subparsers.choices["rank"].add_argument(
        "--force", action="store_true",
        help="replace ranks the edition already has, if they differ",
    )
    return parser


def main(argv=None):
    args = build_parser().parse_args(argv)
    try:
        return args.handler(args)
    except CurateError as exc:
        print(exc, file=sys.stderr)
        return 1
    except summaries_mod.SummaryError as exc:
        print(exc, file=sys.stderr)
        return 1
