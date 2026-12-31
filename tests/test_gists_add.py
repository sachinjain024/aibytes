"""Offline tests for `gists.py add` (AIB-168j): one item and its gist into a
published edition. The spec is docs/specs/AIB-168j-incremental-gists.md."""

import copy
import io
import json
import pathlib
import sys
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from unittest import mock

REPO_ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "packages" / "gists"))

from aibytes_gists import add as add_mod, cli  # noqa: E402  (sets up the sibling paths)
import validate as contract  # noqa: E402

OLD, DATE = "2026-12-01", "2026-12-02"
NOW, LATER = "2026-12-02T10:00:00Z", "2026-12-02T11:00:00Z"


def item(name, source, category, rank, **extra):
    pages = {"hackernews": "https://news.ycombinator.com/item?id=%s", "github": "https://github.com/a/%s",
             "techcrunch": "https://techcrunch.com/%s/"}
    prefix = {"hackernews": "hn", "github": "gh", "techcrunch": "tc"}[source]
    date = extra.pop("date", DATE)
    base = {"id": f"{prefix}-{name}-{date}", "title": name.title(), "summary": "Caf\u00e9 line.",
            "url": f"https://example.com/{name}", "source": source,
            "source_url": pages[source] % name, "category": category, "tags": ["Agents"],
            "image": {"type": "none"}, "hidden": False, "rank": rank}
    base.update(extra)
    return base


def new_item(**extra):
    base = {"title": "Big News", "summary": "One line.", "url": "https://example.com/big",
            "source": "hackernews", "source_url": "https://news.ycombinator.com/item?id=777",
            "category": "news", "tags": ["Agents"]}
    base.update(extra)
    return base


def new_gist(**extra):
    base = {"kind": "hn", "depth": "full",
            "lede": "A tool that does one thing for people who write software every single day.",
            "sections": [{"key": "key_points", "points": ["One.", "Two.", "Three."]}],
            "links": [{"role": "discussion", "title": "The thread",
                       "url": "https://news.ycombinator.com/item?id=777"}],
            "stats": {"points": 34}}
    base.update(extra)
    return base


class AddTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = pathlib.Path(tmp.name) / "content"
        # File order is by category; rank is the reading order across them.
        self.items = [item("repo", "github", "repos", 1),
                      item("lead", "techcrunch", "news", 2), item("second", "techcrunch", "news", 4),
                      item("thread", "hackernews", "hn", 3)]
        self.put("tags.json", {"schema_version": 1, "groups": [
            {"name": "All", "tags": [{"name": "Agents", "slug": "agents"}]}]})
        self.put("hidden.json", {"schema_version": 1, "hidden": []})
        self.put("gists/index.json", {"schema_version": 1, "generated_at": "2026-12-01T00:00:00Z", "gists": []})
        editions = []
        for date, items in ((DATE, self.items), (OLD, [item("old", "github", "repos", 1, date=OLD)])):
            counts = dict.fromkeys(contract.CATEGORIES, 0)
            for i in items:
                counts[i["category"]] += 1
            stamp = date + "T09:00:00Z"
            self.put(f"editions/{date}.json", {"schema_version": 1, "date": date, "generated_at": stamp,
                                               "counts": counts, "items": items})
            editions.append({"date": date, "path": f"editions/{date}.json", "total": len(items),
                             "generated_at": stamp})
        self.put("index.json", {"schema_version": 1, "generated_at": DATE + "T09:00:00Z", "editions": editions})
        contract.validate_content_root(self.root)

    def put(self, name, document):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(document, indent=2, ensure_ascii=False) + "\n")

    def get(self, name):
        return json.loads((self.root / name).read_text())

    def files(self):
        """Both roots, so a check that nothing changed covers the pictures too."""
        top = self.root.parent
        return {str(p.relative_to(top)): p.read_bytes()
                for part in ("content", "public") for p in (top / part).rglob("*") if p.is_file()}

    def add(self, given=None, gist=None, **kw):
        kw.setdefault("now", NOW)
        kw.setdefault("public_root", self.root.parent / "public")
        return add_mod.add(given or new_item(), new_gist() if gist is None else gist,
                           content_root=self.root, **kw)

    def refused(self, message, *args, **kw):
        before = self.files()
        with self.assertRaisesRegex(add_mod.AddError, message):
            self.add(*args, **kw)
        self.assertEqual(self.files(), before)

    def ranks(self, date=DATE):
        return {i["id"][3:-11]: i["rank"] for i in self.get(f"editions/{date}.json")["items"]}


