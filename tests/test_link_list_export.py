"""Tests for the link-list Substack export (generate-newsletter-content).

Offline. The fixture issue is the real link-list template with its tokens
filled, so a template change the converter no longer reads fails here. Gist
slugs come from a temporary content/gists/index.json.
"""

import importlib.util
import json
import pathlib
import subprocess
import sys
import tempfile
import unittest

REPO_ROOT = pathlib.Path(__file__).resolve().parents[1]
SKILL = REPO_ROOT / ".claude" / "skills" / "generate-newsletter-content"
SCRIPT = SKILL / "scripts" / "link_list_export.py"

spec = importlib.util.spec_from_file_location("link_list_export", SCRIPT)
lx = importlib.util.module_from_spec(spec)
spec.loader.exec_module(lx)

PENDING = '<a href="#gist-pending">Summary</a>&nbsp;·&nbsp;'
ROWS = {
    "PICK_ROWS": f'<li><b>Pick one</b> - why. {PENDING}<a href="https://news.example/a">TechCrunch</a></li>',
    "NEWS_ROWS": f'<li><b>Story A</b> - context. {PENDING}<a href="https://news.example/a">TechCrunch</a></li>\n'
                 f'<li><b>Story B</b> - context. {PENDING}<a href="https://news.example/b">TechCrunch</a></li>',
    "ANNOUNCEMENT_ROWS": f'<li><b>OpenAI</b> - a launch. {PENDING}<a href="https://x.com/OpenAI/status/1">X&nbsp;Post</a></li>',
    "X_ROWS": f'<li>A tip. (@someone) {PENDING}<a href="https://x.com/someone/status/2">X&nbsp;Post</a></li>',
    "REPO_ROWS": f'<li><b>o/r</b> - a repo. {PENDING}<a href="https://github.com/o/r">GitHub</a>'
                 '&nbsp;·&nbsp;<a href="https://www.youtube.com/shorts/v">Video</a></li>',
    "LAUNCH_ROWS": f'<li><b>Prod</b> - a tagline. {PENDING}<a href="https://www.producthunt.com/products/prod">Product&nbsp;Hunt</a></li>',
    "HN_ROWS": f'<li><b>Thread</b> - why. {PENDING}<a href="https://news.ycombinator.com/item?id=9">HN&nbsp;Thread</a></li>',
}
SLUGS = {
    "https://news.example/a": "tc-story-a", "https://news.example/b": "tc-story-b",
    "https://x.com/OpenAI/status/1": "x-openai-launch", "https://x.com/someone/status/2": "x-someone-tip",
    "https://github.com/o/r": "gh-o-r", "https://www.producthunt.com/products/prod": "ph-prod",
    "https://news.ycombinator.com/item?id=9": "hn-thread",
}


def issue_html(**override):
    fill = {"EMAIL_SUBJECT": "🔓 A title", "EMAIL_DESCRIPTION": "Plus a description.", "ISSUE_NUM": "23",
            "DATE_ISO": "2026-12-21", "DATE_LABEL": "Dec 21, 2026", "INTRO_HOOK": "The hook.",
            "INTRO_STORYLINE_LEAD": "The lead.", "INTRO_STORYLINE": "The storyline.", "TOC_ROWS": "",
            "FRONTIER_LOGO": "openai", **ROWS, **override}
    text = (SKILL / "assets" / "link-list-template.html").read_text(encoding="utf-8")
    for key, value in fill.items():
        text = text.replace("{{" + key + "}}", value)
    return text


def content_root(tmp, slugs=SLUGS):
    gists = pathlib.Path(tmp) / "gists"
    gists.mkdir(parents=True)
    index = {"schema_version": 1, "gists": [{"slug": s, "source_key": lx.source_key(u)} for u, s in slugs.items()]}
    (gists / "index.json").write_text(json.dumps(index), encoding="utf-8")
    launch(gists, "ph-prod", "Prod", "issue-23")
    return tmp


def launch(gists, slug, title, issue):
    """A launch's gist file: a Product Hunt row is matched to its issue and name."""
    (gists / f"{slug}.json").write_text(json.dumps(
        {"title": title, "appearances": [{"item_id": "x", "issue_slug": issue}]}))


class ConvertTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = content_root(self.tmp.name)
        self.result = lx.convert(issue_html(), self.root)
        self.body = self.result["body"]

    def tearDown(self):
        self.tmp.cleanup()

    def test_title_subtitle_and_number_come_from_the_page(self):
        self.assertEqual((self.result["title"], self.result["subtitle"], self.result["num"]),
                         ("🔓 A title", "Plus a description.", 23))

    def test_page_chrome_and_comments_stay_out_of_the_body(self):
        for gone in ("<h1>", 'class="sub"', 'class="meta"', "<!--", "{{", "<img", "#gist-pending"):
            self.assertNotIn(gone, self.body)
        self.assertTrue(self.body.startswith("<p>The hook.</p>"))

    def test_summary_links_go_to_the_gist_with_utm_tags(self):
        self.assertIn('<a href="https://aibytes.io/gists/tc-story-b?utm_source=newsletter&amp;utm_medium=email'
                      '&amp;utm_campaign=issue-23">Summary</a>', self.body)
        self.assertEqual(self.body.count(">Summary</a>"), self.body.count("aibytes.io/gists/"))
        self.assertEqual(self.result["missing"], [])

    def test_source_links_stay_clean(self):
        self.assertIn('<a href="https://news.example/a">TechCrunch</a>', self.body)
        self.assertIn('<a href="https://www.youtube.com/shorts/v">Video</a>', self.body)

    def test_logo_headers_become_emoji_headers(self):
        for header in ("⭐ My picks this week", "📰 AI News", "🏛️ Frontier Labs", "𝕏 Worth Reading on X",
                       "🐙 GitHub Projects", "🚀 New AI Products", "🧵 Hacker News"):
            self.assertIn(f"<h2>{header}</h2>", self.body)

    def test_counts_are_rows_per_section(self):
        self.assertEqual(self.result["counts"]["📰 AI News"], 2)
        self.assertEqual(sum(self.result["counts"].values()), 8)

    def test_sign_off_closes_the_body(self):
        self.assertTrue(self.body.rstrip().endswith("</p>"))
        self.assertIn("<hr>\n<p>Made for builders", self.body)


