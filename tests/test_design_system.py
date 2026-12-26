"""Offline checks on Ledger (packages/design-system): color tokens, the
toolbar, and the app shell the app is built from.

Dark mode is written twice in tokens/token.css: once under [data-theme="dark"]
for an explicit choice, and once under prefers-color-scheme for the OS default.
CSS cannot share one block between a selector and a media query, so the copy is
deliberate - and these tests are what stop the two from drifting apart.
"""

import pathlib
import re
import unittest

REPO_ROOT = pathlib.Path(__file__).resolve().parents[1]
DESIGN_SYSTEM = REPO_ROOT / "packages" / "design-system"
COLORS = DESIGN_SYSTEM / "tokens" / "token.css"
COMPONENTS_CSS = DESIGN_SYSTEM / "components" / "components.css"
STYLES = DESIGN_SYSTEM / "styles.css"
TOOLBAR_JSX = DESIGN_SYSTEM / "components" / "navigation" / "Toolbar.jsx"


def declarations(block):
    """The custom properties and color-scheme a CSS block sets, comments dropped."""
    block = re.sub(r"/\*.*?\*/", "", block, flags=re.S)
    pairs = (decl.split(":", 1) for decl in block.split(";") if ":" in decl)
    return {name.strip(): value.strip() for name, value in pairs}


def block_after(css, selector):
    """The body of the first `selector{...}` rule, without nested braces."""
    match = re.search(re.escape(selector) + r"\s*\{", css)
    if not match:
        raise AssertionError(f"Missing CSS selector: {selector}")
    start = match.end()
    return css[start:css.index("}", start)]


class ColorTokenTests(unittest.TestCase):

    def setUp(self):
        self.css = COLORS.read_text()

    def test_the_os_dark_block_matches_the_explicit_dark_block(self):
        explicit = declarations(block_after(self.css, '[data-theme="dark"]'))
        media = self.css[self.css.index("@media (prefers-color-scheme: dark)"):]
        system = declarations(block_after(media, ':root:not([data-theme="light"])'))
        self.assertEqual(system, explicit)

    def test_dark_overrides_every_light_color(self):
        light = declarations(block_after(self.css, ':root,[data-theme="light"]'))
        dark = declarations(block_after(self.css, '[data-theme="dark"]'))
        # --focus-ring is var(--accent), so it follows the theme by itself.
        self.assertEqual(set(light) - {"--focus-ring"}, set(dark))

    def test_an_explicit_light_choice_beats_a_dark_os(self):
        # The OS block must skip a root that asked for light, and the light
        # values must also apply to a nested [data-theme="light"] wrapper.
        self.assertIn(':root:not([data-theme="light"])', self.css)
        self.assertIn(':root,[data-theme="light"]', self.css)