class TestInsert(AddTest):
    def test_it_goes_to_the_top_of_its_category_in_the_latest_edition(self):
        self.add()
        self.assertEqual(self.ranks(), {"repo": 1, "big-news": 2, "lead": 3, "thread": 4, "second": 5})
        edition = self.get(f"editions/{DATE}.json")
        self.assertEqual([i["id"][3:-11] for i in edition["items"]],
                         ["repo", "big-news", "lead", "second", "thread"])
        self.assertEqual(edition["counts"], {"launches": 0, "repos": 1, "news": 3, "hn": 1})
        entries = {e["date"]: e["total"] for e in self.get("index.json")["editions"]}
        self.assertEqual(entries, {DATE: 5, OLD: 1})
        contract.validate_content_root(self.root)

    def test_no_other_item_changes_except_its_rank(self):
        before = {i["id"]: i for i in copy.deepcopy(self.items)}
        old_edition = (self.root / f"editions/{OLD}.json").read_bytes()
        self.add()
        for i in self.get(f"editions/{DATE}.json")["items"]:
            if i["id"] in before:
                self.assertEqual({**i, "rank": 0}, {**before[i["id"]], "rank": 0})
        self.assertEqual((self.root / f"editions/{OLD}.json").read_bytes(), old_edition)

    def test_the_gist_its_index_entry_and_the_log_are_written(self):
        self.add()
        gist = self.get("gists/hn-big-news.json")
        self.assertEqual(gist["appearances"], [{"item_id": f"hn-big-news-{DATE}", "edition_date": DATE}])
        self.assertEqual((gist["title"], gist["created_at"], gist["stats_as_of"]), ("Big News", NOW, NOW))
        self.assertEqual(list(gist)[:4], ["schema_version", "slug", "kind", "title"])
        self.assertEqual([e["slug"] for e in self.get("gists/index.json")["gists"]], ["hn-big-news"])
        entry = self.get("manual.json")["manual"][0]
        self.assertEqual((entry["id"], entry["edition_date"], entry["added_at"]),
                         (f"hn-big-news-{DATE}", DATE, NOW))
        self.assertNotIn("rank", entry["item"])
        self.assertEqual(entry["item"]["gist"], "hn-big-news")

    def test_an_older_edition_can_be_named_and_a_missing_one_is_refused(self):
        self.add(date=OLD)
        self.assertEqual(self.ranks(OLD), {"old": 1, "big-news": 2})
        self.refused("no published edition for 2026-12-03; the latest is 2026-12-02", date="2026-12-03")

    def test_a_rank_can_be_given(self):
        self.add(rank=1)
        self.assertEqual(self.ranks()["big-news"], 1)
        self.refused("rank must be top, or 1 to 6", new_item(url="https://example.com/other",
            title="Other", source_url="https://news.ycombinator.com/item?id=9"), rank=9)

    def test_an_edition_without_ranks_stays_without_them(self):
        edition = self.get(f"editions/{DATE}.json")
        for i in edition["items"]:
            del i["rank"]
        self.put(f"editions/{DATE}.json", edition)
        self.add()
        self.assertFalse(any("rank" in i for i in self.get(f"editions/{DATE}.json")["items"]))

    def test_a_taken_id_from_another_source_gets_a_suffix(self):
        self.add(new_item(title="Thread"))
        self.assertIn("thread-2", self.ranks())

    def test_a_file_that_escapes_accents_keeps_doing_so(self):
        path = self.root / f"editions/{DATE}.json"
        path.write_text(json.dumps(json.loads(path.read_text()), indent=2) + "\n")
        self.add()
        self.assertIn("Caf\\u00e9", path.read_text())


