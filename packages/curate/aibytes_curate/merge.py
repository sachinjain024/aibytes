"""Merging a day's snapshots into the edition already published (AIB-168j).

A run never rewrites or drops a published item. It starts from the edition
file, puts back any hand-added item that has gone missing, and adds the stories
that are not there yet at the end. With no edition for the date there is
nothing to start from, and this comes out the same as a first build.

A story is the same one when its source page or its link is the same. Ids are
not enough: they are made from titles, and HN and TechCrunch edit those.
"""

import json
import pathlib

from . import REPO_ROOT  # noqa: F401  (imported for its sys.path setup)
from . import rank as rank_mod, relevance
from .edition import CurateError, edition_path, read_json

import gist_contract
import validate as contract


class Plan:
    """What a run would do to one date's edition."""

    def __init__(self, published, repairs, new):
        self.published = published  # the edition document, or None
        self.repairs = repairs      # hand-added items to put back, newest first
        self.new = new              # drafts for stories not in the edition yet

    @property
    def carried(self):
        return len(self.published["items"]) if self.published else 0


def load_published(content_root, date):
    path = edition_path(content_root, date)
    return read_json(path, f"editions/{date}.json") if path.exists() else None


def load_manual(content_root, date):
    """The hand-added items for this date, newest first."""
    path = pathlib.Path(content_root) / "manual.json"
    if not path.exists():
        return []
    document = read_json(path, "manual.json")
    try:
        contract.validate_manual(document)
    except contract.FeedValidationError as exc:
        raise CurateError(f"manual.json is not valid, so nothing was written:\n{exc}") from exc
    return [entry["item"] for entry in document["manual"] if entry["edition_date"] == date]


def keys(item):
    """What makes two items the same story."""
    return {("page", gist_contract.source_key(item["source_url"])),
            ("link", relevance.dedup_key(item["url"]))}


def plan(drafts, content_root, date):
    published = load_published(content_root, date)
    items = published["items"] if published else []
    ids = {item["id"] for item in items}
    known = {key: item["id"] for item in items for key in keys(item)}

    repairs = []
    for item in load_manual(content_root, date):
        if item["id"] in ids:
            continue
        clash = next((known[key] for key in keys(item) if key in known), None)
        if clash:
            raise CurateError(
                f"manual.json lists {item['id']}, but editions/{date}.json carries that story as "
                f"{clash}. Nothing was written; correct one of them.")
        repairs.append(item)
    # Hand-added items count as known before the snapshots are looked at, so one
    # that is also in a snapshot comes back as the publisher wrote it.
    for item in repairs:
        ids.add(item["id"])
        known.update({key: item["id"] for key in keys(item)})

    new = []
    for draft in drafts:
        if any(key in known for key in keys(draft.item)):
            continue
        if draft.id in ids:
            draft.item["id"] = _free_id(draft.id, date, ids)
        ids.add(draft.id)
        new.append(draft)
    return Plan(published, repairs, new)


def find(drafts, content_root, date, item_id):
    """(the edition, its item `item_id`, the snapshot draft of the same story)
    for a run that redoes one item. Raises when it can't be redone."""
    published = load_published(content_root, date)
    if published is None:
        raise CurateError(f"there is no edition for {date} yet, so there is no item to redo")
    item = next((i for i in published["items"] if i["id"] == item_id), None)
    if item is None:
        raise CurateError(f"{item_id} is not in editions/{date}.json. Nothing was written.")
    if item.get("hidden"):
        raise CurateError(f"{item_id} is hidden, so there is nothing to redo. Nothing was written.")
    by_hand = f"Nothing was written. Correct it with `gists.py add --date {date}` and the same id"
    if any(i["id"] == item_id for i in load_manual(content_root, date)):
        raise CurateError(f"{item_id} was added by hand, so it is not in the snapshots. {by_hand}.")
    # By page and link, since a story that was retitled has another id now.
    draft = next((d for d in drafts if keys(d.item) & keys(item)), None)
    if draft is None:
        raise CurateError(f"{item_id} is no longer in the saved snapshots for {date}. {by_hand}; "
                          "that records it as hand-added, so later edits go the same way.")
    # Claude sees the item as published, with the snapshot's words to write from.
    draft.item = {k: v for k, v in item.items() if k not in ("summary", "tags", "rank", "gist")}
    return published, item, draft


def _free_id(item_id, date, taken):
    """A different story with a title that made the same id: -2, -3, ..."""
    stem = item_id[:-len(date) - 1]
    n = 2
    while f"{stem}-{n}-{date}" in taken:
        n += 1
    return f"{stem}-{n}-{date}"


def assemble(planned, written_items):
    """The edition's items. `written_items` are the new ones with their copy."""
    items = json.loads(json.dumps(planned.published["items"])) if planned.published else []
    if not planned.published:
        _append(items, planned.new, written_items)
    for item in reversed(planned.repairs):
        place(items, dict(item))
    if planned.published:
        _append(items, planned.new, written_items)
    return items


def _append(items, drafts, written_items):
    """Add new items after everything there: next in rank, last in category."""
    ranked = all("rank" in item for item in items)
    ranks, offset = rank_mod.assign(drafts), len(items)
    for item in written_items:
        if ranked:
            # Last key, after `hidden`, so existing diffs stay small.
            item["rank"] = offset + ranks[item["id"]]
        order = contract.CATEGORIES.index(item["category"])
        at = next((n for n, other in enumerate(items)
                   if contract.CATEGORIES.index(other["category"]) > order), len(items))
        items.insert(at, item)


def place(items, item, old=None, rank=None):
    """Put `item` into `items`, moving only the ranks it has to.

    A new item goes to the top of its category, or to position `rank`. With
    `old`, the item it replaces, it keeps that one's place unless told
    otherwise.
    """
    others = sorted((i for i in items if i is not old), key=lambda i: i.get("rank", 0))
    has_ranks = all("rank" in i for i in items)
    if not has_ranks and rank not in (None, "top"):
        raise CurateError("this edition has no ranks, so a rank cannot be given")

    if rank is None and old is not None:
        at = old.get("rank", 1) - 1
    elif rank in (None, "top"):
        at = next((n for n, i in enumerate(others) if i["category"] == item.get("category")), len(others))
    elif isinstance(rank, int) and 1 <= rank <= len(others) + 1:
        at = rank - 1
    else:
        raise CurateError(f"rank must be top, or 1 to {len(others) + 1}")

    if has_ranks:
        others.insert(at, item)
        for n, i in enumerate(others, start=1):
            i["rank"] = n

    if old is not None:
        items[next(n for n, i in enumerate(items) if i is old)] = item
        return
    # The file is grouped by category, so the item opens its category's group.
    order = contract.CATEGORIES
    group = order.index(item["category"]) if item.get("category") in order else len(order)
    items.insert(next((n for n, i in enumerate(items)
                       if order.index(i["category"]) >= group), len(items)), item)
