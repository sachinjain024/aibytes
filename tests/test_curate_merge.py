"""Offline tests for merging a run into a published edition (AIB-168j).

The rule under test: a run on a date that already has an edition never rewrites
or drops what is there. The spec is docs/specs/AIB-168j-incremental-gists.md.
"""

import json
import unittest
from unittest import mock

import test_curate_edition as base
from test_curate_edition import DATE, gh_repo, hn_story, ph_post, tc_article

from aibytes_curate import edition as edition_mod, links, merge  # noqa: E402  (test_curate_edition sets the path)
import validate as contract  # noqa: E402

THREAD = "https://news.ycombinator.com/item?id=%s"


def manual_item(**extra):
    item = {"id": f"hn-by-hand-{DATE}", "title": "By hand", "summary": "Added by the publisher.",
            "url": "https://example.com/by-hand", "source": "hackernews", "source_url": THREAD % 900,
            "category": "news", "tags": ["Agents"], "image": {"type": "none"}, "hidden": False}
    item.update(extra)
    return item


class MergeCase(base.CurateRunTestCase):
    def first_run(self):
        self.run_cli("draft", "--date", DATE)
        self.run_cli("build", "--date", DATE, "--summaries", self.summaries_for(self.wanted()))
        return self.edition()

    def wanted(self):
        return [i["id"] for i in self.curation()["items"]]

    def again(self, **snapshots):
        """A second run over new snapshots. Returns the ids Claude was asked for."""
        if snapshots:
            self.write_snapshots(**snapshots)
        self.run_cli("draft", "--date", DATE)
        wanted = self.wanted()
        argv = ["--summaries", self.summaries_for(wanted)] if wanted else []
        self.output = self.run_cli("build", "--date", DATE, *argv)
        contract.validate_content_root(self.content_root)
        return wanted

    def tree(self):
        return {p.name: p.read_bytes() for p in self.content_root.rglob("*.json")}

    def add_manual(self, *items):
        self.write(self.content_root / "manual.json", {"schema_version": 1, "manual": [
            {"id": i["id"], "edition_date": DATE, "added_at": "2026-08-31T09:00:00Z", "item": i}
            for i in items]})


class SecondRunTests(MergeCase):
    def test_the_same_snapshots_change_nothing(self):
        self.first_run()
        before = self.tree()
        self.assertEqual(self.again(), [])
        self.assertIn("nothing new", self.output)
        self.assertEqual(self.tree(), before)

    def test_new_stories_go_last_and_published_ones_are_untouched(self):
        before = self.first_run()
        # A different day at every source: nothing published is there any more.
        wanted = self.again(
            tc=[tc_article(title="AI model ships", url="https://techcrunch.com/2026/08/31/model/")],
            hn=[hn_story(title="A new LLM thread", url="https://example.com/llm", hn_url=THREAD % 501),
                hn_story(title="Another LLM thread", url="https://example.com/llm2", hn_url=THREAD % 502)])
        self.assertEqual(len(wanted), 3)
        after = self.edition()
        old_ids = {i["id"] for i in before["items"]}
        self.assertEqual([i for i in after["items"] if i["id"] in old_ids], before["items"])
        self.assertEqual({i["rank"] for i in after["items"] if i["id"] not in old_ids}, {5, 6, 7})
        # Grouped by category in the file, each new one after the old ones.
        categories = [i["category"] for i in after["items"]]
        self.assertEqual(categories, sorted(categories, key=contract.CATEGORIES.index))
        news = [i["id"] in old_ids for i in after["items"] if i["category"] == "news"]
        self.assertEqual(news, [True, False])
        self.assertIn("added 3, put back 0, kept 4 as published", self.output)

    def test_runs_repeat_without_loss_or_duplicates(self):
        self.first_run()
        new = dict(hn=[hn_story(title="A new LLM thread", url="https://example.com/llm", hn_url=THREAD % 501)])
        self.again(**new)
        before = self.tree()
        for _ in range(2):
            self.assertEqual(self.again(**new), [])
        self.assertEqual(self.tree(), before)
        self.assertEqual(len(self.edition()["items"]), 5)

    def test_a_retitled_story_and_one_from_another_source_are_not_new(self):
        first = self.first_run()
        by_source = {i["source"]: i for i in first["items"]}
        wanted = self.again(
            hn=[hn_story(title="A completely different AI title", url="https://example.com/moved",
                         hn_url=by_source["hackernews"]["source_url"]),
                hn_story(title="AI story on HN", url=by_source["techcrunch"]["url"], hn_url=THREAD % 777)])
        self.assertEqual(wanted, [])

    def test_another_story_with_a_published_id_gets_its_own(self):
        first = self.first_run()
        thread = next(i for i in first["items"] if i["source"] == "hackernews")
        wanted = self.again(hn=[hn_story(url="https://example.com/else", hn_url=THREAD % 888)])
        self.assertEqual(wanted, [thread["id"].replace(f"-{DATE}", f"-2-{DATE}")])

    def test_an_edition_without_ranks_gains_none(self):
        self.first_run()
        edition = self.edition()
        for i in edition["items"]:
            del i["rank"]
        self.write(self.content_root / "editions" / f"{DATE}.json", edition)
        self.again(hn=[hn_story(title="A new LLM thread", url="https://example.com/llm", hn_url=THREAD % 501)])
        self.assertFalse(any("rank" in i for i in self.edition()["items"]))

    def test_new_items_need_a_summaries_file(self):
        self.assertIn("pass --summaries", self.run_cli("build", "--date", DATE, expect=1))

    def test_a_hide_survives_and_is_not_undone(self):
        import hide
        first = self.first_run()
        gone = next(i["id"] for i in first["items"] if i["source"] == "github")
        hide.hide(gone, content_root=self.content_root)
        self.again(gh=[gh_repo(), gh_repo(name="a/llm-tool", url="https://github.com/a/llm-tool")])
        items = {i["id"]: i for i in self.edition()["items"]}
        self.assertIs(items[gone]["hidden"], True)
        self.assertEqual(len(items), 5)


