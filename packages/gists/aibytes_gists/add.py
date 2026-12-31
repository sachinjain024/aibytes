"""`gists add`: put one item and its gist into a published edition (AIB-168j).

The unit of change is one item. Its edition entry, its gist, the gist index,
the edition's counts, the index total and content/manual.json change together,
with the gist's picture when it has one; no other item changes, except that the
ranks below a new one move down by one.

Everything is worked out in memory and checked on a copy of the tree. The real
tree is written only when that copy passes, and put back if a write fails, so
an add that does not succeed changes nothing.
"""

import difflib
import json
import pathlib
import shlex
import shutil
import tempfile

from . import DEFAULT_CONTENT_ROOT, DEFAULT_PUBLIC_ROOT, resolve
from . import build as build_mod
import gist_contract
import validate as contract

from aibytes_curate import adapters, edition as edition_mod  # noqa: E402

# What the command decides, whatever gist.json says.
OWNED = ("schema_version", "slug", "appearances", "created_at", "updated_at")
# What a gist takes from its item when gist.json leaves it out.
FROM_ITEM = ("title", "url", "source_url", "source", "category", "tags", "image")
# The order a gist file is written in; a key not listed goes last.
KEY_ORDER = ("schema_version", "slug", "kind", "title", "url", "source_url", "source", "category",
             "tags", "image", "depth", "lede", "sections", "figure", "links", "appearances",
             "created_at", "updated_at", "stats", "stats_as_of", "front_page")
# A gist's picture (AIB-167e): served from apps/web/public, as content/ is JSON only.
FIGURE_DIR = "gist-images"
FIGURE_URL = "https://aibytes.io/" + FIGURE_DIR + "/"
FIGURE_MAX = 200 * 1024
FIGURE_TYPES = {".jpg": (".jpg", b"\xff\xd8\xff"), ".jpeg": (".jpg", b"\xff\xd8\xff"),
                ".png": (".png", b"\x89PNG"), ".webp": (".webp", b"RIFF")}


class AddError(Exception):
    """The add was refused. Nothing was written, unless the message says so."""


def add(item, gist=None, *, date=None, rank=None, figure=None, alt=None, dry_run=False,
        content_root=DEFAULT_CONTENT_ROOT, public_root=DEFAULT_PUBLIC_ROOT, now=None):
    """Insert or replace one item and its gist. Returns the lines to print.

    `date` defaults to the newest published edition. `rank` is "top" (of its
    category) or a position; by default a new item goes to the top and a
    replaced one keeps its place. `gist` may be left out when the item's source
    already has one. `figure` is an image file, shown on the gist's page, and
    `alt` describes it.
    """
    root, public = resolve(content_root), resolve(public_root)
    picture = _picture(figure, alt)
    now = now or build_mod._now()
    tree = _Tree(root)
    index = tree.read("index.json")
    date = _edition_date(index, date)
    edition = tree.read(f"editions/{date}.json")

    item, old = _item(item, edition["items"], date)
    slug, pictures = _gist(tree, item, gist, date, now, picture, public)
    item["gist"] = slug
    _place(edition["items"], item, old, rank)

    edition["counts"] = edition_mod.tally(edition["items"])
    for entry in index["editions"]:
        if entry["date"] == date:
            entry["total"] = sum(edition["counts"].values())
    _log(tree, item, date, now)

    tree.write(f"editions/{date}.json", edition)
    tree.write("index.json", index)

    # The picture first, so no edition ever names an image that is not there.
    changes = pictures + tree.changes()
    if not changes:
        return [f"{item['id']} is already in {date} exactly like this; nothing to do"]
    _check(root, public, slug, changes)
    verb = "replaced in" if old else "added to"
    summary = f"{item['id']} {verb} {date}; gist https://aibytes.io/gists/{slug}/"
    if dry_run:
        return _diff(changes) + ["", f"dry run, nothing written: {summary}"]
    _commit(changes)
    return [summary]


# --------------------------------------------------------------------------
# Working it out
# --------------------------------------------------------------------------

