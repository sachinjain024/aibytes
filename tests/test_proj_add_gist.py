"""Offline tests for the proj-add-gist skill's scripts (AIB-168j)."""

import contextlib
import importlib.util
import io
import json
import pathlib
import shutil
import sys
import tempfile
import unittest
from unittest import mock

REPO_ROOT = pathlib.Path(__file__).resolve().parents[1]
SCRIPTS = REPO_ROOT / ".claude" / "skills" / "proj-add-gist" / "scripts"


def load(name):
    spec = importlib.util.spec_from_file_location(name, SCRIPTS / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


mi, cl = load("make_item"), load("check_live")
sys.path.insert(0, str(REPO_ROOT / "packages" / "gists"))
from aibytes_gists import add as add_mod  # noqa: E402

THREAD = {"title": "Fixture ships Wren-3", "url": "https://fixture.example/wren?utm_source=hn", "points": 34,
          "descendants": 11, "by": "someone", "posted_at": "2026-11-30T18:34:46Z", "error": None}
REPO = {"ok": True, "error": None, "stats": {"stars": 101, "forks": 3, "language": "Rust", "license": "MIT"}}


def offline(story=None, thread=THREAD, repo=REPO, title="A TC story"):
    stack = contextlib.ExitStack()
    stack.enter_context(mock.patch.object(mi.hn_thread, "find_story", lambda url: story))
    stack.enter_context(mock.patch.object(mi.hn_thread, "hn_thread", lambda hn_id: thread))
    stack.enter_context(mock.patch.object(mi.github_repo, "repo_details", lambda owner, name: repo))
    stack.enter_context(mock.patch.object(mi.article, "article_text", lambda url: {"title": title}))
    return stack


class MakeItemTests(unittest.TestCase):
    def test_a_link_with_its_thread(self):
        with offline():
            item = mi.make_item("https://fixture.example/wren?utm_source=x", hn="50703885")
        self.assertEqual(item, {
            "title": "Fixture ships Wren-3", "url": "https://fixture.example/wren", "source": "hackernews",
            "source_url": "https://news.ycombinator.com/item?id=50703885", "category": "news", "tags": [],
            "image": {"type": "none"}, "signals": {"points": 34, "comments": 11}, "meta": {"author": "someone"},
            "published_at": "2026-11-30T18:34:46Z"})

    def test_the_thread_is_looked_up_or_given_as_the_link(self):
        with offline(story={"id": 7, "points": 1, "comments": 0}):
            self.assertEqual(mi.make_item("https://fixture.example/a")["source_url"],
                             "https://news.ycombinator.com/item?id=7")
        with offline():
            item = mi.make_item("https://news.ycombinator.com/item?id=9")
        self.assertEqual((item["url"], item["source_url"]),
                         ("https://fixture.example/wren", "https://news.ycombinator.com/item?id=9"))

    def test_the_other_three_sources(self):
        with offline():
            tc = mi.make_item("https://techcrunch.com/2026/11/30/a-story/")
            gh = mi.make_item("https://github.com/a/llm-tool/tree/main/docs")
            ph = mi.make_item("https://www.producthunt.com/products/thing", title="Thing")
        self.assertEqual((tc["source"], tc["category"], tc["title"]), ("techcrunch", "news", "A TC story"))
        self.assertEqual((gh["source"], gh["category"], gh["url"], gh["signals"]),
                         ("github", "repos", "https://github.com/a/llm-tool", {"stars": 101, "forks": 3}))
        self.assertEqual((ph["source"], ph["category"]), ("producthunt", "launches"))

    def test_what_cannot_become_an_item_is_refused(self):
        silent = dict(THREAD, title=None, error="firebase: 503")
        for expected, url, kw, world in (
                ("pass --hn ID", "https://fixture.example/a", {}, {}),
                ("must be the number", "https://fixture.example/a", {"hn": "x1"}, {}),
                ("firebase: 503", "https://fixture.example/a", {"hn": "1"}, {"thread": silent}),
                ("rate limited", "https://github.com/a/b", {}, {"repo": {"ok": False, "error": "rate limited"}}),
                ("pass --title", "https://producthunt.com/products/x", {}, {}),
                ("full http(s) address", "not a link", {}, {})):
            with self.subTest(expected), offline(**world), self.assertRaises(mi.ItemError) as caught:
                mi.make_item(url, **kw)
            self.assertIn(expected, str(caught.exception))

    def test_the_command_writes_a_file_that_add_accepts(self):
        tmp = pathlib.Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, tmp, ignore_errors=True)
        out = tmp / "deep" / "item.json"
        said = io.StringIO()
        with offline(), contextlib.redirect_stdout(said):
            self.assertEqual(mi.main(["https://fixture.example/wren", "--hn", "1", "--output", str(out)]), 0)
        self.assertIn("still to write: summary", said.getvalue())
        self.assertIn("still to pick: tags", said.getvalue())
        with offline(), contextlib.redirect_stdout(said):
            mi.main(["https://fixture.example/wren", "--hn", "1", "--output", str(out),
                     "--summary", "A model that runs on one GPU.", "--tag", "Code Gen"])
        gist = {"kind": "hn", "depth": "brief", "lede": "Fixture released Wren-3, a small open model that runs on a "
                "single consumer GPU and handles everyday coding tasks.", "sections": [],
                "links": [{"role": "destination", "title": "Wren-3", "url": "https://fixture.example/wren"},
                          {"role": "discussion", "title": "On HN", "url": "https://news.ycombinator.com/item?id=1"}]}
        lines = add_mod.add(json.loads(out.read_text()), gist, dry_run=True)
        self.assertIn("dry run, nothing written", lines[-1])

    def test_it_says_when_the_story_is_already_out(self):
        content = REPO_ROOT / "content"
        latest = max(e["date"] for e in json.loads((content / "index.json").read_text())["editions"])
        item = next(i for i in json.loads((content / "editions" / f"{latest}.json").read_text())["items"])
        said = " ".join(mi.notes(dict(item, tags=["x"]), content))
        self.assertIn(f"already carries it as {item['id']}", said)
        other = dict(item, tags=["x"], source_url="https://news.ycombinator.com/item?id=1")
        self.assertIn(f"already carries this link as {item['id']}", " ".join(mi.notes(other, content)))


