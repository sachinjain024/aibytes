"""`gists draft`: decide what each item of a built edition needs, fetch the
material for new items, and write the one file Claude reads (spec T13).

A repeat (its source key is already in content/gists/index.json, or for a
Product Hunt launch its launch id is already on a gist) is never
fetched and never shown to Claude; `build` only adds its appearance and
refreshes its stats. In a daily edition, an item that already names its gist
is left out altogether, so running a date again only does what is missing
(AIB-168j). A new item gets a slug, a kind, a depth decided here from
what could actually be read, and its material.
"""

import datetime as dt
import json
import time
import urllib.parse

from . import DEFAULT_CACHE_ROOT, DEFAULT_CONTENT_ROOT, DEFAULT_DATA_ROOT, resolve
from aibytes_fetchers import article, github_repo, hn_thread, ph_launch
import gist_contract
import validate as contract

KIND_BY_SOURCE = {"techcrunch": "news", "hackernews": "hn", "github": "repo", "producthunt": "launch"}
# Spec: fetching stops at 4 minutes; what is left becomes `brief`.
FETCH_BUDGET = 4 * 60
README_MIN_WORDS = 100
SELF_POST_MIN_WORDS = 150


class DraftError(Exception):
    pass


def load_index(content_root):
    """{source_key: entry} from content/gists/index.json, empty when absent."""
    path = resolve(content_root) / "gists" / "index.json"
    if not path.exists():
        return {}
    document = json.loads(path.read_text())
    return {entry["source_key"]: entry for entry in document.get("gists") or []}


def launch_gists(content_root):
    """What a Product Hunt item is matched against: ({launch_id: slug},
    {page's source key: [gist, ...]}, newest first)."""
    by_id, by_page = {}, {}
    for path in gist_contract.gist_files(resolve(content_root)):
        gist = json.loads(path.read_text())
        if gist.get("kind") != "launch":
            continue
        if gist.get("launch_id"):
            by_id[gist["launch_id"]] = gist["slug"]
        by_page.setdefault(gist_contract.source_key(gist["source_url"]), []).append(gist)
    for gists in by_page.values():
        gists.sort(key=lambda gist: gist["created_at"], reverse=True)
    return by_id, by_page


def load_edition(content_root, date):
    path = resolve(content_root) / "editions" / f"{date}.json"
    if not path.exists():
        raise DraftError(f"no edition for {date} at {path}")
    return json.loads(path.read_text())


def ph_posts(data_root, date):
    """The day's PH snapshot posts: {product page without its query: [post, ...]}.
    A product that launches again keeps its page, so one page can hold several."""
    day = dt.date.fromisoformat(date)
    path = (resolve(data_root) / f"{day.year:04d}" / f"{day.month:02d}" / "days" / date
            / "producthunt" / "ph_data.json")
    return _ph_posts_at(path)


def ph_posts_under(data_root):
    """Every PH snapshot under data_root, for the weekly pull (any week folder)."""
    root = resolve(data_root)
    found = {}
    if not root.exists():
        return found
    for path in sorted(root.rglob("ph_data.json")):
        for page, posts in _ph_posts_at(path).items():
            # A launch seen again replaces its older copy.
            ids = {post.get("id") for post in posts}
            found[page] = [p for p in found.get(page, []) if p.get("id") not in ids] + posts
    return found


def _ph_posts_at(path):
    if not path.exists():
        return {}
    posts = json.loads(path.read_text()).get("posts") or []
    found = {}
    for post in posts:
        if post.get("url"):
            found.setdefault(_page(post["url"]), []).append(post)
    return found


def launch_post(item, ph_by_page):
    """The snapshot post behind a Product Hunt item, or None when it can't be
    told apart from the product's other launches. The name decides, then the
    slug in the item id; a name used twice means the newer launch. A page's
    only post has to match too: it can be an older launch of the product."""
    posts = ph_by_page.get(_page(item.get("source_url"))) or []
    title = _plain(item.get("title"))
    slug = gist_contract.slug_from_item_id(item["id"])
    named = ([p for p in posts if _plain(p.get("name")) == title]
             or [p for p in posts if f"ph-{p.get('slug')}" == slug])
    return max(named, key=lambda p: p.get("createdAt") or "") if named else None