class HandAddedTests(MergeCase):
    def test_a_missing_one_is_put_back_with_nothing_new(self):
        self.first_run()
        self.add_manual(manual_item())
        self.assertEqual(self.again(), [])
        self.assertEqual(self.curation()["repairs"], [f"hn-by-hand-{DATE}"])
        news = sorted((i["rank"], i["id"]) for i in self.edition()["items"] if i["category"] == "news")
        self.assertEqual(news[0][1], f"hn-by-hand-{DATE}")
        self.assertIn("put back 1", self.output)
        before = self.tree()
        self.again()
        self.assertEqual(self.tree(), before)

    def test_the_publishers_version_wins_over_the_snapshot(self):
        self.first_run()
        self.add_manual(manual_item())
        self.assertEqual(self.again(hn=[hn_story(title="The LLM thread itself", url="https://example.com/by-hand",
                                                 hn_url=THREAD % 900)]), [])
        mine = [i for i in self.edition()["items"] if i["source_url"] == THREAD % 900]
        self.assertEqual([i["summary"] for i in mine], ["Added by the publisher."])

    def test_a_first_build_carries_them_on_top_of_their_category(self):
        self.add_manual(manual_item(), manual_item(id=f"hn-older-{DATE}", source_url=THREAD % 901,
                                                   url="https://example.com/older"))
        edition = self.first_run()
        news = [i["id"] for i in sorted(edition["items"], key=lambda i: i["rank"]) if i["category"] == "news"]
        self.assertEqual(news[:2], [f"hn-by-hand-{DATE}", f"hn-older-{DATE}"])
        self.assertEqual(len(edition["items"]), 6)
        contract.validate_content_root(self.content_root)

    def test_a_hidden_one_comes_back_hidden(self):
        self.first_run()
        self.add_manual(manual_item())
        self.write(self.content_root / "hidden.json", {"schema_version": 1, "hidden": [
            {"id": f"hn-by-hand-{DATE}", "edition_date": DATE, "hidden_at": "2026-08-31T09:00:00Z"}]})
        self.again()
        mine = next(i for i in self.edition()["items"] if i["id"] == f"hn-by-hand-{DATE}")
        self.assertIs(mine["hidden"], True)

    def test_a_log_that_contradicts_the_edition_stops_the_run(self):
        first = self.first_run()
        before = self.tree()
        self.add_manual(manual_item(source_url=first["items"][-1]["source_url"]))
        self.assertIn("carries that story as", self.run_cli("draft", "--date", DATE, expect=1))
        self.write(self.content_root / "manual.json", {"schema_version": 1, "manual": [{"id": "x"}]})
        self.assertIn("manual.json is not valid", self.run_cli("draft", "--date", DATE, expect=1))
        (self.content_root / "manual.json").unlink()
        self.assertEqual(self.tree(), before)

    def test_another_dates_are_left_alone(self):
        self.write(self.content_root / "manual.json", {"schema_version": 1, "manual": [
            {"id": "hn-by-hand-2026-08-30", "edition_date": "2026-08-30", "added_at": "2026-08-30T09:00:00Z",
             "item": manual_item(id="hn-by-hand-2026-08-30")}]})
        self.assertEqual(merge.load_manual(self.content_root, DATE), [])