class Answer:
    def __init__(self, body="", status=200, kind="text/html"):
        self.status, self.body, self.kind, self.error = status, body, kind, None
        self.ok = status == 200

    def text(self):
        return self.body

    def json(self):
        return json.loads(self.body)

    def header(self, name):
        return self.kind


class CheckLiveTests(unittest.TestCase):
    IMAGE = "https://aibytes.io/gist-images/a.jpg"

    def setUp(self):
        self.content = pathlib.Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.content, ignore_errors=True)
        (self.content / "gists").mkdir()
        gist = {"title": 'A "quoted" gist', "figure": {"url": self.IMAGE, "alt": "x"}}
        (self.content / "gists" / "a.json").write_text(json.dumps(gist))
        self.live = {
            "https://aibytes.io/gists/a/": Answer(
                '<meta property="og:title" content="A &quot;quoted&quot; gist - aiBytes_" />'
                f'<meta property="og:description" content="d" /><meta property="og:image" content="{self.IMAGE}" />'),
            "https://aibytes.io/content/gists/a.json": Answer(json.dumps(gist)),
            self.IMAGE: Answer(kind="image/jpeg")}

    def problems(self, **changes):
        live = dict(self.live, **{k: v for k, v in changes.pop("live", {}).items()})
        return cl.problems("a", self.content, fetch=lambda url: live[url])

    def test_a_good_page_has_none(self):
        self.assertEqual(self.problems(), [])

    def test_each_thing_that_can_be_wrong(self):
        page = "https://aibytes.io/gists/a/"
        for expected, url, answer in (
                ("answered 404", page, Answer(status=404)),
                ("not the version", "https://aibytes.io/content/gists/a.json", Answer('{"title": "old"}')),
                ("not the version", "https://aibytes.io/content/gists/a.json", Answer("<html>")),
                ("og:title", page, Answer("<title>x</title>")),
                ("og:image is missing", page, Answer("<title>x</title>")),
                ("does not load", self.IMAGE, Answer(status=404)),
                ("does not load", self.IMAGE, Answer(kind="text/html"))):
            with self.subTest(expected, url=url):
                self.assertIn(expected, " ".join(self.problems(live={url: answer})))

    def test_it_waits_for_pages_and_gives_up_in_time(self):
        page, now, slept = "https://aibytes.io/gists/a/", [0], []
        good, bad = self.live[page], Answer(status=404)

        def sleep(seconds):
            slept.append(seconds)
            now[0] += seconds

        def fetch(url):
            return (good if len(slept) >= 2 else bad) if url == page else self.live[url]
        self.assertEqual(cl.wait("a", self.content, 600, sleep=sleep, clock=lambda: now[0], fetch=fetch), [])
        self.assertEqual(len(slept), 2)
        now[0], slept[:] = 0, []
        found = cl.wait("a", self.content, 40, sleep=sleep, clock=lambda: now[0],
                        fetch=lambda url: bad)
        self.assertIn("404", found[0])
        self.assertLessEqual(now[0], 40)

    def test_an_unknown_slug_is_an_error(self):
        with contextlib.redirect_stderr(io.StringIO()) as said:
            self.assertEqual(cl.main(["nope", "--content-root", str(self.content)]), 1)
        self.assertIn("no gist nope", said.getvalue())


if __name__ == "__main__":
    unittest.main()