def _plain(text):
    return " ".join((text or "").split()).casefold()


def _page(url):
    parts = urllib.parse.urlsplit(url or "")
    return urllib.parse.urlunsplit((parts.scheme, parts.netloc, parts.path.rstrip("/"), "", ""))


def hn_id(item):
    query = urllib.parse.parse_qs(urllib.parse.urlsplit(item.get("source_url") or "").query)
    value = (query.get("id") or [""])[0]
    return int(value) if value.isdigit() else None


def link_thread(item):
    """Point a hackernews row that has no thread at the story submitted with
    its URL: source_url becomes the thread, signals its points and comments.
    True when one was found. The row is changed in place."""
    story = hn_thread.find_story(item.get("url") or "")
    if story is None:
        return False
    item["source_url"] = hn_thread.ITEM_URL.format(id=story["id"])
    signals = {key: story[key] for key in ("points", "comments") if story.get(key) is not None}
    if signals:
        item["signals"] = signals
    return True


def repo_of(item):
    path = [p for p in urllib.parse.urlsplit(item.get("url") or "").path.split("/") if p]
    return (path[0], path[1]) if len(path) >= 2 else None


def _is_hn_page(url):
    host = (urllib.parse.urlsplit(url or "").hostname or "").lower()
    return host == "news.ycombinator.com"


def material_for(kind, item, post, ph_token):
    """(depth, material, facts, unreadable) for one new item. `post` is a
    launch's snapshot post, None for every other kind.

    `material` is what Claude may write from; `facts` is what only the script
    publishes (stats, link titles). Every fetch is one the spec names."""
    if kind == "news":
        page = article.article_text(item["url"])
        if page["readable"]:
            return "full", {"article": _article(page)}, {}, None
        return "brief", {}, {}, page["reason"]

    if kind == "hn":
        story_id = hn_id(item)
        if story_id is None:
            return "brief", {}, {}, "no_hn_id"
        thread = hn_thread.hn_thread(story_id)
        facts = {"discussion_title": thread.get("title") or item["title"]}
        material = {"comments": thread["comments"]}
        unreadable = None
        if not _is_hn_page(item["url"]):
            page = article.article_text(item["url"])
            if page["readable"]:
                material["article"] = _article(page)
                facts["destination_title"] = page["title"] or item["title"]
            else:
                unreadable = page["reason"]
        if thread.get("self_text"):
            material["self_text"] = thread["self_text"]
        enough = "article" in material or article.words(thread.get("self_text")) >= SELF_POST_MIN_WORDS
        if enough:
            return "full", material, facts, None
        return "brief", {}, facts, unreadable or "too_short"

    if kind == "repo":
        where = repo_of(item)
        if where is None:
            return "brief", {}, {}, "no_repo"
        repo = github_repo.repo_details(*where)
        if not repo["ok"]:
            return "brief", {}, {}, "rate_limited" if repo["rate_limited"] else "http_error"
        facts = {"stats": repo["stats"]}
        if repo["readme_words"] < README_MIN_WORDS:
            return "brief", {}, facts, "too_short"
        return "full", {"description": repo["description"], "topics": repo["topics"],
                        "homepage": repo["homepage"], "readme": repo["readme"],
                        "issues": repo["issues"]}, facts, None

    if kind == "launch":
        if post is None:
            return "brief", {}, {}, "no_snapshot_post"
        site = item["url"] if item["url"] != item["source_url"] else None
        found = ph_launch.launch_material(post, ph_token, site_url=site)
        if not ph_launch.is_full(found):
            return "brief", {}, {}, found["comments_error"] or "too_short"
        material = {key: found[key] for key in ("tagline", "description", "topics", "comments")}
        if found["site"]:
            material["site"] = _article(found["site"])
        return "full", material, {}, None

    raise DraftError(f"unknown kind {kind!r}")


def _article(page):
    return {"title": page["title"], "byline": page["byline"], "text": page["text"]}