def _edition_date(index, date):
    dates = [entry["date"] for entry in index.get("editions", [])]
    if not dates:
        raise AddError("index.json lists no edition to add to")
    if date is None:
        return max(dates)
    if date not in dates:
        raise AddError(f"there is no published edition for {date}; the latest is {max(dates)}")
    return date


def _source_key(document, what):
    try:
        return gist_contract.source_key(document.get("source_url"))
    except ValueError as exc:
        raise AddError(f"{what}: source_url is {exc}")


def _item(given, items, date):
    """(the item to publish, the published item it replaces or None)."""
    if not isinstance(given, dict):
        raise AddError("item.json must be one JSON object")
    item = {key: value for key, value in given.items() if key not in ("gist", "rank", "hidden")}
    key = _source_key(item, "item.json")
    same_source = next((i for i in items if gist_contract.source_key(i["source_url"]) == key), None)

    if not item.get("id"):
        item["id"] = same_source["id"] if same_source else _new_id(item, items, date)
    old = next((i for i in items if i["id"] == item["id"]), None)
    if same_source is not None and same_source is not old:
        raise AddError(f"{date} already carries this source as {same_source['id']}; "
                       "leave `id` out, or use that one, to replace it")

    item.setdefault("tags", [])
    item.setdefault("image", {"type": "none"})
    # Last, in the order curate and gists build write them.
    item["hidden"] = old["hidden"] if old else False
    return item, old


def _new_id(item, items, date):
    source = item.get("source")
    if source not in contract.SOURCES:
        raise AddError(f"item.json: source {source!r} not one of {contract.SOURCES}")
    # A repo or a launch is known by the last part of its page, as in curate.
    name = item.get("title")
    if source in ("github", "producthunt"):
        name = item["source_url"].split("?")[0].rstrip("/").rsplit("/", 1)[-1]
    item_id = adapters._identify(source, item, date, name, {i["id"] for i in items})
    if item_id is None:
        raise AddError("item.json: no id could be made from the title; give it an `id`")
    return item_id


def _place(items, item, old, rank):
    """Put `item` in the edition, moving only the ranks it has to."""
    ranked = [i for i in items if i is not old]
    has_ranks = all("rank" in i for i in items)
    if not has_ranks:
        if rank not in (None, "top"):
            raise AddError("this edition has no ranks, so --rank cannot be used")
    ranked.sort(key=lambda i: i.get("rank", 0))
    same_category = [n for n, i in enumerate(ranked) if i["category"] == item["category"]]

    if rank is None and old is not None:
        at = old.get("rank", 0) - 1
    elif rank in (None, "top"):
        at = same_category[0] if same_category else len(ranked)
    else:
        if isinstance(rank, bool) or not isinstance(rank, int) or not 1 <= rank <= len(ranked) + 1:
            raise AddError(f"--rank must be top, or 1 to {len(ranked) + 1}")
        at = rank - 1

    if has_ranks:
        ranked.insert(at, item)
        for n, i in enumerate(ranked, start=1):
            i["rank"] = n

    if old is not None:
        items[next(n for n, i in enumerate(items) if i is old)] = item
        return
    # The file is grouped by category, so the item opens its category's group.
    order = contract.CATEGORIES
    group = order.index(item["category"]) if item["category"] in order else len(order)
    first = next((n for n, i in enumerate(items)
                  if i["category"] in order and order.index(i["category"]) >= group), len(items))
    items.insert(first, item)


def _picture(figure, alt):
    """(extension, bytes, alt), or None when there is no figure."""
    if figure is None:
        if alt is not None:
            raise AddError("--alt describes a --figure, and there is none")
        return None
    path = pathlib.Path(figure).expanduser()
    if not (alt or "").strip():
        raise AddError("--figure needs --alt, the words for someone who cannot see it")
    kind = FIGURE_TYPES.get(path.suffix.lower())
    if kind is None:
        raise AddError(f"{path.name}: a figure must be a .jpg, .png or .webp file")
    try:
        data = path.read_bytes()
    except OSError as exc:
        raise AddError(f"cannot read the figure: {exc}")
    if not data.startswith(kind[1]):
        raise AddError(f"{path.name} is not really a {kind[0]} image")
    if len(data) > FIGURE_MAX:
        raise AddError(
            f"{path.name} is {len(data) // 1024} KB; a figure is at most {FIGURE_MAX // 1024} KB. "
            f"Shrink it first:\n  sips -Z 1200 -s format jpeg -s formatOptions 75 "
            f"{shlex.quote(str(path))} --out {shlex.quote(str(path.with_name(path.stem + '-small.jpg')))}")
    return kind[0], data, alt.strip()