def _luminance(hex_colour):
    rgb = [int(hex_colour[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    lin = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


def contrast(a, b):
    hi, lo = sorted((_luminance(a), _luminance(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


class ChromeTokenTests(unittest.TestCase):
    """--chrome is the frame round the one sheet (AIB-173i, B2): the header and
    the rail sit on it. It is in all three palette blocks, and text on it reads
    as well as on the page."""

    def setUp(self):
        self.css = COLORS.read_text()
        media = self.css[self.css.index("@media (prefers-color-scheme: dark)"):]
        self.blocks = {
            "light": declarations(block_after(self.css, ':root,[data-theme="light"]')),
            "dark": declarations(block_after(self.css, '[data-theme="dark"]')),
            "os-dark": declarations(block_after(media, ':root:not([data-theme="light"])')),
        }

    def test_it_is_in_the_light_dark_and_os_dark_blocks(self):
        self.assertEqual(self.blocks["light"]["--chrome"], "#e9edf5")
        self.assertEqual(self.blocks["dark"]["--chrome"], "#0a0a0c")
        self.assertEqual(self.blocks["os-dark"]["--chrome"], "#0a0a0c")

    def test_text_and_secondary_text_on_it_meet_aa(self):
        for theme in ("light", "dark"):
            block = self.blocks[theme]
            for name in ("--ink", "--muted"):  # --text and --text-2 resolve to these
                with self.subTest(theme=theme, colour=name):
                    ratio = contrast(block[name], block["--chrome"])
                    self.assertGreaterEqual(ratio, 4.5, f"{theme}: {name} on --chrome is {ratio:.2f}:1")


class FramedShellTests(unittest.TestCase):
    """.redesign.is-framed (AIB-173i, B2): the header and rail on --chrome, the
    feed and the panel on one --bg sheet. Every rule is scoped to the class, so
    a shell without it is unchanged."""

    def setUp(self):
        css = re.sub(r"/\*.*?\*/", "", STYLES.read_text(), flags=re.S)
        self.framed = [(sel.strip(), declarations(body)) for sel, body in re.findall(r"([^{}]+)\{([^{}]*)\}", css) if "is-framed" in sel]

    def rule(self, selector):
        found = [d for sel, d in self.framed if selector in (s.strip() for s in sel.split(","))]
        self.assertTrue(found, selector)
        return {k: v for d in found for k, v in d.items()}

    def test_every_framed_selector_needs_the_class(self):
        self.assertTrue(self.framed)
        for sel, _ in self.framed:
            for part in sel.split(","):
                self.assertIn(".redesign.is-framed", part, part)

    def test_the_header_and_rail_take_the_chrome(self):
        self.assertEqual(self.rule(".redesign.is-framed")["background"], "var(--chrome)")
        self.assertEqual(self.rule(".redesign.is-framed .masthead")["background"], "var(--chrome)")

    def test_the_sheet_is_the_page_tone_with_rounded_top_corners_12px_in(self):
        sheet = self.rule(".redesign.is-framed::before")
        self.assertEqual(sheet["background"], "var(--bg)")
        self.assertEqual(sheet["border-radius"], "14px 14px 0 0")
        self.assertEqual(self.rule(".redesign.is-framed")["--frame-gap"], "12px")
        self.assertEqual(sheet["right"], "var(--frame-gap)")

    def test_a_hairline_parts_the_feed_and_the_panel(self):
        self.assertIn("var(--line)", self.rule(".redesign.is-framed .gist-panel")["border-left"])

    def test_the_feed_column_is_at_most_760px(self):
        self.assertEqual(self.rule(".redesign.is-framed .feed")["max-width"], "760px")

    def test_the_active_category_takes_the_sheet_tone(self):
        self.assertEqual(self.rule(".redesign.is-framed .sidebar .category.active")["background"], "var(--bg)")


class SegmentedControlTests(unittest.TestCase):
    """Ranked | Grouped and grid | list sit in .ldg-seg, which clips its children."""

    def test_the_focus_ring_is_drawn_inside_so_overflow_cannot_clip_it(self):
        css = COMPONENTS_CSS.read_text()
        self.assertIn("overflow:hidden", block_after(css, ".ldg-seg"))
        self.assertIn(
            ".ldg-seg__btn:focus-visible,.ldg-seg .ldg-iconbtn:focus-visible"
            "{outline-offset:calc(-1 * var(--focus-w))}", css)



class ToolbarTests(unittest.TestCase):
    """The app toolbar pins with CSS sticky, under the masthead, at its column's width.

    It used to dock with a scroll listener and position:fixed, which painted over
    the masthead and came out 40px narrower than the column (PR #43 review)."""

    def setUp(self):
        self.css = STYLES.read_text()

    def test_the_slot_sticks_at_the_masthead_height(self):
        rule = declarations(block_after(self.css, "  .redesign .toolbar-slot"))
        self.assertEqual(rule["position"], "sticky")
        self.assertEqual(rule["top"], "var(--redesign-top)")

    def test_it_stacks_under_the_masthead(self):
        slot = int(declarations(block_after(self.css, "  .redesign .toolbar-slot"))["z-index"])
        masthead = int(declarations(block_after(self.css, "\n.masthead"))["z-index"])
        self.assertLess(slot, masthead)

    def test_the_masthead_is_as_tall_as_the_offset(self):
        header = declarations(COLORS.read_text())["--redesign-header"]
        self.assertEqual(declarations(block_after(self.css, "\n.masthead"))["height"], header)

    def test_a_narrow_feed_wraps_it_to_two_rows(self):
        # AIB-173i: with the gist panel open the feed can be narrow on a wide
        # screen; the toolbar wraps (count and date, then order and search)
        # instead of clipping the date. Phones keep their own layout.
        start = self.css.index("@media (min-width: 761px) {\n  .redesign .toolbar-slot {")
        slot = declarations(block_after(self.css[start:], ".redesign .toolbar-slot"))
        self.assertEqual(slot["container"], "ldg-toolbar / inline-size")
        start = self.css.index("@container ldg-toolbar (max-width: 640px)")
        narrow = self.css[start:self.css.index("\n  }\n}", start)]
        self.assertIn("flex-wrap: wrap", narrow)
        order = {sel.strip(): int(re.search(r"order:\s*(\d+)", body).group(1))
                 for sel, body in re.findall(r"(\.toolbar[^{]*)\{([^}]*order:[^}]*)\}", narrow)}
        self.assertLess(order[".toolbar-count"], order[".toolbar > .date-wrap"])
        self.assertLess(order[".toolbar > .date-wrap"], order[".toolbar::after"])
        self.assertLess(order[".toolbar::after"], order[".toolbar .feed-modes"])
        self.assertLess(order[".toolbar .feed-modes"], order[".toolbar .search"])
        self.assertIn("flex-basis: 100%", narrow)

    def test_the_container_is_set_only_where_the_wrap_applies_and_lifts_the_popovers(self):
        # PR #93 review, 5: container-type can apply layout containment, which
        # makes the slot a stacking context; the date calendar and the filter
        # panel hang from it, so it must sit above the (position:relative) cards.
        # Phones never wrap by the container, so they do not get it.
        self.assertNotIn("container", declarations(block_after(self.css, "\n.redesign .toolbar-slot")))
        start = self.css.index("@media (min-width: 761px) {\n  .redesign .toolbar-slot {")
        slot = declarations(block_after(self.css[start:], ".redesign .toolbar-slot"))
        self.assertGreater(int(slot["z-index"]), 0)
        self.assertEqual(slot["z-index"], declarations(block_after(self.css, "  .redesign .toolbar-slot"))["z-index"])

    def test_nothing_docks_it_from_javascript(self):
        jsx = TOOLBAR_JSX.read_text()
        self.assertNotIn("toolbar--docked", self.css + jsx)
        self.assertNotIn("addEventListener('scroll'", jsx)



def rules(css, *selectors):
    """(selector, declarations) for every innermost rule whose selector is one of `selectors`, media queries included."""
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    return [(sel.strip(), declarations(body)) for sel, body in re.findall(r"([^{}]+)\{([^{}]*)\}", css) if sel.strip() in selectors]


class TopOffsetTests(unittest.TestCase):
    """Everything that clears the top bar clears the masthead plus a sticky save banner (AIB-75v).

    --redesign-header stays the masthead's height; the sticky SaveBanner writes its
    own height to --redesign-banner while it is mounted, and --redesign-top is the sum."""

    def setUp(self):
        self.css = STYLES.read_text()
        self.components = COMPONENTS_CSS.read_text()

    def test_the_top_is_the_masthead_plus_the_banner(self):
        tokens = declarations(COLORS.read_text())
        self.assertEqual(tokens["--redesign-top"], "calc(var(--redesign-header) + var(--redesign-banner, 0px))")

    def test_the_rail_drawer_and_backdrop_clear_the_top(self):
        for selectors in ((".sidebar",), (".sidebar-backdrop", ".sidebar-backdrop:not([hidden])")):
            found = [(sel, rule) for sel, rule in rules(self.css, *selectors) if {"top", "inset", "height"} & rule.keys()]
            self.assertTrue(found, selectors)
            for sel, rule in found:
                with self.subTest(sel):
                    for prop in ("top", "inset", "height") & rule.keys():
                        value = rule[prop]
                        self.assertNotIn("52px", value)
                        if prop in ("top", "inset") or "100dvh" in value:
                            self.assertIn("var(--redesign-top)", value)

    def test_the_sticky_banner_sits_under_the_masthead(self):
        rule = dict(rules(self.components, ".ldg-banner--sticky"))[".ldg-banner--sticky"]
        self.assertEqual(rule["position"], "sticky")
        self.assertEqual(rule["top"], "var(--redesign-header)")

    def test_it_stacks_masthead_banner_rail_toolbar(self):
        masthead = int(declarations(block_after(self.css, "\n.masthead"))["z-index"])
        banner = int(dict(rules(self.components, ".ldg-banner--sticky"))[".ldg-banner--sticky"]["z-index"])
        rail = max(int(r["z-index"]) for _, r in rules(self.css, ".sidebar") if "z-index" in r)
        toolbar = int(declarations(block_after(self.css, "  .redesign .toolbar-slot"))["z-index"])
        self.assertGreater(masthead, banner)
        self.assertGreater(banner, rail)
        self.assertGreater(rail, toolbar)


def rules_including(css, selector):
    """Declarations of every innermost rule whose comma-separated selector list includes `selector`."""
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    return [declarations(body) for sels, body in re.findall(r"([^{}]+)\{([^{}]*)\}", css)
            if selector in (s.strip() for s in sels.split(","))]


class ProseLinkTests(unittest.TestCase):
    """Links in running text show without hover (AIB-75v, WCAG 1.4.1).

    The base `a` rule inherits the text colour with no underline, which suits
    nav, card, row and button links but hides a link inside a sentence. Links in
    a paragraph of the app's main column, or anywhere under `.ldg-prose`, take
    `--link` and an underline; hover thickens it. The base rule is unchanged.

    A link drawn as a button (`.ldg-btn`) is left out, or its label takes the
    link colour and disappears into the button on hover (AIB-174d)."""

    NOT_A_BUTTON = ":where(:not(.ldg-btn))"

    def setUp(self):
        self.css = STYLES.read_text()

    def test_prose_links_are_coloured_and_underlined_at_rest(self):
        for selector in (".app-main p a" + self.NOT_A_BUTTON, ".ldg-prose a" + self.NOT_A_BUTTON):
            with self.subTest(selector):
                found = rules_including(self.css, selector)
                self.assertTrue(found, selector)
                rule = {k: v for r in found for k, v in r.items()}
                self.assertEqual(rule["color"], "var(--link)")
                self.assertEqual(rule["text-decoration-line"], "underline")

    def test_hover_thickens_the_underline(self):
        for selector in (".app-main p a" + self.NOT_A_BUTTON + ":hover", ".ldg-prose a" + self.NOT_A_BUTTON + ":hover"):
            with self.subTest(selector):
                found = rules_including(self.css, selector)
                self.assertTrue(found, selector)
                self.assertIn("text-decoration-thickness", found[0])

    def test_no_prose_rule_reaches_a_link_drawn_as_a_button(self):
        for selector in (".app-main p a", ".ldg-prose a", ".app-main p a:hover", ".ldg-prose a:hover"):
            with self.subTest(selector):
                self.assertEqual(rules_including(self.css, selector), [])

    def test_the_base_link_rule_is_unchanged(self):
        base = rules_including(self.css, "a")
        self.assertTrue(base)
        self.assertEqual(base[0]["color"], "inherit")
        self.assertEqual(base[0]["text-decoration"], "none")


class SavesKitTests(unittest.TestCase):
    """UI kit screens 12-14 show the saves and sign-in states (AIB-75v)."""

    KIT = DESIGN_SYSTEM / "ui_kits" / "aibytes-app"
    SCREENS = {
        "12-saves-signed-out.html": ("saved0",),
        "13-signed-in-menu.html": ("signedIn0", "accountOpen0"),
        "14-mobile-banner.html": ("saved0", "menuOpen0"),
    }

    def test_each_screen_is_a_seeded_kit_page(self):
        for name, props in self.SCREENS.items():
            with self.subTest(name):
                html = (self.KIT / name).read_text()
                self.assertTrue(html.startswith("<!-- @dsCard "), "the card marker must be the first line")
                self.assertIn('src="App.jsx"', html)
                for prop in props:
                    self.assertIn(prop, html)

    def test_the_kit_app_wires_the_new_options(self):
        app = (self.KIT / "App.jsx").read_text()
        for needle in ("SaveBanner", "sticky", "onSaved=", "savedCount=", "savedActive=", "onSignIn=", "onSignOut=", 'starPos="visual"', "onToggleSave="):
            self.assertIn(needle, app)

    def test_the_readmes_list_them(self):
        readme = (self.KIT / "README.md").read_text()
        for name in self.SCREENS:
            self.assertIn(name, readme)
        ledger = (DESIGN_SYSTEM / "readme.md").read_text()
        for needle in ("starPos", "--redesign-top", "savedCount", "onSignIn"):
            self.assertIn(needle, ledger)


class NewsletterPromptKitTests(unittest.TestCase):
    """Screen 15 shows the post-signup newsletter prompt (AIB-140p)."""

    KIT = DESIGN_SYSTEM / "ui_kits" / "aibytes-app"
    SCREEN = "15-newsletter-prompt.html"

    def test_the_screen_is_a_seeded_kit_page(self):
        html = (self.KIT / self.SCREEN).read_text()
        self.assertTrue(html.startswith("<!-- @dsCard "), "the card marker must be the first line")
        self.assertIn('src="App.jsx"', html)
        for prop in ("signedIn0", "prompt0"):
            self.assertIn(prop, html)

    def test_the_kit_app_opens_the_sample_from_dialog(self):
        app = (self.KIT / "App.jsx").read_text()
        for needle in ("prompt0", "NewsletterPromptSample", "<Dialog ", "You're successfully signed in.", "Subscribe"):
            self.assertIn(needle, app)

    def test_the_readmes_list_the_screen_and_dialog(self):
        readme = (self.KIT / "README.md").read_text()
        self.assertIn(self.SCREEN, readme)
        self.assertIn("Dialog", readme)
        ledger = (DESIGN_SYSTEM / "readme.md").read_text()
        self.assertIn("15 shows the newsletter prompt", ledger)
        self.assertIn("Dialog", ledger)


class GistKitTests(unittest.TestCase):
    """Screens 16-18 show the gist panel, the gist page and the phone sheet (AIB-145y)."""

    KIT = DESIGN_SYSTEM / "ui_kits" / "aibytes-app"
    SCREENS = {
        "16-gist-panel.html": ("gist0", "signedIn0", "saved0"),
        "17-gist-page.html": ("gistPage0", 'theme0="dark"'),
        "18-gist-sheet-mobile.html": ("gist0",),
    }

    def test_each_screen_is_a_seeded_kit_page(self):
        for name, props in self.SCREENS.items():
            with self.subTest(name):
                html = (self.KIT / name).read_text()
                self.assertTrue(html.startswith("<!-- @dsCard "), "the card marker must be the first line")
                self.assertIn('src="App.jsx"', html)
                self.assertIn('src="gists.js"', html)
                for prop in props:
                    self.assertIn(prop, html)

    def test_the_kit_app_wires_the_gist_components(self):
        app = (self.KIT / "App.jsx").read_text()
        for needle in ("GistPanel", "GistView", "ReactionBar", "SavedNote", "gist0", "gistPage0", "front={hasFront(item)}",
                       "onWidthChange=", "gist-page"):
            self.assertIn(needle, app)

    def test_the_sample_gists_are_in_the_contract_shape(self):
        js = (self.KIT / "gists.js").read_text()
        for needle in ('schema_version: 1', 'kind: "hn"', 'kind: "repo"', 'kind: "launch"', "stats_as_of", "appearances", "links:", "front_page: true"):
            self.assertIn(needle, js)

    def test_the_readmes_list_them(self):
        readme = (self.KIT / "README.md").read_text()
        for name in self.SCREENS:
            self.assertIn(name, readme)
        ledger = (DESIGN_SYSTEM / "readme.md").read_text()
        for needle in ("16–18", "GistPanel", "gists.js"):
            self.assertIn(needle, ledger)

    def test_the_gist_components_are_documented_alongside_their_code(self):
        for name in ("GistView", "GistPanel", "ReactionBar", "SavedNote"):
            for ext in ("jsx", "d.ts", "prompt.md", "test.js"):
                self.assertTrue((DESIGN_SYSTEM / "components" / "content" / f"{name}.{ext}").exists(), f"{name}.{ext}")

    def test_the_gist_styles_use_tokens_only(self):
        css = (DESIGN_SYSTEM / "components" / "components.css").read_text()
        gist = css[css.index("The gist view (AIB-145y)"):css.index("The Chrome extension popup (AIB-76n)")]
        self.assertNotRegex(gist, r"#[0-9a-fA-F]{3,8}\b", "no literal colours in the gist styles")
        self.assertNotRegex(gist, r"box-shadow", "no shadows at rest")


class GistFirstKitTests(unittest.TestCase):
    """Screen 22 shows the gist-first home (AIB-173i): the framed desktop, the phone reader, the popup."""

    KIT = DESIGN_SYSTEM / "ui_kits" / "aibytes-app"
    COMPONENTS = {
        "content": ("ReadTick", "GistNav", "CopyLinkButton", "ShareButton"),
        "reader": ("ReaderBar", "ReaderSlide", "ReaderTabs", "ReaderEnd"),
    }

    def test_the_screen_is_a_seeded_kit_page(self):
        html = (self.KIT / "22-gist-first.html").read_text()
        self.assertTrue(html.startswith("<!-- @dsCard "), "the card marker must be the first line")
        for needle in ('src="GistFirst.jsx"', 'src="gists.js"', "AiBytesGistFirst"):
            self.assertIn(needle, html)

    def test_the_kit_uses_the_new_pieces(self):
        kit = (self.KIT / "GistFirst.jsx").read_text()
        for needle in ("is-framed", "read={!!read[i.id]}", "onMarkUnread=", "nav={<GistNav", "autoFocus={false}", "CopyLinkButton",
                       "ReaderBar", "ReaderSlide", "ReaderTabs", "ReaderEnd", "PopupGistBar onAll=", "copyHref="):
            self.assertIn(needle, kit)

    def test_the_readmes_list_them(self):
        self.assertIn("22-gist-first.html", (self.KIT / "README.md").read_text())
        ledger = (DESIGN_SYSTEM / "readme.md").read_text()
        self.assertIn("### Gist-first (AIB-173i)", ledger)
        for names in self.COMPONENTS.values():
            for name in names:
                self.assertIn(name, ledger)
        for needle in ("--chrome", ".redesign.is-framed", "The open card (A3)", "The toolbar in a narrow feed"):
            self.assertIn(needle, ledger)

    def test_each_new_component_ships_its_contract(self):
        for folder, names in self.COMPONENTS.items():
            for name in names:
                for ext in ("jsx", "d.ts", "prompt.md"):
                    with self.subTest(f"{name}.{ext}"):
                        self.assertTrue((DESIGN_SYSTEM / "components" / folder / f"{name}.{ext}").exists())

    def test_the_preview_and_the_artifact_bundle_the_reader_folder(self):
        self.assertIn('"reader"', (DESIGN_SYSTEM / "scripts" / "preview.mjs").read_text())
        self.assertIn('"reader"', (DESIGN_SYSTEM / "artifact" / "build.mjs").read_text())


class ExtensionKitTests(unittest.TestCase):
    """Screen 19 shows the Chrome extension popup (AIB-76n ledger-extension-ui)."""

    KIT = DESIGN_SYSTEM / "ui_kits" / "aibytes-app"
    EXT = DESIGN_SYSTEM / "components" / "extension"
    SCREENS = {
        "19-extension-popup.html": ("AiBytesPopup", 'src="Popup.jsx"', 'src="gists.js"'),
        "20-extension-onboarding.html": ("AiBytesOnboarding", 'src="Onboarding.jsx"'),
        "21-install-box.html": ("<App promo0 />", 'src="App.jsx"'),
    }
    COMPONENTS = ("PopupHeader", "PopupFooter", "PopupGistBar", "PopupActionBar", "OnboardingStep", "PinAnimation", "ExtensionPromo")

    def test_each_screen_is_a_seeded_kit_page(self):
        for name, needles in self.SCREENS.items():
            with self.subTest(name):
                html = (self.KIT / name).read_text()
                self.assertTrue(html.startswith("<!-- @dsCard "), "the card marker must be the first line")
                for needle in needles:
                    self.assertIn(needle, html)

    def test_the_kit_popup_uses_the_components(self):
        kit = (self.KIT / "Popup.jsx").read_text()
        for needle in (*self.COMPONENTS[:4], "ListRow", "GistView", 'starPos="visual"', "ldg-popup__scroll", "data-theme={theme}", 'theme: "dark"', 'src={"?frame=" + k}'):
            self.assertIn(needle, kit)

    def test_the_kit_onboarding_uses_the_components(self):
        kit = (self.KIT / "Onboarding.jsx").read_text()
        for needle in ("OnboardingStep", "OnboardingStatus", "PinAnimation", 'size="lg"', "ldg-onb", "Continue as", "Use a different account",
                       "You're signed out of aibytes.io and the extension.", "[1280,", "[390,"):
            self.assertIn(needle, kit)

    def test_the_kit_app_puts_the_install_box_in_the_rail(self):
        kit = (self.KIT / "App.jsx").read_text()
        self.assertIn("promo={promo && ExtensionPromo && <ExtensionPromo", kit)
        self.assertIn("props.promo0", kit)

    def test_the_guideline_and_readme_describe_the_popup(self):
        guide = (DESIGN_SYSTEM / "guidelines" / "extending-ledger.md").read_text()
        self.assertIn("## Chrome extension (the popup, AIB-76n)", guide)
        self.assertIn("Later: the new tab (AIB-151m)", guide)
        self.assertNotIn("**no new components**", guide)
        readme = (DESIGN_SYSTEM / "readme.md").read_text()
        for name in self.COMPONENTS + ("ExtensionIcon", "OnboardingStatus"):
            self.assertIn(name, readme)

    def test_the_readme_lists_it(self):
        readme = (self.KIT / "README.md").read_text()
        for name in self.SCREENS:
            self.assertIn(name, readme)

    def test_the_components_are_documented_alongside_their_code(self):
        for name in self.COMPONENTS + ("ExtensionIcon",):
            for ext in ("jsx", "d.ts", "prompt.md"):
                self.assertTrue((self.EXT / f"{name}.{ext}").exists(), f"{name}.{ext}")

    def test_the_preview_bundles_the_extension_folder(self):
        self.assertIn('"extension"', (DESIGN_SYSTEM / "scripts" / "preview.mjs").read_text())

    def test_the_popup_styles_use_tokens_only(self):
        css = (DESIGN_SYSTEM / "components" / "components.css").read_text()
        start = css.index("The Chrome extension popup (AIB-76n)")
        popup = css[start:css.index("The extension's onboarding page on aibytes.io (AIB-76n")]
        self.assertNotRegex(popup, r"#[0-9a-fA-F]{3,8}\b", "no literal colours in the popup styles")
        self.assertNotRegex(popup, r"box-shadow", "no shadows at rest")

    def test_the_onboarding_styles_use_tokens_only(self):
        css = (DESIGN_SYSTEM / "components" / "components.css").read_text()
        onb = css[css.index("The extension's onboarding page on aibytes.io (AIB-76n"):]
        self.assertIn("The extension's install box in aibytes.io's rail (AIB-76n", onb)
        self.assertNotRegex(onb, r"#[0-9a-fA-F]{3,8}\b", "no literal colours")
        shadows = [rule.split("{")[0].strip() for rule in onb.split("\n") if "box-shadow" in rule]
        self.assertEqual(shadows, [".ldg-pinanim__menu"], "only the drawn popover carries a shadow")


class RemovedComponentTests(unittest.TestCase):
    """Header, SideNav, Chip and Footer were replaced by the app shell (AIB-133k)."""

    NAMES = ("Header", "SideNav", "Chip", "Footer")

    def test_they_are_gone(self):
        for name in self.NAMES:
            with self.subTest(name):
                self.assertEqual(list((DESIGN_SYSTEM / "components").rglob(f"{name}.*")), [])

    def test_nothing_still_uses_them(self):
        pattern = re.compile(r"\b(%s)\b[ />,}]|ldg-(chip|header|sidenav|nav__|footer)" % "|".join(self.NAMES))
        roots = [DESIGN_SYSTEM / "components", DESIGN_SYSTEM / "ui_kits", REPO_ROOT / "apps" / "web" / "src"]
        for source in (f for root in roots for f in root.rglob("*") if f.suffix in (".jsx", ".js", ".html", ".css")):
            with self.subTest(source.name):
                self.assertIsNone(pattern.search(source.read_text()))


class AppShellTests(unittest.TestCase):
    """The app is built from Ledger, so Claude Design sees what ships."""

    SHELL = ("AppHeader", "Sidebar", "Toolbar", "FilterPanel", "ActiveFilters")
    APP = REPO_ROOT / "apps" / "web" / "src" / "App.jsx"

    def test_the_app_imports_its_shell_from_ledger(self):
        app = self.APP.read_text()
        for name in self.SHELL:
            with self.subTest(name):
                self.assertIn(f"@aibytes/design-system/components/navigation/{name}.jsx", app)

    def test_the_app_draws_none_of_the_shell_itself(self):
        # The shell's class names belong to Ledger; markup with them in the app
        # is a second copy that Claude Design never sees.
        shell_classes = re.compile(r'className=["{][^>]*(?<![\w-])(masthead|toolbar|sidebar|redesign-filters|active-filters|app-grid|app-rows)(?![\w-])')
        for source in (REPO_ROOT / "apps" / "web" / "src").rglob("*.jsx"):
            with self.subTest(source.name):
                self.assertIsNone(shell_classes.search(source.read_text()))

    def test_each_shell_component_ships_its_contract(self):
        for name in self.SHELL:
            with self.subTest(name):
                base = DESIGN_SYSTEM / "components" / "navigation" / name
                for suffix in (".jsx", ".d.ts", ".prompt.md"):
                    self.assertTrue(base.with_suffix(suffix).exists(), base.with_suffix(suffix))


if __name__ == "__main__":
    unittest.main()