def parse_issue(issue):
    """(`issue-N`, N). Raises DraftError when the slug is not issue-N."""
    match = contract.WEEKLY_SLUG_RE.match(issue or "")
    if not match:
        raise DraftError(f"issue {issue!r} must be issue-N")
    return issue, int(match.group(1))


def load_items(cache_root, issue):
    """The skill-curated rows at .cache/gists/issue-N/items.json."""
    path = resolve(cache_root) / issue / "items.json"
    if not path.exists():
        raise DraftError(f"no items.json for {issue} at {path}")
    try:
        document = json.loads(path.read_text())
    except ValueError as exc:
        raise DraftError(f"items.json is not valid JSON: {exc}")
    if not isinstance(document, dict) or not isinstance(document.get("items"), list):
        raise DraftError("items.json must be an object with an `items` array")
    if document.get("issue_slug") not in (None, issue):
        raise DraftError(f"items.json is not for {issue}")
    return document["items"], path


def _x_fields(item):
    """(post, url, source_key) for an x_post row, or (None, None, reason)."""
    post = item.get("post") if isinstance(item.get("post"), dict) else {}
    handle = post.get("author_handle") or ""
    text = post.get("text") or ""
    if not handle or not text:
        return None, None, None, "x_post is missing post.author_handle or post.text"
    url = item.get("source_url") or item.get("url") or post.get("url")
    if not url:
        return None, None, None, "x_post is missing a url"
    try:
        key = gist_contract.source_key(url)
    except ValueError:
        return None, None, None, f"x_post url {url!r} is not an http(s) URL"
    return post, url, key, None


def _x_title(post):
    name = post.get("author_name") or post.get("author_handle") or "X"
    line = (post.get("text") or "").strip().split("\n", 1)[0]
    title = f"{name}: {line}" if line else str(name)
    return title[: gist_contract.TITLE_MAX]


def draft(date=None, content_root=DEFAULT_CONTENT_ROOT, data_root=DEFAULT_DATA_ROOT,
          cache_root=DEFAULT_CACHE_ROOT, ph_token=None, budget=FETCH_BUDGET,
          clock=time.monotonic, log=print, issue=None, item_id=None):
    """Build and write draft.json for a daily edition or a weekly issue, or for
    one item of a daily edition whose gist is to be written again."""
    if (date is None) == (issue is None):
        raise DraftError("pass --date or --issue")
    if item_id is not None and issue is not None:
        raise DraftError("--item goes with --date")
    if issue is not None:
        return _draft_issue(issue, content_root=content_root, data_root=data_root,
                            cache_root=cache_root, ph_token=ph_token, budget=budget,
                            clock=clock, log=log)
    return _draft_date(date, content_root=content_root, data_root=data_root,
                       cache_root=cache_root, ph_token=ph_token, budget=budget,
                       clock=clock, log=log, item_id=item_id)


def _draft_date(date, content_root, data_root, cache_root, ph_token, budget, clock, log, item_id=None):
    """Build and write .cache/gists/DATE/draft.json. Returns the draft."""
    edition = load_edition(content_root, date)
    index = load_index(content_root)
    taken = {entry["slug"] for entry in index.values()}
    ph_by_page = ph_posts(data_root, date)
    launches = launch_gists(content_root)
    if ph_token is None and any(item.get("source") == "producthunt" for item in edition["items"]):
        ph_token = ph_launch.token_from_env()

    start = clock()
    new, repeats, skipped = [], [], []
    seen_keys = {}
    done = 0
    items = edition["items"]
    if item_id is not None:
        items = [item for item in items if item["id"] == item_id]
        if not items:
            raise DraftError(f"{item_id} is not in the edition for {date}")
        if items[0].get("gist"):
            # Its own gist must not make it a repeat, so it is matched against
            # nothing and then given its slug back.
            _classify_item(items[0], {}, set(), seen_keys, new, repeats, skipped,
                           ph_by_page, ({}, {}), ph_token, budget, clock, start, log)
            _rewrite(content_root, items[0]["gist"], new, skipped, log)
            items = []
    for item in items:
        if item.get("gist") and not item.get("hidden"):
            done += 1
            continue
        _classify_item(item, index, taken, seen_keys, new, repeats, skipped,
                       ph_by_page, launches, ph_token, budget, clock, start, log)

    if done:
        log(f"  {done} item(s) already have their gist; left as they are")
    result = {"date": date, "new": new, "repeats": repeats, "skipped": skipped}
    return _write_draft(result, resolve(cache_root) / date / "draft.json", date, log)