def _gist(tree, item, given, date, now, picture, public):
    """Write or update the item's gist. Returns its slug, and the change that
    puts its picture in place as a list of none or one."""
    index = tree.read("gists/index.json")
    key = _source_key(item, "item.json")
    known = next((e for e in index["gists"] if e["source_key"] == key), None)
    path = known and known["path"]
    existing = tree.read(path) if known else None

    if given is None:
        if existing is None:
            raise AddError("this source has no gist yet, so --gist is needed")
        gist = json.loads(json.dumps(existing))
    else:
        if not isinstance(given, dict):
            raise AddError("gist.json must be one JSON object")
        gist = {k: v for k, v in given.items() if k not in OWNED}
        for field in FROM_ITEM:
            gist.setdefault(field, item.get(field))
        if _source_key(gist, "gist.json") != key:
            raise AddError("gist.json and item.json have different source_url pages")
        if existing and "figure" in existing:
            gist.setdefault("figure", existing["figure"])
        if gist.get("stats") and "stats_as_of" not in gist:
            same = existing is not None and existing.get("stats") == gist["stats"]
            gist["stats_as_of"] = existing["stats_as_of"] if same else now

    if known:
        slug = known["slug"]
    else:
        slug = gist_contract.unique_slug(
            gist_contract.slug_from_item_id(item["id"]), {e["slug"] for e in index["gists"]})
        path = f"gists/{slug}.json"
        index["gists"] = sorted(index["gists"] + [{
            "slug": slug, "source_key": key, "path": path, "created_at": now}],
            key=lambda e: e["slug"])
        index["generated_at"] = now
        tree.write("gists/index.json", index)

    pictures = []
    if picture:
        extension, data, alt = picture
        target = public / FIGURE_DIR / (slug + extension)
        gist["figure"] = {"url": FIGURE_URL + target.name, "alt": alt}
        # With no image of its own, the picture is also the card's thumbnail,
        # which is what gives the shared link a large preview (AIB-167e D1).
        for document in (item, gist):
            if (document.get("image") or {}).get("type", "none") == "none":
                document["image"] = {"type": "thumbnail", "url": gist["figure"]["url"]}
        old = target.read_bytes() if target.exists() else None
        if old != data:
            pictures.append((target, old, data))

    if item.get("front_page") is True:
        gist["front_page"] = True
    gist["schema_version"] = gist_contract.GIST_SCHEMA_VERSION
    gist["slug"] = slug
    gist["appearances"] = json.loads(json.dumps((existing or {}).get("appearances") or []))
    build_mod.add_appearance(gist, build_mod._appearance(item["id"], date))
    gist["created_at"] = (existing or {}).get("created_at") or now
    gist["updated_at"] = (existing or {}).get("updated_at") or now
    if existing is not None and gist != existing:
        gist["updated_at"] = now
    if gist != existing:
        tree.write(path, {k: gist[k] for k in sorted(
            gist, key=lambda k: KEY_ORDER.index(k) if k in KEY_ORDER else len(KEY_ORDER))})
    return slug, pictures


def _log(tree, item, date, now):
    """Record the item in manual.json, so a later run can put it back."""
    path = "manual.json"
    document = tree.read(path) if tree.has(path) else {
        "schema_version": contract.SCHEMA_VERSION, "manual": []}
    kept = {k: v for k, v in item.items() if k != "rank"}
    kept["hidden"] = False  # hidden.json is the hide log
    for entry in document["manual"]:
        if entry["id"] == item["id"]:
            entry["item"] = kept
            break
    else:
        document["manual"].insert(0, {
            "id": item["id"], "edition_date": date, "added_at": now, "item": kept})
    tree.write(path, document)