class TestReplace(AddTest):
    def test_the_same_add_twice_changes_nothing(self):
        self.add()
        before = self.files()
        self.assertIn("nothing to do", self.add(now=LATER)[0])
        self.assertEqual(self.files(), before)

    def test_a_story_already_there_from_another_source_is_refused(self):
        # An HN thread about an article the edition carries from TechCrunch. A
        # repair would refuse the pair later, so add refuses it now.
        lead = self.get(f"editions/{DATE}.json")["items"][1]
        self.refused("already carries this link as tc-lead", new_item(url=lead["url"] + "/"))
        self.refused("already carries this link as tc-lead", new_item(id=f"hn-mine-{DATE}", url=lead["url"]))
        # Nor may a correction move an item onto another one's link.
        self.add()
        self.refused("already carries this link as tc-lead", new_item(id=f"hn-big-news-{DATE}", url=lead["url"]))

    def test_the_same_source_is_replaced_in_place(self):
        self.add(rank=4)
        self.add(new_item(title="Bigger News", summary="Fixed."), new_gist(stats={"points": 90}), now=LATER)
        edition = self.get(f"editions/{DATE}.json")
        mine = [i for i in edition["items"] if i["source_url"].endswith("777")]
        self.assertEqual([(i["id"], i["rank"], i["summary"]) for i in mine],
                         [(f"hn-big-news-{DATE}", 4, "Fixed.")])
        gist = self.get("gists/hn-big-news.json")
        self.assertEqual((gist["slug"], gist["title"], gist["created_at"], gist["updated_at"], gist["stats_as_of"]),
                         ("hn-big-news", "Bigger News", NOW, LATER, LATER))
        self.assertEqual(len(self.get("manual.json")["manual"]), 1)

    def test_a_replacement_can_be_moved(self):
        self.add()
        self.add(rank=5)
        self.assertEqual(self.ranks(), {"repo": 1, "lead": 2, "thread": 3, "second": 4, "big-news": 5})

    def test_a_second_edition_adds_an_appearance_and_keeps_the_slug(self):
        self.add()
        self.add(date=OLD, now=LATER)
        gist = self.get("gists/hn-big-news.json")
        self.assertEqual([a["edition_date"] for a in gist["appearances"]], [OLD, DATE])
        self.assertEqual(len(self.get("gists/index.json")["gists"]), 1)

    def test_a_published_item_can_be_corrected_without_a_gist_file(self):
        self.add()
        gist = (self.root / "gists/hn-big-news.json").read_bytes()
        add_mod.add(new_item(summary="Corrected."), content_root=self.root, now=LATER)
        self.assertEqual((self.root / "gists/hn-big-news.json").read_bytes(), gist)

    def test_a_hidden_item_stays_hidden(self):
        self.add()
        import hide
        hide.hide(f"hn-big-news-{DATE}", content_root=self.root)
        self.add(new_item(summary="Corrected."), now=LATER)
        mine = [i for i in self.get(f"editions/{DATE}.json")["items"] if i["id"] == f"hn-big-news-{DATE}"]
        self.assertIs(mine[0]["hidden"], True)
        self.assertIs(self.get("manual.json")["manual"][0]["item"]["hidden"], False)


CLAUDE = "https://www.producthunt.com/products/claude"


def launch(title, **extra):
    return new_item(title=title, url=CLAUDE, source="producthunt", source_url=CLAUDE,
                    category="launches", **extra)


def launch_text(launch_id=None, **extra):
    gist = new_gist(kind="launch", stats={"upvotes": 5},
                    links=[{"role": "discussion", "title": "On Product Hunt", "url": CLAUDE}], **extra)
    return dict(gist, launch_id=launch_id) if launch_id else gist