class RedoOneItemTests(MergeCase):
    def redo(self, item_id, expect=0, resolve_links=False, **entry):
        entry = dict({"summary": "Written again.", "tags": ["Agents"]}, **entry)
        path = self.write(self.content_root.parent / "one.json", {"items": {item_id: entry}})
        out = self.run_cli("draft", "--date", DATE, "--item", item_id, expect=expect,
                           resolve_links=resolve_links)
        return out + self.run_cli("build", "--date", DATE, "--item", item_id, "--summaries",
                                  str(self.content_root.parent / "one.json"), expect=expect,
                                  resolve_links=resolve_links)

    def test_only_its_summary_and_tags_change(self):
        first = self.first_run()
        target = first["items"][-1]
        # Retitled at the source since: found by its page, and its id stays.
        self.write_snapshots(hn=[hn_story(title="A new AI title", hn_url=target["source_url"])])
        self.redo(target["id"])
        self.assertEqual(self.wanted(), [target["id"]])
        self.assertEqual(self.curation()["items"][0]["title"], target["title"])
        first["items"][-1] = dict(target, summary="Written again.", tags=["Agents"])
        self.assertEqual(self.edition(), first)
        contract.validate_content_root(self.content_root)

    def test_what_cannot_be_redone_says_what_to_do(self):
        first = self.first_run()
        self.add_manual(manual_item())
        self.again()
        import hide
        hidden = next(i["id"] for i in first["items"] if i["source"] == "github")
        hide.hide(hidden, content_root=self.content_root)
        gone = next(i["id"] for i in first["items"] if i["source"] == "techcrunch")
        self.write_snapshots(tc=[tc_article(title="AI model ships", url="https://techcrunch.com/2026/08/31/m/")])
        before, request = self.tree(), self.curation()
        for item_id, expected in ((gone, "no longer in the saved snapshots"), (f"hn-by-hand-{DATE}", "added by hand"),
                                  (hidden, "is hidden"), ("hn-nope", "is not in")):
            with self.subTest(item_id):
                out = self.redo(item_id, expect=1)
                self.assertIn(expected, out)
                self.assertIn("Nothing was written", out)
                if "hand" in expected or "longer" in expected:
                    self.assertIn(f"gists.py add --date {DATE}", out)
        self.assertEqual((self.tree(), self.curation()), (before, request))

    def test_it_never_looks_links_up_or_writes_the_cache(self):
        first = self.first_run()
        self.add_manual(manual_item())
        self.again()
        # A launch whose site was never resolved, unrelated to the item.
        self.write_snapshots(ph=[ph_post(website="https://www.producthunt.com/r/UNSEEN")], hn=[hn_story()])
        cache = edition_mod.day_path(self.data_root, DATE, edition_mod.LINKS_FILENAME, "daily")
        before = cache.read_bytes() if cache.exists() else None
        asked = []

        def lookup(drafts, known):
            asked.append(1)
            known["https://www.producthunt.com/r/UNSEEN"] = "https://unseen.example"
        thread = next(i["id"] for i in first["items"] if i["source"] == "hackernews")
        with mock.patch.object(links, "lookup", lookup):
            self.redo(f"hn-by-hand-{DATE}", expect=1, resolve_links=True)
            self.redo("hn-nope", expect=1, resolve_links=True)
            self.redo(thread, resolve_links=True)
        self.assertEqual(asked, [])
        self.assertEqual(cache.read_bytes() if cache.exists() else None, before)

    def test_a_summary_over_the_cap_is_handed_back(self):
        first = self.first_run()
        before = self.tree()
        self.run_cli("draft", "--date", DATE, "--item", first["items"][-1]["id"])
        self.write(self.content_root.parent / "one.json",
                   {"items": {first["items"][-1]["id"]: {"summary": "x" * 300, "tags": ["Agents"]}}})
        out = self.run_cli("build", "--date", DATE, "--item", first["items"][-1]["id"], "--summaries",
                           str(self.content_root.parent / "one.json"), expect=1)
        self.assertIn("does not match the", out)  # what the runner looks for
        self.assertEqual(self.tree(), before)


if __name__ == "__main__":
    unittest.main()