def _rewrite(content_root, slug, new, skipped, log):
    """Turn the one new entry into a rewrite of the gist at `slug`. A full gist
    is kept when its source can't be read now: a brief one would be a loss."""
    for entry in list(new):
        gist = json.loads((resolve(content_root) / "gists" / f"{slug}.json").read_text())
        if gist["depth"] == "full" and entry["depth"] == "brief":
            new.remove(entry)
            skipped.append({"item_id": entry["item_id"],
                            "reason": f"its source could not be read ({entry['unreadable']}), so its gist stays"})
            log(f"  kept   {slug}  ({entry['unreadable']})")
            continue
        entry["slug"], entry["kind"], entry["rewrite"] = slug, gist["kind"], True


def _draft_issue(issue, content_root, data_root, cache_root, ph_token, budget, clock, log):
    """Build and write .cache/gists/issue-N/draft.json from items.json."""
    issue, issue_number = parse_issue(issue)
    items, items_path = load_items(cache_root, issue)
    index = load_index(content_root)
    linked = gist_contract.linked_sources(resolve(content_root) / "gists")
    taken = {entry["slug"] for entry in index.values()}
    ph_by_page = ph_posts_under(data_root)
    launches = launch_gists(content_root)
    if ph_token is None and any(item.get("source") == "producthunt" for item in items):
        ph_token = ph_launch.token_from_env()

    start = clock()
    new, repeats, skipped = [], [], []
    seen_keys = {}
    for item in items:
        if item.get("kind") == "x_post":
            _classify_x(item, issue, issue_number, index, taken, seen_keys,
                        new, repeats, skipped, log, linked=linked)
            continue
        _classify_item(item, index, taken, seen_keys, new, repeats, skipped,
                       ph_by_page, launches, ph_token, budget, clock, start, log, weekly=True)

    _save_threads(items, items_path)
    result = {"issue": issue, "new": new, "repeats": repeats, "skipped": skipped}
    return _write_draft(result, resolve(cache_root) / issue / "draft.json", issue, log)


def _save_threads(items, items_path):
    """Write back the rows link_thread pointed at a thread, so build reads the
    same source_url. Only those two fields; X rows stay as written."""
    linked = {item["id"]: item for item in items if item.get("source") == "hackernews"
              and item.get("category") == "news" and hn_id(item) is not None}
    if not linked:
        return
    document = json.loads(items_path.read_text())
    changed = False
    for row in document["items"]:
        found = linked.get(row.get("id"))
        if found and row.get("source_url") != found["source_url"]:
            row["source_url"] = found["source_url"]
            if "signals" in found:
                row["signals"] = found["signals"]
            changed = True
    if changed:
        items_path.write_text(json.dumps(document, indent=2, ensure_ascii=False) + "\n")


def _classify_x(item, issue, issue_number, index, taken, seen_keys, new, repeats, skipped, log,
                linked=None):
    post, url, key, reason = _x_fields(item)
    if reason:
        skipped.append({"item_id": item.get("id") or "x_post", "reason": reason})
        return
    # A post another gist already lists as its source reuses that gist.
    reused = index[key]["slug"] if key in index else (linked or {}).get(key)
    if reused:
        slug = reused
        item_id = f"{slug}-issue-{issue_number}"
        item["id"] = item_id
        repeats.append({"item_id": item_id, "slug": slug, "kind": "x_post", "post": post})
        return
    if key in seen_keys:
        skipped.append({"item_id": item.get("id") or "x_post",
                        "reason": f"same source as {seen_keys[key]}"})
        return
    slug = gist_contract.unique_slug(gist_contract.x_post_slug(post["author_handle"], post["text"]), taken)
    item_id = f"{slug}-issue-{issue_number}"
    item["id"] = item_id
    item["url"] = item.get("url") or url
    item["source_url"] = url
    seen_keys[key] = item_id
    taken.add(slug)
    new.append({
        "item_id": item_id, "slug": slug, "kind": "x_post", "depth": "preview",
        "title": item.get("title") or _x_title(post), "summary": item.get("summary"),
        "tags": item.get("tags") or [], "material": {}, "facts": {}, "unreadable": None,
        "post": post,
    })
    log(f"  preview  {slug}")