# --------------------------------------------------------------------------
# Reading and writing the tree
# --------------------------------------------------------------------------

class _Tree:
    """The content tree with pending changes, each file in the style it has.

    hide.py escapes non-ASCII and curate does not, so a file is written back
    the way it was found. Otherwise one new item would rewrite every line that
    has an accent in it.
    """

    def __init__(self, root):
        self.root = root
        self.before, self.escape, self.after = {}, {}, {}

    def has(self, name):
        return (self.root / name).exists()

    def read(self, name):
        path = self.root / name
        try:
            text = path.read_text()
            document = json.loads(text)
        except OSError:
            raise AddError(f"{path} is missing")
        except ValueError as exc:
            raise AddError(f"{path} is not valid JSON: {exc}")
        self.before[name] = text
        for escape in (False, True):
            if text == _dumps(document, escape):
                self.escape[name] = escape
                return document
        raise AddError(f"{path} is not laid out the way the pipeline writes it, so "
                       "adding an item would rewrite more than the item")

    def write(self, name, document):
        self.after[name] = _dumps(document, self.escape.get(name, False))

    def changes(self):
        """[(path, old bytes or None, new bytes)], only what differs."""
        out = []
        for name, text in self.after.items():
            before = self.before.get(name)
            if text != before:
                out.append((self.root / name, None if before is None else before.encode("utf-8"),
                            text.encode("utf-8")))
        return out


def _dumps(document, escape):
    return json.dumps(document, indent=2, ensure_ascii=escape) + "\n"


def _check(root, public, slug, changes):
    """validate.py over a copy of the tree with every change applied, and the
    gist's picture there to be served."""
    with tempfile.TemporaryDirectory() as tmp:
        staged, served = pathlib.Path(tmp) / "content", pathlib.Path(tmp) / "public"
        shutil.copytree(root, staged)
        build_mod.copy_weekly_sources(root, pathlib.Path(tmp))
        if (public / FIGURE_DIR).is_dir():
            shutil.copytree(public / FIGURE_DIR, served / FIGURE_DIR)
        for path, _, new in changes:
            target = (staged / path.relative_to(root) if root in path.parents
                      else served / path.relative_to(public))
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(new)
        try:
            contract.validate_content_root(staged)
        except contract.FeedValidationError as exc:
            raise AddError(f"the content tree would not validate; nothing written:\n{exc}")
        url = json.loads((staged / "gists" / f"{slug}.json").read_text()).get("figure", {}).get("url", "")
        if url.startswith(FIGURE_URL) and not (served / FIGURE_DIR / url[len(FIGURE_URL):]).is_file():
            raise AddError(f"the gist's figure {url} has no file in {public / FIGURE_DIR}; "
                           "pass it with --figure. Nothing written.")


def _write_bytes(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)


def _commit(changes):
    """Write every change, or put back the ones already made."""
    started = []
    try:
        for change in changes:
            started.append(change)
            _write_bytes(change[0], change[2])
    except BaseException as exc:
        stuck = _roll_back(started)
        if stuck:
            raise AddError(f"a write failed ({exc!r}) and these files could not be put back: "
                           + ", ".join(stuck)) from exc
        if not isinstance(exc, Exception):
            raise  # Ctrl-C, with the tree already restored
        raise AddError(f"a write failed, so everything was put back: {exc!r}") from exc


def _roll_back(started):
    stuck = []
    for path, old, _ in started:
        try:
            if old is not None:
                path.write_bytes(old)
            elif path.exists():
                path.unlink()
        except OSError:
            stuck.append(str(path))
    return stuck


def _diff(changes):
    lines = []
    for path, old, new in changes:
        if path.suffix != ".json":
            lines.append(f"{'new' if old is None else 'changed'} picture {path} ({len(new)} bytes)")
            continue
        lines += difflib.unified_diff(
            (old or b"").decode("utf-8").splitlines(), new.decode("utf-8").splitlines(),
            str(path) if old is not None else "/dev/null", str(path), lineterm="")
    return lines