class TestLaunches(AddTest):
    """AIB-180j: every launch of a product has the same page."""

    def setUp(self):
        super().setUp()
        self.add(launch("Claude Meetings"), launch_text("11"), date=OLD)

    def keys(self):
        return {e["slug"]: e["source_key"] for e in self.get("gists/index.json")["gists"]}

    def test_a_second_launch_gets_its_own_gist(self):
        first = (self.root / "gists/ph-claude-meetings.json").read_bytes()
        self.add(launch("Claude Opus"), launch_text("22"))
        self.assertEqual(self.keys(), {"ph-claude-meetings": "producthunt.com/products/claude#11",
                                       "ph-claude-opus": "producthunt.com/products/claude#22"})
        self.assertEqual((self.root / "gists/ph-claude-meetings.json").read_bytes(), first)
        self.assertEqual(self.get("gists/ph-claude-opus.json")["launch_id"], "22")
        before = self.files()
        self.assertIn("nothing to do", self.add(launch("Claude Opus"), launch_text("22"), now=LATER)[0])
        self.assertEqual(self.files(), before)

    def test_the_same_launch_is_found_by_its_id_or_its_name(self):
        self.add(launch("Meetings, renamed"), launch_text("11"))
        self.assertEqual(list(self.keys()), ["ph-claude-meetings"])
        self.assertEqual(len(self.get("gists/ph-claude-meetings.json")["appearances"]), 2)
        self.add(launch("Claude Meetings", summary="Corrected."), launch_text(), date=OLD, now=LATER)
        self.assertEqual(self.get("gists/ph-claude-meetings.json")["launch_id"], "11")

    def test_a_correction_without_a_gist_file_keeps_the_gist(self):
        add_mod.add(launch("Claude Meetings", summary="Corrected."), content_root=self.root, date=OLD, now=LATER)
        self.assertEqual(self.get(f"editions/{OLD}.json")["items"][0]["gist"], "ph-claude-meetings")

    def test_a_gist_from_before_ids_takes_one_and_keeps_its_key(self):
        gist = self.get("gists/ph-claude-meetings.json")
        del gist["launch_id"]
        self.put("gists/ph-claude-meetings.json", gist)
        index = self.get("gists/index.json")
        index["gists"][0]["source_key"] = "producthunt.com/products/claude"
        self.put("gists/index.json", index)
        self.add(launch("Claude Meetings"), launch_text("11"))
        self.assertEqual(self.keys(), {"ph-claude-meetings": "producthunt.com/products/claude"})
        self.assertEqual(self.get("gists/ph-claude-meetings.json")["launch_id"], "11")

    def test_what_cannot_be_told_apart_is_refused(self):
        self.refused("needs its launch_id", launch("Claude Opus"), launch_text())
        self.refused("must be a string of digits", launch("Claude Opus"), launch_text("claude-opus"))
        # One edition holds one item per product page, as in curate.
        self.refused("already carries Claude Meetings", launch("Claude Opus"), launch_text("22"), date=OLD)
        self.refused("is another launch", launch("Claude Opus", id=f"ph-claude-meetings-{OLD}"),
                     launch_text("22"), date=OLD)


class TestRefusals(AddTest):
    def test_what_does_not_validate_changes_nothing(self):
        self.refused("would not validate", new_item(summary="x" * 201))
        self.refused("would not validate", gist=new_gist(lede="Short."))
        self.refused("would not validate", new_item(tags=["Nope"]))

    def test_a_null_is_refused_and_neither_root_changes(self):
        for key in ("summary", "title", "tags", "image", "url"):
            with self.subTest(key):
                self.refused(f"{key} must not be null", new_item(id=f"hn-big-{DATE}", **{key: None}),
                             gist=new_gist(title="T", url="https://example.com/big", tags=["Agents"],
                                           image={"type": "none"}))

    def test_bad_input_is_named(self):
        self.refused("source_url", new_item(source_url="nope"))
        self.refused("different source_url", gist=new_gist(source_url="https://example.com/else"))
        self.refused("already carries this source as tc-lead", new_item(
            id=f"tc-other-{DATE}", source="techcrunch", source_url="https://techcrunch.com/lead/"))
        before = self.files()
        with self.assertRaisesRegex(add_mod.AddError, "--gist is needed"):
            add_mod.add(new_item(), content_root=self.root)
        self.assertEqual(self.files(), before)

    def test_a_write_that_fails_part_way_is_put_back(self):
        before = self.files()
        real, calls = add_mod._write_bytes, []

        def flaky(path, data):
            calls.append(path)
            if len(calls) == 4:
                path.write_bytes(data[:10])  # half a file, then the disk fills
                raise OSError("No space left on device")
            real(path, data)
        with mock.patch.object(add_mod, "_write_bytes", flaky):
            with self.assertRaisesRegex(add_mod.AddError, "everything was put back"):
                self.add()
        self.assertEqual(self.files(), before)

    def test_a_dry_run_prints_the_diff_and_writes_nothing(self):
        before = self.files()
        out = "\n".join(self.add(dry_run=True))
        self.assertEqual(self.files(), before)
        self.assertIn('+      "title": "Big News"', out)
        self.assertIn("nothing written", out)