def _classify_item(item, index, taken, seen_keys, new, repeats, skipped,
                   ph_by_page, launches, ph_token, budget, clock, start, log, weekly=False):
    if item.get("hidden"):
        skipped.append({"item_id": item["id"], "reason": "hidden"})
        return
    kind = KIND_BY_SOURCE.get(item.get("source"))
    if kind is None:
        skipped.append({"item_id": item.get("id"), "reason": f"no gist kind for {item.get('source')!r}"})
        return
    if kind == "hn" and item.get("category") == "news" and hn_id(item) is None:
        # A weekly AI News row credited "(HackerNews)" links only the article.
        # Find its thread by URL; with none, the article is all there is. Only
        # the weekly path saves what it finds (_save_threads), and the lookup
        # counts against the fetch budget like every other fetch.
        if not (weekly and clock() - start < budget and link_thread(item)):
            kind = "news"
    key = gist_contract.source_key(item["source_url"])
    post, launch_id = None, None
    if kind == "launch":
        post = launch_post(item, ph_by_page)
        launch_id = str(post["id"]) if post and post.get("id") else None
        reused = _launch_repeat(item, key, launch_id, launches)
        if launch_id:
            key = gist_contract.launch_key(item["source_url"], launch_id)
        elif not reused and key in index:
            # Another launch holds the page's key and this one has no id of its
            # own. No gist is better than the wrong one.
            skipped.append({"item_id": item["id"], "reason": "launch not in the snapshot"})
            log(f"  skipped  {item['id']}  (which launch of {key} it is can't be told)")
            return
    else:
        reused = index[key]["slug"] if key in index else None
    if reused:
        repeats.append({"item_id": item["id"], "slug": reused})
        return
    if key in seen_keys:
        skipped.append({"item_id": item["id"], "reason": f"same source as {seen_keys[key]}"})
        return
    seen_keys[key] = item["id"]

    slug = gist_contract.unique_slug(gist_contract.slug_from_item_id(item["id"]), taken)
    taken.add(slug)
    if clock() - start >= budget:
        depth, material, facts, unreadable = "brief", {}, {}, "time_limit"
    else:
        try:
            depth, material, facts, unreadable = material_for(kind, item, post, ph_token)
        except Exception as exc:  # one bad source must never stop the draft
            depth, material, facts, unreadable = "brief", {}, {}, f"error: {type(exc).__name__}"
    entry = {
        "item_id": item["id"], "slug": slug, "kind": kind, "depth": depth,
        "title": item["title"], "summary": item.get("summary"), "tags": item.get("tags", []),
        "material": material, "facts": facts, "unreadable": unreadable,
    }
    if launch_id:
        entry["launch_id"] = launch_id
    new.append(entry)
    log(f"  {depth:5}  {slug}" + (f"  ({unreadable})" if unreadable else ""))


def _launch_repeat(item, key, launch_id, launches):
    """The slug of the gist this launch already has, or None."""
    by_id, by_page = launches
    if launch_id in by_id:
        return by_id[launch_id]
    # When either side lacks the id, the same page and name is the same launch.
    # Two different ids never are.
    title = _plain(item.get("title"))
    return next((gist["slug"] for gist in by_page.get(key, []) if _plain(gist["title"]) == title
                 and not (launch_id and gist.get("launch_id"))), None)


def _write_draft(result, path, label, log):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n")
    briefs = sum(1 for entry in result["new"] if entry["depth"] == "brief")
    previews = sum(1 for entry in result["new"] if entry["depth"] == "preview")
    extra = f", {previews} preview" if previews else ""
    log(f"gists draft {label}: {len(result['new'])} new ({briefs} brief{extra}), "
        f"{len(result['repeats'])} repeats -> {path}")
    return result