class SharedLaunchPageTests(unittest.TestCase):
    """AIB-180j: launches of one product share a page; the issue picks the gist."""

    PAGE = "https://www.producthunt.com/products/prod"

    def convert(self, gists, **override):
        with tempfile.TemporaryDirectory() as tmp:
            content_root(tmp)
            folder = pathlib.Path(tmp) / "gists"
            index = json.loads((folder / "index.json").read_text())
            launch(folder, "ph-prod", "Prod", "issue-22")  # the page's own key, on an older launch
            for slug, title, issue in gists:
                index["gists"].append({"slug": slug, "source_key": f"{lx.source_key(self.PAGE)}#{len(slug)}"})
                launch(folder, slug, title, issue)
            (folder / "index.json").write_text(json.dumps(index))
            self.result = lx.convert(issue_html(**override), tmp)
            return self.result["body"]

    def rows(self, *names):
        row = '<li><b>{}</b> - a tagline. ' + PENDING + f'<a href="{self.PAGE}">Product&nbsp;Hunt</a></li>'
        return "\n".join(row.format(name) for name in names)

    def test_the_launch_in_this_issue_wins_over_the_page(self):
        body = self.convert([("ph-prod-two", "Prod", "issue-23"), ("ph-prod-later", "Prod", "issue-24")])
        self.assertIn("/gists/ph-prod-two?", body)
        self.assertNotIn("/gists/ph-prod?", body)

    def test_two_launches_in_one_issue_are_told_apart_by_name(self):
        body = self.convert([("ph-prod-a", "Prod Alpha", "issue-23"), ("ph-prod-be", "Prod Beta", "issue-23")],
                            LAUNCH_ROWS=self.rows("Prod Beta", "Prod Alpha"))
        self.assertLess(body.index("/gists/ph-prod-be?"), body.index("/gists/ph-prod-a?"))

    def test_a_launch_that_failed_stays_pending_and_is_reported(self):
        # The page's plain key is still there, on an older launch's gist.
        for published, pending in ([], 2), ([("ph-prod-a", "Prod Alpha", "issue-23")], 1):
            with self.subTest(published=len(published)):
                body = self.convert(published, LAUNCH_ROWS=self.rows("Prod Alpha", "Prod Beta"))
                self.assertEqual(body.count("/gists/ph-prod-a?"), len(published))
                self.assertNotIn("/gists/ph-prod?", body)
                self.assertEqual((body.count("#gist-pending"), len(self.result["missing"])), (pending, pending))
                self.assertIn("Prod Beta", self.result["missing"][-1])

    def test_a_name_in_the_tagline_is_not_a_match(self):
        row = self.rows("Prod Beta").replace("a tagline", "what Prod Alpha should have been")
        self.assertNotIn("/gists/", self.convert([("ph-prod-a", "Prod Alpha", "issue-23")], LAUNCH_ROWS=row)
                         .split("New AI Products")[1].split("<h2>")[0])


class EdgeTests(unittest.TestCase):
    def test_a_row_without_a_gist_keeps_its_link_and_is_reported(self):
        with tempfile.TemporaryDirectory() as tmp:
            slugs = {u: s for u, s in SLUGS.items() if "producthunt" not in u}
            result = lx.convert(issue_html(), content_root(tmp, slugs))
        self.assertEqual(len(result["missing"]), 1)
        self.assertIn('<a href="#gist-pending">Summary</a>', result["body"])

    def test_unfilled_tokens_are_refused(self):
        with tempfile.TemporaryDirectory() as tmp, self.assertRaises(ValueError):
            lx.convert(issue_html().replace("The hook.", "{{INTRO_HOOK}}"), content_root(tmp))

    def test_a_logo_header_with_no_emoji_is_refused(self):
        page = issue_html().replace("Hacker News</h2>", "Elsewhere</h2>")
        with tempfile.TemporaryDirectory() as tmp, self.assertRaises(ValueError):
            lx.convert(page, content_root(tmp))

    def test_the_cli_writes_the_export_page(self):
        with tempfile.TemporaryDirectory() as tmp:
            issue = pathlib.Path(tmp) / "aiBytes-issue-23.html"
            issue.write_text(issue_html(), encoding="utf-8")
            run = subprocess.run([sys.executable, SCRIPT, "--issue", issue, "--content-root", content_root(tmp + "/c")],
                                 capture_output=True, text=True)
            self.assertEqual(run.returncode, 0, run.stderr)
            page = (pathlib.Path(tmp) / "aiBytes-substack-export-issue-23.html").read_text(encoding="utf-8")
        self.assertIn("🔓 A title", page)
        self.assertIn("<h2>🧵 Hacker News</h2>", page)


if __name__ == "__main__":
    unittest.main()