class TestFigure(AddTest):
    URL = "https://aibytes.io/gist-images/hn-big-news.jpg"

    def picture(self, name="shot.jpeg", data=b"\xff\xd8\xff" + b"x" * 50):
        path = self.root.parent / name
        path.write_bytes(data)
        return path

    def test_it_is_copied_and_named_in_the_gist_and_the_item(self):
        self.add(figure=self.picture(), alt="A screenshot")
        self.assertTrue((self.root.parent / "public/gist-images/hn-big-news.jpg").is_file())
        gist = self.get("gists/hn-big-news.json")
        self.assertEqual(gist["figure"], {"url": self.URL, "alt": "A screenshot"})
        self.assertEqual(gist["image"], {"type": "thumbnail", "url": self.URL})
        self.assertEqual(self.get("manual.json")["manual"][0]["item"]["image"], gist["image"])

    def test_an_item_with_an_image_keeps_it(self):
        image = {"type": "thumbnail", "url": "https://example.com/a.png"}
        self.add(new_item(image=image), figure=self.picture(), alt="A screenshot")
        self.assertEqual(self.get("gists/hn-big-news.json")["image"], image)

    def test_a_later_add_without_one_keeps_the_figure(self):
        self.add(figure=self.picture(), alt="A screenshot")
        self.add(gist=new_gist(stats={"points": 99}), now=LATER)
        self.assertEqual(self.get("gists/hn-big-news.json")["figure"]["url"], self.URL)

    def test_what_cannot_be_used_is_refused(self):
        self.refused("needs --alt", figure=self.picture())
        self.refused("--alt describes", alt="x")
        self.refused("must be a .jpg", figure=self.picture("a.gif"), alt="x")
        self.refused("not really a .png", figure=self.picture("a.png"), alt="x")
        self.refused("cannot read", figure="/nope/a.jpg", alt="x")
        big = self.picture(data=b"\xff\xd8\xff" + b"x" * 210 * 1024)
        self.refused("210 KB; a figure is at most 200 KB.*\n  sips ", figure=big, alt="x")
        self.refused("has no file in", gist=new_gist(figure={"url": self.URL, "alt": "x"}))

    def test_any_write_that_fails_puts_both_folders_back(self):
        picture = self.picture()
        before = self.files()
        real = add_mod._write_bytes
        # The picture, the gist index, the gist, the log, the edition, the index.
        for fail_at in range(1, 7):
            calls = []

            def flaky(path, data):
                calls.append(path)
                if len(calls) == fail_at:
                    raise OSError("disk full")
                real(path, data)
            with self.subTest(fail_at=fail_at), mock.patch.object(add_mod, "_write_bytes", flaky):
                with self.assertRaisesRegex(add_mod.AddError, "everything was put back"):
                    self.add(figure=picture, alt="x")
                self.assertEqual(len(calls), fail_at)
                self.assertEqual(calls[0].suffix, ".jpg")
                self.assertEqual(self.files(), before)


class TestCommandLine(AddTest):
    def test_it_reads_the_files_and_reports(self):
        for name, document in (("item", new_item()), ("gist", new_gist())):
            (self.root.parent / f"{name}.json").write_text(json.dumps(document))
        argv = ["add", "--item", str(self.root.parent / "item.json"), "--gist",
                str(self.root.parent / "gist.json"), "--content-root", str(self.root)]
        out, err = io.StringIO(), io.StringIO()
        with redirect_stdout(out), redirect_stderr(err):
            self.assertEqual(cli.main(argv), 0)
            self.assertEqual(cli.main(argv + ["--date", "2020-01-01"]), 1)
        self.assertIn("https://aibytes.io/gists/hn-big-news/", out.getvalue())
        self.assertIn("no published edition", err.getvalue())


if __name__ == "__main__":
    unittest.main()
