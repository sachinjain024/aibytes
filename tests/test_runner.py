"""Tests for the daily runner (packages/runner).

The runner exists to make failure loud, so these tests are mostly about
failure. Three things have to hold, and each of them is a way a silent miss
happens in production:

- **Claude's exit code is not the gate.** `claude -p` exits 0 whenever the
  model finishes its turn, so a session that never wrote the file must still
  fail the run.
- **Nothing escapes unreported.** Every step failure, and any unexpected
  exception, has to reach the notifier and produce a non-zero exit.
- **A broken notifier never fails a good edition.** Slack being down is not a
  reason to throw away an edition that built and validated.

The end-to-end test drives the real argv construction against stub executables,
because that is where the breakable details live: flag names, and whether the
prompt actually tells Claude where to write. Nothing here touches the network
or the real Slack webhook.
"""

import http.server
import json
import os
import pathlib
import shutil
import socketserver
import subprocess
import sys
import tempfile
import threading
import unittest
from unittest import mock

REPO_ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "packages" / "runner"))

from aibytes_runner import cli, notify, watchdog  # noqa: E402

DATE = "2026-08-31"


# --------------------------------------------------------------------------
# Helpers
# --------------------------------------------------------------------------

def context(tmp, **overrides):
    """A Context built the way main() builds one, pointed at a temp tree."""
    argv = [
        "--date", DATE,
        "--repo", str(tmp),
        "--data-root", str(tmp / "newsletter" / "data"),
        "--content-root", str(tmp / "content"),
        "--python", sys.executable,
        "--quiet",
    ]
    for flag, value in overrides.items():
        argv.append(f"--{flag.replace('_', '-')}")
        if value is not None:
            argv.append(str(value))
    args = cli.build_parser().parse_args(argv)
    return cli.Context(args)


class Recorder:
    """Stands in for notify.send and remembers what would have gone out."""

    def __init__(self, result=True):
        self.messages = []
        self.result = result

    def __call__(self, text, **kwargs):
        self.messages.append(text)
        return self.result

    @property
    def only(self):
        assert len(self.messages) == 1, self.messages
        return self.messages[0]


class SlackStub(http.server.BaseHTTPRequestHandler):
    """A local stand-in for hooks.slack.com. status is set per test."""

    status = 200
    received = []

    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        SlackStub.received.append(json.loads(self.rfile.read(length)))
        self.send_response(SlackStub.status)
        self.end_headers()
        self.wfile.write(b"ok")

    def log_message(self, *args):
        pass


class QuietServer(http.server.HTTPServer):
    """HTTPServer without the reverse DNS lookup.

    `HTTPServer.server_bind` calls `socket.getfqdn()`, which on a machine with
    no reverse record for its own address stalls for tens of seconds - per
    test. Nothing here needs the resolved name.
    """

    def server_bind(self):
        socketserver.TCPServer.server_bind(self)
        self.server_name = "127.0.0.1"
        self.server_port = self.server_address[1]


# --------------------------------------------------------------------------
# notify: reading the webhook
# --------------------------------------------------------------------------

class EnvFileTest(unittest.TestCase):
    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)
        self.env = self.tmp / ".env"

    def test_parses_and_ignores_noise(self):
        self.env.write_text(
            "# a comment\n"
            "\n"
            "PH_API_KEY=abc\n"
            'AIBYTES_SLACK_WEBHOOK="https://example.test/hook"\n'
            "not a pair\n"
        )
        values = notify.read_env_file(self.env)
        self.assertEqual(values["PH_API_KEY"], "abc")
        self.assertEqual(values["AIBYTES_SLACK_WEBHOOK"], "https://example.test/hook")

    def test_missing_file_is_not_an_error(self):
        # An unset webhook is a supported configuration, not a crash.
        self.assertEqual(notify.read_env_file(self.tmp / "nope"), {})

    def test_environment_wins_over_env_file(self):
        self.env.write_text("AIBYTES_SLACK_WEBHOOK=https://from-file.test\n")
        with mock.patch.dict(os.environ,
                             {notify.ENV_VAR: "https://from-env.test"}):
            self.assertEqual(notify.webhook(self.env), "https://from-env.test")

    def test_falls_back_to_the_env_file(self):
        self.env.write_text("AIBYTES_SLACK_WEBHOOK=https://from-file.test\n")
        with mock.patch.dict(os.environ, {}, clear=True):
            self.assertEqual(notify.webhook(self.env), "https://from-file.test")

    def test_no_webhook_anywhere_is_none(self):
        with mock.patch.dict(os.environ, {}, clear=True):
            self.assertIsNone(notify.webhook(self.tmp / "nope"))


# --------------------------------------------------------------------------
# notify: sending
# --------------------------------------------------------------------------

class SendTest(unittest.TestCase):
    def setUp(self):
        SlackStub.received = []
        SlackStub.status = 200
        self.server = QuietServer(("127.0.0.1", 0), SlackStub)
        thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        thread.start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)
        self.url = "http://127.0.0.1:%d/hook" % self.server.server_address[1]

    def test_posts_the_message(self):
        self.assertTrue(notify.send("hello", url=self.url))
        self.assertEqual(SlackStub.received, [{"text": "hello"}])

    def test_a_slack_error_returns_false_without_raising(self):
        SlackStub.status = 500
        with mock.patch("sys.stderr"):
            self.assertFalse(notify.send("hello", url=self.url))

    def test_an_unreachable_webhook_returns_false_without_raising(self):
        # The point of the whole module: Slack being down must never become an
        # exception in the middle of a good run.
        with mock.patch("sys.stderr"):
            self.assertFalse(notify.send("hello", url="http://127.0.0.1:1/nope"))

    def test_no_webhook_configured_returns_false_without_raising(self):
        with mock.patch.dict(os.environ, {}, clear=True), mock.patch("sys.stderr"):
            self.assertFalse(notify.send("hello", env_file="/nonexistent/.env"))

    def test_a_long_message_is_clipped_to_something_slack_accepts(self):
        self.assertTrue(notify.send("x" * 50000, url=self.url))
        self.assertLessEqual(len(SlackStub.received[0]["text"]), notify.MAX_CHARS)


class MessageTest(unittest.TestCase):
    def test_success_carries_the_date_and_the_counts(self):
        text = notify.published(DATE, {"Launches": 5, "News": 3}, "abc1234",
                                f"logs/{DATE}.log")
        self.assertIn(DATE, text)
        self.assertIn("8 item", text)
        self.assertIn("abc1234", text)

    def test_failure_carries_the_step_and_the_rerun_command(self):
        text = notify.failed(DATE, "build", "exited 1", "traceback",
                             f"logs/{DATE}.log", f"run.py --date {DATE}")
        self.assertIn("build", text)
        self.assertIn("traceback", text)
        # Actionable from a phone is the whole point.
        self.assertIn(f"run.py --date {DATE}", text)

    def test_a_partial_fetch_rides_along_on_the_success_message(self):
        # One message per run: a partial fetch still published an edition, and
        # two messages for one run trains you to ignore both.
        text = notify.published(DATE, {"News": 3}, "abc1234", "logs/x.log",
                                ["fetch: producthunt"])
        self.assertIn("published", text)
        self.assertIn("producthunt", text)

    def test_the_watchdog_message_says_the_job_may_never_have_run(self):
        text = notify.missing(DATE, "content/editions/x.json", "logs/x.log")
        self.assertIn(DATE, text)
        self.assertIn("did not run", text)


# --------------------------------------------------------------------------
# The watchdog
# --------------------------------------------------------------------------

class GistsMessageTest(unittest.TestCase):
    def test_a_clean_gists_line_rides_on_the_success_message(self):
        text = notify.published(DATE, {"HN": 1}, "abc", "logs/x.log",
                                gists="19 new (4 brief), 9 updated, 0 failed")
        self.assertIn("Gists: 19 new (4 brief), 9 updated, 0 failed", text)
        self.assertNotIn("see run log", text)

    def test_failures_point_at_the_log(self):
        for line in ("19 new (4 brief), 9 updated, 2 failed",
                     "19 new (4 brief), 9 updated, 10 failed",
                     "19 new (0 brief), 0 updated, 0 failed, 3 not written"):
            with self.subTest(line=line):
                self.assertIn(f"Gists: {line} (see run log)",
                              notify.published(DATE, {}, "", "l", gists=line))

    def test_no_gists_no_line(self):
        self.assertNotIn("Gists", notify.published(DATE, {"HN": 1}, "", "l"))


class WatchdogTest(unittest.TestCase):
    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)
        self.content = self.tmp / "content"
        (self.content / "editions").mkdir(parents=True)

    def publish(self, counts=None, date=DATE, listed=True):
        (self.content / "editions" / f"{date}.json").write_text(json.dumps({
            "date": date, "counts": counts if counts is not None else {"News": 4},
        }))
        (self.content / "index.json").write_text(json.dumps({
            "editions": [{"date": date}] if listed else [],
        }))

    def test_a_published_edition_has_no_problems(self):
        self.publish()
        self.assertEqual(watchdog.problems(self.content, DATE), [])

    def test_a_missing_edition_is_reported(self):
        (self.content / "index.json").write_text('{"editions": []}')
        found = watchdog.problems(self.content, DATE)
        self.assertTrue(any("does not exist" in p for p in found))

    def test_an_edition_missing_from_the_index_is_reported(self):
        self.publish(listed=False)
        found = watchdog.problems(self.content, DATE)
        self.assertTrue(any("does not list" in p for p in found))

    def test_an_empty_edition_is_reported(self):
        self.publish(counts={"News": 0})
        found = watchdog.problems(self.content, DATE)
        self.assertTrue(any("no items" in p for p in found))

    def test_a_mismatched_date_is_reported(self):
        self.publish(date=DATE)
        found = watchdog.problems(self.content, "2026-09-01")
        self.assertTrue(any("does not exist" in p for p in found))

    def test_unreadable_json_is_reported_rather_than_raised(self):
        (self.content / "editions" / f"{DATE}.json").write_text("{not json")
        found = watchdog.problems(self.content, DATE)
        self.assertTrue(any("not valid JSON" in p for p in found))

    def test_main_exits_non_zero_and_notifies_when_the_edition_is_missing(self):
        (self.content / "index.json").write_text('{"editions": []}')
        recorder = Recorder()
        with mock.patch.object(notify, "send", recorder), mock.patch("sys.stderr"):
            code = watchdog.main(["--date", DATE,
                                  "--content-root", str(self.content)])
        self.assertEqual(code, 1)
        self.assertIn(DATE, recorder.only)


# --------------------------------------------------------------------------
# Running steps
# --------------------------------------------------------------------------

class RunCommandTest(unittest.TestCase):
    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)
        self.ctx = context(self.tmp)
        self.ctx.log = cli.Log(self.tmp / "run.log", echo=False)
        self.addCleanup(self.ctx.log.close)

    def test_a_non_zero_exit_names_the_step(self):
        with self.assertRaises(cli.StepError) as caught:
            cli.run_command(self.ctx, "build", [sys.executable, "-c", "raise SystemExit(3)"])
        self.assertEqual(caught.exception.step, "build")
        self.assertIn("exited 3", caught.exception.detail)

    def test_a_missing_executable_is_a_step_failure_not_a_traceback(self):
        with self.assertRaises(cli.StepError) as caught:
            cli.run_command(self.ctx, "fetch", ["/nonexistent/binary"])
        self.assertIn("not found", caught.exception.detail)

    def test_a_hung_step_times_out(self):
        with self.assertRaises(cli.StepError) as caught:
            cli.run_command(self.ctx, "fetch",
                            [sys.executable, "-c", "import time; time.sleep(5)"],
                            timeout=1)
        self.assertIn("timed out", caught.exception.detail)

    def test_both_streams_reach_the_log(self):
        cli.run_command(self.ctx, "draft", [
            sys.executable, "-c",
            "import sys; print('out'); print('err', file=sys.stderr)"])
        self.assertIn("out", self.ctx.log.tail())
        self.assertIn("err", self.ctx.log.tail())


class SummariesGateTest(unittest.TestCase):
    """Claude's exit code is not the gate; the file it wrote is."""

    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)
        self.ctx = context(self.tmp)
        self.ctx.log = cli.Log(self.tmp / "run.log", echo=False)
        self.addCleanup(self.ctx.log.close)
        pathlib.Path(self.ctx.summaries).parent.mkdir(parents=True, exist_ok=True)

    def write(self, text):
        pathlib.Path(self.ctx.summaries).write_text(text)

    def test_a_session_that_wrote_nothing_fails_the_run(self):
        with self.assertRaises(cli.StepError) as caught:
            cli._check_summaries(self.ctx)
        self.assertIn("without writing", caught.exception.detail)

    def test_unparseable_summaries_fail_the_run(self):
        self.write("{not json")
        with self.assertRaises(cli.StepError):
            cli._check_summaries(self.ctx)

    def test_an_empty_summaries_file_fails_the_run(self):
        self.write(json.dumps({"date": DATE, "items": {}}))
        with self.assertRaises(cli.StepError) as caught:
            cli._check_summaries(self.ctx)
        self.assertIn("no items", caught.exception.detail)

    def test_a_written_file_passes(self):
        self.write(json.dumps({"date": DATE, "items": {
            "ph-x": {"summary": "s", "tags": ["Launch"]}}}))
        cli._check_summaries(self.ctx)  # does not raise

    def test_claude_reporting_an_error_fails_the_run(self):
        with self.assertRaises(cli.StepError):
            cli._report_claude(self.ctx, json.dumps(
                {"is_error": True, "result": "hit the turn limit"}))

    def test_an_unexpected_result_shape_is_tolerated(self):
        # The summaries file is the thing that matters; an unfamiliar result
        # envelope must not fail an otherwise-good run.
        cli._report_claude(self.ctx, "not json at all")
        cli._report_claude(self.ctx, json.dumps(["unexpected"]))


# --------------------------------------------------------------------------
# The run as a whole
# --------------------------------------------------------------------------

class RunTest(unittest.TestCase):
    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)
        self.ctx = context(self.tmp)
        self.recorder = Recorder()
        patch = mock.patch.object(notify, "send", self.recorder)
        patch.start()
        self.addCleanup(patch.stop)

    def test_a_clean_run_reports_the_edition(self):
        self.ctx.counts = {}

        def ok(ctx):
            ctx.counts = {"News": 2}
            ctx.sha = "abc1234"

        with mock.patch.object(cli, "STEPS", (("build", ok),)):
            self.assertEqual(cli.run(self.ctx), 0)
        self.assertIn("published", self.recorder.only)
        self.assertIn("abc1234", self.recorder.only)

    def test_a_failing_step_exits_non_zero_and_names_the_step(self):
        def boom(ctx):
            raise cli.StepError("validate", "content/ is not valid")

        with mock.patch.object(cli, "STEPS", (("validate", boom),)):
            self.assertEqual(cli.run(self.ctx), 1)
        self.assertIn("validate", self.recorder.only)
        self.assertIn("failed", self.recorder.only)

    def test_an_unexpected_exception_is_still_reported(self):
        # A traceback with no Slack message is the exact silent failure the
        # runner exists to prevent.
        def boom(ctx):
            raise ZeroDivisionError("surprise")

        with mock.patch.object(cli, "STEPS", (("draft", boom),)):
            self.assertEqual(cli.run(self.ctx), 1)
        self.assertIn("ZeroDivisionError", self.recorder.only)

    def test_a_broken_notifier_does_not_fail_a_good_edition(self):
        self.recorder.result = False
        with mock.patch.object(cli, "STEPS", (("build", lambda ctx: None),)):
            self.assertEqual(cli.run(self.ctx), 0)

    def test_the_run_is_written_to_the_day_log(self):
        with mock.patch.object(cli, "STEPS", (("build", lambda ctx: None),)):
            cli.run(self.ctx)
        self.assertIn(DATE, pathlib.Path(self.ctx.log_path).read_text())

    def test_the_log_path_is_named_for_the_edition_date(self):
        self.assertEqual(pathlib.Path(self.ctx.log_path).name, f"{DATE}.log")


# --------------------------------------------------------------------------
# Publishing
# --------------------------------------------------------------------------

def git(*args, cwd):
    subprocess.run(["git"] + list(args), cwd=str(cwd), check=True,
                   capture_output=True, text=True)


@unittest.skipIf(shutil.which("git") is None, "git is not installed")
class PublishTest(unittest.TestCase):
    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)
        self.origin = self.tmp / "origin.git"
        self.work = self.tmp / "work"
        subprocess.run(["git", "init", "--bare", "-b", "main", str(self.origin)],
                       check=True, capture_output=True)
        subprocess.run(["git", "clone", str(self.origin), str(self.work)],
                       check=True, capture_output=True)
        git("config", "user.email", "test@example.test", cwd=self.work)
        git("config", "user.name", "Test", cwd=self.work)
        git("checkout", "-B", "main", cwd=self.work)
        (self.work / "content" / "editions").mkdir(parents=True)
        (self.work / "newsletter" / "data").mkdir(parents=True)
        (self.work / "content" / "index.json").write_text("{}")
        git("add", "-A", cwd=self.work)
        git("commit", "-m", "initial", cwd=self.work)
        git("push", "-u", "origin", "main", cwd=self.work)

        self.ctx = context(self.work)
        self.ctx.log = cli.Log(self.tmp / "run.log", echo=False)
        self.addCleanup(self.ctx.log.close)
        self.ctx.counts = {"News": 3}

    def edition(self):
        (self.work / "content" / "editions" / f"{DATE}.json").write_text(
            '{"date": "%s"}' % DATE)

    def test_it_commits_and_pushes_the_edition(self):
        self.edition()
        cli.step_publish(self.ctx)
        self.assertTrue(self.ctx.sha)
        remote = subprocess.run(
            ["git", "log", "--oneline", "-1", "main"], cwd=str(self.origin),
            capture_output=True, text=True, check=True)
        self.assertIn(DATE, remote.stdout)

    def test_it_refuses_to_push_from_another_branch(self):
        git("checkout", "-b", "issue-06", cwd=self.work)
        self.edition()
        with self.assertRaises(cli.StepError) as caught:
            cli.step_publish(self.ctx)
        self.assertIn("refusing to push", caught.exception.detail)

    def test_nothing_to_commit_is_not_a_failure(self):
        cli.step_publish(self.ctx)  # does not raise
        self.assertEqual(self.ctx.sha, "")

    def test_it_only_stages_the_published_paths(self):
        # A scheduled job with push rights must not be able to sweep up a
        # stray file in a public repo.
        self.edition()
        (self.work / "scratch.txt").write_text("not for the world")
        cli.step_publish(self.ctx)
        tracked = subprocess.run(
            ["git", "ls-files"], cwd=str(self.work),
            capture_output=True, text=True, check=True).stdout
        self.assertNotIn("scratch.txt", tracked)

    def test_no_push_leaves_the_tree_alone(self):
        self.edition()
        self.ctx.push = False
        cli.step_publish(self.ctx)
        status = subprocess.run(
            ["git", "status", "--porcelain", "-uall"], cwd=str(self.work),
            capture_output=True, text=True, check=True).stdout
        self.assertIn(f"{DATE}.json", status)


@unittest.skipIf(shutil.which("git") is None, "git is not installed")
class SyncTest(unittest.TestCase):
    """The runner curates with what is on origin/main, not whatever it last pushed.

    Without this, a curate change merged after the day's push reaches the
    next edition only after that edition is built - which is how 2026-10-09
    was published without `rank`.
    """

    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)
        self.origin = self.tmp / "origin.git"
        self.work = self.tmp / "work"
        self.other = self.tmp / "other"
        subprocess.run(["git", "init", "--bare", "-b", "main", str(self.origin)],
                       check=True, capture_output=True)
        subprocess.run(["git", "clone", str(self.origin), str(self.work)],
                       check=True, capture_output=True)
        self.identify(self.work)
        git("checkout", "-B", "main", cwd=self.work)
        (self.work / "README.md").write_text("aibytes\n")
        git("add", "README.md", cwd=self.work)
        git("commit", "-m", "initial", cwd=self.work)
        git("push", "-u", "origin", "main", cwd=self.work)
        subprocess.run(["git", "clone", str(self.origin), str(self.other)],
                       check=True, capture_output=True)
        self.identify(self.other)

        self.ctx = context(self.work)
        self.ctx.log = cli.Log(self.tmp / "run.log", echo=False)
        self.addCleanup(self.ctx.log.close)

    def identify(self, repo):
        git("config", "user.email", "test@example.test", cwd=repo)
        git("config", "user.name", "Test", cwd=repo)

    def commit(self, repo, name, message):
        (repo / name).write_text(message + "\n")
        git("add", name, cwd=repo)
        git("commit", "-m", message, cwd=repo)

    def head(self, repo):
        return subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=str(repo),
                              capture_output=True, text=True, check=True).stdout.strip()

    def merged_elsewhere(self):
        """A commit lands on origin/main that the runner's checkout lacks."""
        self.commit(self.other, "rank.py", "curate: write rank")
        git("push", "origin", "main", cwd=self.other)
        return self.head(self.other)

    def test_sync_runs_before_fetch(self):
        self.assertEqual([name for name, _ in cli.STEPS][:2], ["sync", "fetch"])

    def test_a_commit_on_origin_is_pulled_in_and_logged(self):
        merged = self.merged_elsewhere()
        cli.step_sync(self.ctx)
        self.assertEqual(self.head(self.work), merged)
        self.assertTrue((self.work / "rank.py").exists())
        self.assertIn(merged, self.ctx.log.tail())

    def test_already_up_to_date_is_not_a_failure(self):
        before = self.head(self.work)
        cli.step_sync(self.ctx)
        self.assertEqual(self.head(self.work), before)

    def test_an_unrelated_dirty_file_does_not_block_the_pull(self):
        # The day's snapshots may already be on disk from an earlier attempt.
        merged = self.merged_elsewhere()
        (self.work / "README.md").write_text("edited by hand\n")
        cli.step_sync(self.ctx)
        self.assertEqual(self.head(self.work), merged)

    def test_another_branch_fails_and_names_it(self):
        git("checkout", "-b", "issue-06", cwd=self.work)
        with self.assertRaises(cli.StepError) as caught:
            cli.step_sync(self.ctx)
        self.assertEqual(caught.exception.step, "sync")
        self.assertIn("issue-06", caught.exception.detail)

    def test_a_diverged_main_fails_rather_than_merging(self):
        self.merged_elsewhere()
        self.commit(self.work, "local.txt", "a commit origin does not have")
        before = self.head(self.work)
        with self.assertRaises(cli.StepError) as caught:
            cli.step_sync(self.ctx)
        self.assertEqual(caught.exception.step, "sync")
        self.assertIn("fast-forward", caught.exception.detail)
        self.assertEqual(self.head(self.work), before)

    def test_a_failed_sync_stops_the_run_before_anything_is_fetched(self):
        git("checkout", "-b", "issue-06", cwd=self.work)
        fetched = []
        recorder = Recorder()
        steps = (("sync", cli.step_sync), ("fetch", lambda ctx: fetched.append(1)))
        with mock.patch.object(notify, "send", recorder), \
                mock.patch.object(cli, "STEPS", steps):
            self.assertEqual(cli.run(self.ctx), 1)
        self.assertEqual(fetched, [])
        self.assertIn("sync", recorder.only)

    def test_no_push_skips_the_pull(self):
        # The rehearsal promises to change nothing.
        self.merged_elsewhere()
        before = self.head(self.work)
        self.ctx.push = False
        cli.step_sync(self.ctx)
        self.assertEqual(self.head(self.work), before)


@unittest.skipIf(shutil.which("git") is None, "git is not installed")
class CleanStartTest(unittest.TestCase):
    """A pushing run never commits, moves or loses someone else's work (AIB-168j).

    The steps are small stand-ins that write real files, so git is what is
    under test: a runner checkout, its origin, and a second clone that pushes
    while the run is going.
    """

    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)
        self.origin, self.work, self.other = (self.tmp / n for n in ("origin.git", "work", "other"))
        git("init", "--bare", "-b", "main", str(self.origin), cwd=self.tmp)
        git("clone", str(self.origin), str(self.other), cwd=self.tmp)
        self.identify(self.other)
        git("checkout", "-B", "main", cwd=self.other)
        for name, body in ((f"content/editions/{DATE}.json", self.lines("a", "b")),
                           ("content/hidden.json", "[]\n"), ("newsletter/data/day.json", "1\n"),
                           ("README.md", "one\n"), (".gitignore", "logs/\n"),
                           ("packages/feed-schema/validate.py", STUB_COUNTING_VALIDATE)):
            path = self.other / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(body)
        self.commit(self.other, "initial")
        git("clone", str(self.origin), str(self.work), cwd=self.tmp)
        self.identify(self.work)

        self.recorder = Recorder()
        patch = mock.patch.object(notify, "send", self.recorder)
        patch.start()
        self.addCleanup(patch.stop)
        self.adds, self.during, self.fetched = ["run"], lambda: None, []

    def identify(self, repo):
        git("config", "user.email", "test@example.test", cwd=repo)
        git("config", "user.name", "Test", cwd=repo)

    def commit(self, repo, message):
        git("add", "-A", cwd=repo)
        git("commit", "-m", message, cwd=repo)
        git("push", "origin", "main", cwd=repo)

    def out(self, *args, cwd=None):
        return subprocess.run(["git", *args], cwd=str(cwd or self.work), check=True,
                              capture_output=True, text=True).stdout

    @staticmethod
    def lines(*items, count=None):
        """An edition as text: its count, padding so that edits to the count
        and to the items are separate hunks, then one item per line."""
        pad = "".join(f"pad {n}\n" for n in range(8))
        return f"count {len(items) if count is None else count}\n{pad}" + "".join(f"{i}\n" for i in items)

    def items(self, repo=None):
        text = ((repo or self.work) / "content" / "editions" / f"{DATE}.json").read_text()
        return [l for l in text.splitlines() if not l.startswith(("count", "pad"))]

    def hand_adds(self, *items):
        """Someone merges a change to the same edition while the run is going."""
        def push():
            git("pull", "--ff-only", "origin", "main", cwd=self.other)
            (self.other / "content" / "editions" / f"{DATE}.json").write_text(self.lines(*items))
            self.commit(self.other, "by hand")
        self.during = push

    def run_it(self, push=True, end=None):
        def fetch(ctx):
            self.fetched.append(1)
            (self.work / "newsletter" / "data" / "new.json").write_text("fetched\n")

        def build(ctx):
            path = self.work / "content" / "editions" / f"{DATE}.json"
            have = self.items()
            path.write_text(self.lines(*have, *[a for a in self.adds if a not in have]))
            ctx.counts = {"News": len(self.items())}
            self.during()
            self.during = lambda: None
            if end:
                raise cli.StepError("build", end)

        ctx = context(self.work, **({} if push else {"no_push": None}))
        steps = (("sync", cli.step_sync), ("fetch", fetch), ("build", build), ("publish", cli.step_publish))
        self.recorder.messages.clear()
        with mock.patch.object(cli, "STEPS", steps):
            return cli.run(ctx)

    def assert_untouched_by(self, change, expected):
        change()
        before = (self.out("status", "--porcelain", "-uall"), self.out("diff", "--cached"), self.out("diff"),
                  self.out("rev-parse", "HEAD"), self.out("stash", "list"), self.out("rev-parse", "main", cwd=self.origin))
        self.assertEqual(self.run_it(), 1)
        self.assertIn(expected, self.recorder.only)
        self.assertIn("at step `sync`", self.recorder.only)
        self.assertEqual(self.fetched, [])
        self.assertEqual(before, (
            self.out("status", "--porcelain", "-uall"), self.out("diff", "--cached"), self.out("diff"),
            self.out("rev-parse", "HEAD"), self.out("stash", "list"), self.out("rev-parse", "main", cwd=self.origin)))

    def test_it_will_not_start_over_a_staged_edit(self):
        def stage():
            (self.work / "README.md").write_text("mine\n")
            git("add", "README.md", cwd=self.work)
        self.assert_untouched_by(stage, "README.md")

    def test_it_will_not_start_over_a_local_edit_where_it_writes(self):
        self.assert_untouched_by(lambda: (self.work / "content" / "hidden.json").write_text("[1]\n"),
                                 "content/hidden.json")

    def test_it_will_not_start_over_an_untracked_file_where_it_writes(self):
        self.assert_untouched_by(lambda: (self.work / "content" / "new thing.json").write_text("1\n"),
                                 "content/new thing.json")

    def test_an_unstaged_edit_elsewhere_is_fine_and_survives(self):
        (self.work / "README.md").write_text("mine\n")
        self.assertEqual(self.run_it(), 0)
        self.assertEqual((self.work / "README.md").read_text(), "mine\n")
        self.assertEqual(self.out("show", "main:README.md", cwd=self.origin), "one\n")

    def test_something_staged_during_the_run_is_not_committed(self):
        def stage():
            (self.work / "README.md").write_text("mine\n")
            git("add", "README.md", cwd=self.work)
        self.during = stage
        self.assertEqual(self.run_it(), 1)
        self.assertIn("README.md", self.recorder.only)
        self.assertEqual(self.out("diff", "--cached", "--name-only"), "README.md\n")
        self.assertEqual((self.work / "README.md").read_text(), "mine\n")
        self.assertEqual(self.out("log", "--oneline", "main").count("\n"), 1)

    def staged_content_survives(self, end, step):
        """Someone stages an edit where the run writes, while it is going."""
        path = self.work / "content" / "hidden.json"

        def stage():
            path.write_text("[1]\n")
            git("add", "content/hidden.json", cwd=self.work)
        self.during = stage
        self.assertEqual(self.run_it(end=end), 1)
        self.assertIn(f"at step `{step}`", self.recorder.only)
        self.assertIn("nothing was stashed", self.recorder.only)
        self.assertIn("content/hidden.json", self.recorder.only)
        self.assertEqual(self.out("stash", "list"), "")
        self.assertEqual(path.read_text(), "[1]\n")
        self.assertEqual(self.out("diff", "--cached", "--name-only"), "content/hidden.json\n")
        # The run's own files stay too, for the person to sort out.
        self.assertEqual(self.items(), ["a", "b", "run"])
        self.assertTrue((self.work / "newsletter" / "data" / "new.json").exists())
        self.assertEqual(self.out("log", "--oneline", "main").count("\n"), 1)

    def test_a_content_edit_staged_during_the_run_is_left_alone(self):
        self.staged_content_survives(end=None, step="publish")

    def test_it_is_left_alone_when_another_step_fails_too(self):
        self.staged_content_survives(end="broke", step="build")

    def test_a_commit_that_fails_still_stashes_the_runs_own_staged_files(self):
        hook = self.work / ".git" / "hooks" / "pre-commit"
        hook.parent.mkdir(exist_ok=True)
        hook.write_text("#!/bin/sh\nexit 1\n")
        hook.chmod(0o755)
        self.assertEqual(self.run_it(), 1)
        self.assertIn("its files are in the stash", self.recorder.only)
        self.assertEqual(self.out("status", "--porcelain", "-uall"), "")

    def test_a_failed_run_stashes_its_files_and_the_next_one_starts(self):
        (self.work / "README.md").write_text("mine\n")
        self.assertEqual(self.run_it(end="broke"), 1)
        self.assertIn("broke; its files are in the stash", self.recorder.only)
        self.assertIn(f"aibytes run {DATE} failed at build", self.out("stash", "list"))
        self.assertEqual(self.out("status", "--porcelain", "-uall"), " M README.md\n")
        self.assertIn("newsletter/data/new.json", self.out(
            "show", "--name-only", "--format=", "stash@{0}^3"))
        self.assertEqual(self.run_it(), 0)
        self.assertEqual(self.items(), ["a", "b", "run"])

    def test_no_push_neither_refuses_nor_stashes(self):
        (self.work / "content" / "hidden.json").write_text("[1]\n")
        self.assertEqual(self.run_it(push=False, end="broke"), 1)
        self.assertEqual((self.work / "content" / "hidden.json").read_text(), "[1]\n")
        self.assertTrue((self.work / "newsletter" / "data" / "new.json").exists())
        self.assertEqual(self.out("stash", "list"), "")

    def test_a_conflict_undoes_only_the_runs_commit_and_the_next_run_merges(self):
        self.hand_adds("a", "b", "hand")
        before = self.out("rev-parse", "HEAD")
        self.assertEqual(self.run_it(), 1)
        self.assertIn("the rebase onto origin/main failed; nothing was pushed", self.recorder.only)
        self.assertRegex(self.recorder.only, r"its commit [0-9a-f]{7,} was undone")
        self.assertEqual(self.out("rev-parse", "HEAD"), before)
        self.assertEqual(self.out("status", "--porcelain", "-uall"), "")
        self.assertEqual(self.out("log", "-1", "--format=%s", "main", cwd=self.origin), "by hand\n")
        self.assertEqual(self.run_it(), 0)
        git("pull", "origin", "main", cwd=self.other)
        self.assertEqual(self.items(self.other), ["a", "b", "hand", "run"])

    def test_a_clean_rebase_into_an_invalid_tree_is_not_pushed(self):
        # Both sides count to 3 and add a line in a different place: git merges
        # that without a conflict, and the count is wrong.
        self.hand_adds("hand", "a", "b")
        before = self.out("rev-parse", "HEAD")
        self.assertEqual(self.run_it(), 1)
        self.assertIn("not valid after the rebase", self.recorder.only)
        self.assertEqual(self.out("rev-parse", "HEAD"), before)
        self.assertEqual(self.items(self.other), ["hand", "a", "b"])
        self.assertEqual(self.run_it(), 0)
        git("pull", "origin", "main", cwd=self.other)
        self.assertEqual(self.items(self.other), ["hand", "a", "b", "run"])

    def test_a_commit_to_other_files_is_rebased_over_and_pushed(self):
        def push():
            (self.other / "README.md").write_text("two\n")
            self.commit(self.other, "docs")
        self.during = push
        self.assertEqual(self.run_it(), 0)
        self.assertEqual(self.out("log", "--format=%s", "main", cwd=self.origin).splitlines()[1], "docs")

    def edited_while_pushing(self, stage):
        """The push is rejected, and an edit to content/hidden.json appears
        between the edition commit and that push."""
        self.hand_adds("a", "b", "hand")
        path = self.work / "content" / "hidden.json"
        push, seen = cli._push, []

        def edit_then_push(ctx, before):
            path.write_text("[1]\n")
            if stage:
                git("add", "content/hidden.json", cwd=self.work)
            seen.append((self.out("diff", "--cached"), self.out("diff"), ctx.sha))
            push(ctx, before)
        with mock.patch.object(cli, "_push", edit_then_push):
            self.assertEqual(self.run_it(), 1)
        self.assertEqual((self.out("diff", "--cached"), self.out("diff")), seen[0][:2])
        self.assertEqual(path.read_text(), "[1]\n")
        self.assertEqual(self.out("stash", "list"), "")
        self.assertEqual(self.out("log", "-1", "--format=%s", "main", cwd=self.origin), "by hand\n")
        return seen[0][2]

    def test_an_edit_staged_while_pushing_stops_the_undo(self):
        before = self.out("rev-parse", "HEAD").strip()
        sha = self.edited_while_pushing(stage=True)
        self.assertEqual(self.out("rev-parse", "--short", "HEAD").strip(), sha)
        self.assertIn(f"its commit {sha} is still here", self.recorder.only)
        self.assertIn("content/hidden.json", self.recorder.only)
        # What the message says to do works, and the next run merges.
        self.assertIn(f"`git reset --keep {before[:12]}`", self.recorder.only)
        git("stash", cwd=self.work)
        git("reset", "--keep", before[:12], cwd=self.work)
        self.assertEqual(self.run_it(), 0)
        git("stash", "pop", cwd=self.work)
        self.assertEqual((self.work / "content" / "hidden.json").read_text(), "[1]\n")
        self.assertEqual(self.items(), ["a", "b", "hand", "run"])

    def test_an_unstaged_edit_made_while_pushing_is_not_stashed(self):
        before = self.out("rev-parse", "HEAD")
        sha = self.edited_while_pushing(stage=False)
        self.assertIn(f"its commit {sha} was undone", self.recorder.only)
        self.assertEqual(self.out("rev-parse", "HEAD"), before)

    def test_an_edit_the_undo_would_overwrite_is_kept(self):
        # Someone edits the same edition file by hand between the commit and
        # the undo: git refuses, and the message says how to finish.
        ctx = context(self.work)
        ctx.log = cli.Log(self.tmp / "run.log", echo=False)
        self.addCleanup(ctx.log.close)
        before = self.out("rev-parse", "HEAD").strip()
        path = self.work / "content" / "editions" / f"{DATE}.json"
        path.write_text(self.lines("a", "b", "run"))
        git("commit", "-am", "edition", cwd=self.work)
        path.write_text(self.lines("a", "b", "run", "mine"))
        ctx.sha = "abc1234"
        said = cli._undo(ctx, before)
        self.assertIn("abc1234 could not be undone", said)
        self.assertIn(f"git reset --keep {before[:12]}", said)
        self.assertEqual(self.items(), ["a", "b", "run", "mine"])


STUB_COUNTING_VALIDATE = """import pathlib, sys
for path in pathlib.Path(sys.argv[2], "editions").glob("*.json"):
    lines = path.read_text().splitlines()
    items = [l for l in lines if not l.startswith(("count", "pad"))]
    if lines[0] != "count %d" % len(items):
        raise SystemExit("counts are wrong")
"""


# --------------------------------------------------------------------------
# End to end, against stub executables
# --------------------------------------------------------------------------

STUB_FETCH = """#!/usr/bin/env python3
import sys
print("fetched", sys.argv[1:])
"""

STUB_CURATE = r'''#!/usr/bin/env python3
"""Stands in for packages/curate/curate.py: draft writes a curation request,
build turns a summaries file into an edition. STUB_BUILD_REJECT: once (rejects
the first summaries file, accepts Claude's fix), always, other (not a summaries
problem). STUB_CURATE_FOUND: "published,new,repairs", three counts for the
draft to report."""
import json, os, pathlib, sys

args = sys.argv[1:]
command = args[0]
def value(flag):
    return args[args.index(flag) + 1]

date = value("--date")
data = pathlib.Path(value("--data-root")) / date[:4] / date[5:7] / "days" / date
content = pathlib.Path(value("--content-root"))
data.mkdir(parents=True, exist_ok=True)

if command == "draft":
    published, new, repairs = map(int, os.environ.get("STUB_CURATE_FOUND", "0,1,0").split(","))
    (data / "curation.json").write_text(json.dumps(
        {"date": date, "items": [{"id": "hn-1", "title": "A thing"}][:new],
         "published": published, "repairs": ["hn-hand"] * repairs}))
    print("wrote curation.json (1 item)")
elif "--summaries" not in args:
    (content / "editions" / (date + ".json")).write_text(json.dumps(
        {"date": date, "counts": {"HN": 2}, "repaired": True}))
else:
    written = json.loads(pathlib.Path(value("--summaries")).read_text())
    assert set(written["items"]) == {"hn-1"}, written
    reject = os.environ.get("STUB_BUILD_REJECT", "")
    if reject == "always" or (reject == "once" and written["items"]["hn-1"]["summary"] == "s"):
        print(value("--summaries") + " does not match the 1 item(s) in this edition, "
              "so nothing was written:\nhn-1: summary is 203 chars, over the 200 cap",
              file=sys.stderr)
        raise SystemExit(1)
    if reject == "other":
        print("edition would be invalid, so nothing was written:\nbad", file=sys.stderr)
        raise SystemExit(1)
    (content / "editions").mkdir(parents=True, exist_ok=True)
    (content / "editions" / (date + ".json")).write_text(json.dumps(
        {"date": date, "counts": {"HN": 1}}))
    (content / "index.json").write_text(json.dumps(
        {"editions": [{"date": date}]}))
    print("wrote the edition (1 visible item)")
'''

STUB_VALIDATE = """#!/usr/bin/env python3
print("content is valid")
"""

STUB_CLAUDE = r'''#!/usr/bin/env python3
"""Stands in for `claude -p`.

It finds the summaries path in the prompt rather than being told separately,
which is how these tests check that the prompt actually tells Claude where to
write. It records its own argv so the flags can be asserted on, and it always
exits 0 - the point being that the run must not trust that.
"""
import json, os, pathlib, re, sys

prompt = "\n".join(sys.argv[1:])
gists = re.search(r"(\S*gists\.json)", prompt)
record = os.environ["STUB_CLAUDE_ARGV"] + (".gists" if gists else "")
pathlib.Path(record).write_text(json.dumps(sys.argv[1:]))
if gists:
    if os.environ.get("STUB_CLAUDE_GISTS") != "0":
        target = pathlib.Path(os.environ["STUB_CLAUDE_REPO"]) / gists.group(1)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(json.dumps({"date": "DATE", "gists": {}}))
    print(json.dumps({"is_error": False, "num_turns": 9, "result": "wrote the gists"}))
    raise SystemExit(0)
match = re.search(r"(\S*summaries\.json)", prompt)
if match and os.environ.get("STUB_CLAUDE_WRITE") != "0":
    target = pathlib.Path(os.environ["STUB_CLAUDE_REPO"]) / match.group(1)
    target.parent.mkdir(parents=True, exist_ok=True)
    summary = "fixed" if "rejected it" in prompt else "s"
    target.write_text(json.dumps(
        {"date": "DATE", "items": {"hn-1": {"summary": summary, "tags": ["Model"]}}}))
print(json.dumps({"is_error": False, "num_turns": 4, "total_cost_usd": 0.31,
                  "result": "wrote the summaries"}))
'''


STUB_GISTS = r'''#!/usr/bin/env python3
"""Stands in for packages/gists/gists.py. STUB_GISTS_MODE picks a failure:
draft-fails, build-fails (after writing half its output), slow; or what the
draft finds: done (every item has its gist), repeats (no new ones)."""
import json, os, pathlib, sys, time

args = sys.argv[1:]
command = args[0]
def value(flag):
    return args[args.index(flag) + 1]
date = value("--date")
content = pathlib.Path(value("--content-root"))
cache = pathlib.Path(value("--cache-root")) / date
mode = os.environ.get("STUB_GISTS_MODE", "")
if command == "draft":
    if mode == "draft-fails":
        raise SystemExit(1)
    if mode == "slow":
        time.sleep(5)
    cache.mkdir(parents=True, exist_ok=True)
    (cache / "draft.json").write_text(json.dumps({
        "date": date, "new": [] if mode in ("done", "repeats") else [{"item_id": "hn-1"}],
        "repeats": [{"item_id": "hn-1", "slug": "hn-1"}] if mode == "repeats" else []}))
    print("gists draft: 1 new")
else:
    json.loads(pathlib.Path(value("--gists")).read_text())
    (content / "gists").mkdir(parents=True, exist_ok=True)
    (content / "gists" / "hn-1.json").write_text("{}")
    edition = content / "editions" / (date + ".json")
    doc = json.loads(edition.read_text())
    doc["gist_touched"] = True
    edition.write_text(json.dumps(doc))
    if mode == "build-fails":
        raise SystemExit(1)
    print("gists build " + date + ": 1 new (0 brief), 0 updated, 0 failed")
'''


class EndToEndTest(unittest.TestCase):
    """The real argv construction, against stubs. No network, no model."""

    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)
        for relative, body in (
            ("packages/fetchers/fetch.py", STUB_FETCH),
            ("packages/curate/curate.py", STUB_CURATE),
            ("packages/feed-schema/validate.py", STUB_VALIDATE),
            ("packages/gists/gists.py", STUB_GISTS),
        ):
            path = self.tmp / relative
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(body)
        self.claude = self.tmp / "claude-stub"
        self.claude.write_text(STUB_CLAUDE)
        self.claude.chmod(0o755)
        self.argv_file = self.tmp / "claude-argv.json"

        self.recorder = Recorder()
        patch = mock.patch.object(notify, "send", self.recorder)
        patch.start()
        self.addCleanup(patch.stop)
        env = mock.patch.dict(os.environ, {
            "STUB_CLAUDE_ARGV": str(self.argv_file),
            "STUB_CLAUDE_REPO": str(self.tmp),
        })
        env.start()
        self.addCleanup(env.stop)

    def run_it(self, extra=()):
        argv = [
            "--date", DATE,
            "--repo", str(self.tmp),
            "--data-root", str(self.tmp / "newsletter" / "data"),
            "--content-root", str(self.tmp / "content"),
            "--python", sys.executable,
            "--claude", str(self.claude),
            "--no-push", "--quiet",
        ] + list(extra)
        return cli.main(argv)

    def test_a_full_run_publishes_the_edition(self):
        self.assertEqual(self.run_it(), 0)
        edition = self.tmp / "content" / "editions" / f"{DATE}.json"
        self.assertTrue(edition.exists())
        self.assertIn("published", self.recorder.only)
        self.assertIn("1 item", self.recorder.only)

    def test_claude_is_given_read_and_write_but_never_bash(self):
        self.run_it()
        argv = json.loads(self.argv_file.read_text())
        self.assertIn("--print", argv)
        allowed = argv[argv.index("--allowedTools") + 1]
        self.assertIn("Read", allowed)
        self.assertIn("Write", allowed)
        # No Bash means it cannot run build, cannot touch git, cannot fetch.
        self.assertNotIn("Bash", allowed)
        self.assertIn("Bash", argv[argv.index("--disallowedTools") + 1])

    def test_the_prompt_names_the_files_and_forbids_the_other_steps(self):
        self.run_it()
        prompt = "\n".join(json.loads(self.argv_file.read_text()))
        self.assertIn("curation.json", prompt)
        self.assertIn("summaries.json", prompt)
        self.assertIn("do NOT run git", prompt.replace("Do NOT", "do NOT"))

    def test_a_session_that_writes_nothing_fails_despite_exiting_zero(self):
        # The single most important test here: the stub exits 0 and prints a
        # clean result, and the run still has to fail.
        with mock.patch.dict(os.environ, {"STUB_CLAUDE_WRITE": "0"}):
            self.assertEqual(self.run_it(), 1)
        # Attribution matters, not just the exit code. Without the gate the run
        # still dies - one step later, in `build`, blaming the wrong thing -
        # and the Slack message would send you to read the curate code.
        self.assertIn("at step `summaries`", self.recorder.only)
        self.assertIn("without writing", self.recorder.only)
        self.assertFalse((self.tmp / "content" / "editions").exists())

    def test_a_rejected_summaries_file_gets_one_repair_pass(self):
        with mock.patch.dict(os.environ, {"STUB_BUILD_REJECT": "once"}):
            self.assertEqual(self.run_it(), 0)
        self.assertTrue((self.tmp / "content" / "editions" / f"{DATE}.json").exists())
        # Claude is handed build's own words, and the run says it needed help.
        prompt = json.loads(self.argv_file.read_text())
        prompt = prompt[prompt.index("--print") + 1]
        self.assertIn("hn-1: summary is 203 chars, over the 200 cap", prompt)
        self.assertIn("Do NOT run the build step", prompt)
        self.assertIn("published", self.recorder.only)
        self.assertIn("second pass", self.recorder.only)

    def test_a_second_rejection_fails_the_run(self):
        with mock.patch.dict(os.environ, {"STUB_BUILD_REJECT": "always"}):
            self.assertEqual(self.run_it(), 1)
        self.assertIn("at step `build`", self.recorder.only)
        self.assertFalse((self.tmp / "content" / "editions").exists())

    def test_a_build_failure_that_is_not_the_summaries_is_not_retried(self):
        with mock.patch.dict(os.environ, {"STUB_BUILD_REJECT": "other"}):
            self.assertEqual(self.run_it(), 1)
        self.assertIn("at step `build`", self.recorder.only)
        prompt = "\n".join(json.loads(self.argv_file.read_text()))
        self.assertNotIn("rejected it", prompt)

    def edition(self):
        return json.loads((self.tmp / "content" / "editions" / f"{DATE}.json").read_text())

    def test_gists_are_written_and_reported(self):
        self.assertEqual(self.run_it(), 0)
        self.assertTrue((self.tmp / "content" / "gists" / "hn-1.json").exists())
        self.assertTrue(self.edition().get("gist_touched"))
        self.assertIn("Gists: 1 new (0 brief), 0 updated, 0 failed", self.recorder.only)
        self.assertNotIn(":warning:", self.recorder.only)

    def test_gists_claude_gets_read_write_edit_only(self):
        self.run_it()
        argv = json.loads(pathlib.Path(str(self.argv_file) + ".gists").read_text())
        self.assertEqual(argv[argv.index("--allowedTools") + 1], "Read,Write,Edit")
        self.assertIn("Bash", argv[argv.index("--disallowedTools") + 1])
        self.assertIn("/write-gists " + DATE, argv[argv.index("--print") + 1])
        self.assertEqual(argv[argv.index("--max-turns") + 1], str(cli.GISTS_MAX_TURNS))

    def assert_published_without_gists(self, reason):
        self.assertIn("published", self.recorder.only)
        self.assertIn("published without gists", self.recorder.only)
        self.assertIn(reason, self.recorder.only)
        self.assertFalse((self.tmp / "content" / "gists").exists())
        self.assertNotIn("gist_touched", self.edition())

    def test_claude_writing_nothing_still_publishes_with_a_warning(self):
        with mock.patch.dict(os.environ, {"STUB_CLAUDE_GISTS": "0"}):
            self.assertEqual(self.run_it(), 0)
        self.assert_published_without_gists("without writing gists.json")

    def test_a_timeout_still_publishes_with_a_warning(self):
        with mock.patch.dict(os.environ, {"STUB_GISTS_MODE": "slow"}), \
                mock.patch.object(cli, "GISTS_DRAFT_TIMEOUT", 1):
            self.assertEqual(self.run_it(), 0)
        self.assert_published_without_gists("timed out")

    def test_a_build_rejection_restores_content_and_still_publishes(self):
        with mock.patch.dict(os.environ, {"STUB_GISTS_MODE": "build-fails"}):
            self.assertEqual(self.run_it(), 0)
        self.assert_published_without_gists("exited 1")

    def test_existing_gists_survive_a_failed_step(self):
        old = self.tmp / "content" / "gists" / "old.json"
        old.parent.mkdir(parents=True)
        old.write_text('{"kept": true}')
        with mock.patch.dict(os.environ, {"STUB_GISTS_MODE": "build-fails"}):
            self.assertEqual(self.run_it(), 0)
        self.assertEqual(old.read_text(), '{"kept": true}')
        self.assertFalse((old.parent / "hn-1.json").exists())

    def test_skip_gists_runs_none_of_it(self):
        with mock.patch.dict(os.environ, {"STUB_GISTS_MODE": "draft-fails"}):
            self.assertEqual(self.run_it(["--skip-gists"]), 0)
        self.assertNotIn(":warning:", self.recorder.only)
        self.assertFalse(pathlib.Path(str(self.argv_file) + ".gists").exists())

    def test_a_stale_gists_file_is_never_built(self):
        stale = self.tmp / cli.GISTS_CACHE_ROOT / DATE / "gists.json"
        stale.parent.mkdir(parents=True)
        stale.write_text("{}")
        with mock.patch.dict(os.environ, {"STUB_CLAUDE_GISTS": "0"}):
            self.run_it()
        self.assertIn("without writing gists.json", self.recorder.only)

    def test_claude_never_sees_the_github_token(self):
        with mock.patch.dict(os.environ, {"GITHUB_TOKEN": "ghs_secret"}):
            self.assertNotIn("GITHUB_TOKEN", cli._claude_env(context(self.tmp)))

    def publish_first(self):
        """An edition is already out, as the run before this one left it."""
        self.assertEqual(self.run_it(), 0)
        self.recorder.messages.clear()
        for path in (self.argv_file, pathlib.Path(str(self.argv_file) + ".gists")):
            path.unlink()

    def content(self):
        return {str(p): p.read_bytes() for p in (self.tmp / "content").rglob("*") if p.is_file()}

    def test_a_repeat_run_with_nothing_new_never_calls_claude(self):
        self.publish_first()
        before = self.content()
        with mock.patch.dict(os.environ, {"STUB_CURATE_FOUND": "1,0,0", "STUB_GISTS_MODE": "done"}):
            self.assertEqual(self.run_it(), 0)
        self.assertEqual(self.content(), before)
        self.assertFalse(self.argv_file.exists())
        self.assertFalse(pathlib.Path(str(self.argv_file) + ".gists").exists())
        self.assertIn("nothing new - 1 item(s)", self.recorder.only)
        self.assertNotIn("Gists", self.recorder.only)
        self.assertNotIn(":warning:", self.recorder.only)

    def test_a_gist_that_failed_is_tried_again_with_nothing_new(self):
        self.publish_first()
        with mock.patch.dict(os.environ, {"STUB_CURATE_FOUND": "1,0,0"}):
            self.assertEqual(self.run_it(), 0)
        self.assertFalse(self.argv_file.exists())
        self.assertTrue(pathlib.Path(str(self.argv_file) + ".gists").exists())
        self.assertIn("Gists: 1 new", self.recorder.only)

    def test_a_story_with_an_older_gist_needs_no_claude(self):
        self.publish_first()
        with mock.patch.dict(os.environ, {"STUB_CURATE_FOUND": "1,0,0", "STUB_GISTS_MODE": "repeats"}):
            self.assertEqual(self.run_it(), 0)
        self.assertFalse(pathlib.Path(str(self.argv_file) + ".gists").exists())
        self.assertTrue(self.edition()["gist_touched"])
        self.assertNotIn(":warning:", self.recorder.only)

    def test_a_repair_builds_without_claude(self):
        self.publish_first()
        with mock.patch.dict(os.environ, {"STUB_CURATE_FOUND": "1,0,1", "STUB_GISTS_MODE": "done"}):
            self.assertEqual(self.run_it(), 0)
        self.assertTrue(self.edition()["repaired"])
        self.assertFalse(self.argv_file.exists())
        self.assertIn("1 hand-added put back - 2 item(s)", self.recorder.only)

    def test_a_refresh_says_how_many_it_added(self):
        self.publish_first()
        with mock.patch.dict(os.environ, {"STUB_CURATE_FOUND": "1,1,0"}):
            self.assertEqual(self.run_it(), 0)
        self.assertIn("1 added", self.recorder.only)

    def test_a_first_run_with_no_stories_fails_before_claude(self):
        with mock.patch.dict(os.environ, {"STUB_CURATE_FOUND": "0,0,0"}):
            self.assertEqual(self.run_it(), 1)
        self.assertIn("at step `draft`", self.recorder.only)
        self.assertFalse(self.argv_file.exists())

    def test_a_stale_summaries_file_does_not_pass_for_this_runs(self):
        self.publish_first()
        with mock.patch.dict(os.environ, {"STUB_CURATE_FOUND": "1,1,0", "STUB_CLAUDE_WRITE": "0"}):
            self.assertEqual(self.run_it(), 1)
        self.assertIn("without writing", self.recorder.only)

    def test_one_item_is_passed_through_and_never_fetches(self):
        self.publish_first()
        (self.tmp / "packages" / "fetchers" / "fetch.py").write_text("raise SystemExit('should not run')\n")
        with mock.patch.dict(os.environ, {"STUB_CURATE_FOUND": "1,1,0"}):
            self.assertEqual(self.run_it(["--item", "hn-1"]), 0)
        log = (self.tmp / cli.LOG_DIR / f"{DATE}.log").read_text().split("=== aiBytes_")[-1]
        for command in ("curate.py draft", "curate.py build", "gists.py draft"):
            line = next(l for l in log.splitlines() if command in l)
            self.assertIn("--item hn-1", line)
        self.assertNotIn("fetch.py", log)
        self.assertIn("redid hn-1", self.recorder.only)

    def test_a_failed_item_run_says_how_to_run_it_again(self):
        self.assertIn("--item hn-1", context(self.tmp, item="hn-1").rerun)

    def test_skip_fetch_reuses_the_days_snapshots(self):
        (self.tmp / "packages" / "fetchers" / "fetch.py").write_text(
            "#!/usr/bin/env python3\nraise SystemExit('should not run')\n")
        self.assertEqual(self.run_it(["--skip-fetch"]), 0)

    def test_the_date_defaults_to_today(self):
        args = cli.build_parser().parse_args([])
        self.assertIsNone(args.date)
        self.assertRegex(cli.today(), r"^\d{4}-\d{2}-\d{2}$")


class FetchToleranceTest(unittest.TestCase):
    """One bad source must not cost the edition."""

    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)
        self.ctx = context(self.tmp)
        self.ctx.log = cli.Log(self.tmp / "run.log", echo=False)
        self.addCleanup(self.ctx.log.close)
        self.fetch = self.tmp / "packages" / "fetchers" / "fetch.py"
        self.fetch.parent.mkdir(parents=True)

    def write_fetch(self, body):
        self.fetch.write_text(body)

    def test_a_partial_fetch_is_a_warning_not_a_failure(self):
        self.write_fetch(
            "import sys\n"
            "print('==> hackernews')\n"
            "print('failed: producthunt', file=sys.stderr)\n"
            "raise SystemExit(1)\n")
        cli.step_fetch(self.ctx)  # does not raise
        self.assertEqual(self.ctx.warnings, ["fetch: producthunt"])

    def test_a_clean_fetch_warns_about_nothing(self):
        self.write_fetch("print('fetched 4 sources')\n")
        cli.step_fetch(self.ctx)
        self.assertEqual(self.ctx.warnings, [])

    def test_it_asks_the_fetchers_to_keep_going(self):
        self.write_fetch("print('ok')\n")
        cli.step_fetch(self.ctx)
        self.assertIn("--keep-going", self.ctx.log.tail())

    def test_an_unrecognisable_failure_still_warns(self):
        self.write_fetch("raise SystemExit(2)\n")
        cli.step_fetch(self.ctx)
        self.assertIn("one or more sources failed", self.ctx.warnings[0])

    def test_skip_fetch_does_not_run_it_at_all(self):
        self.write_fetch("raise SystemExit('should not run')\n")
        self.ctx.skip_fetch = True
        cli.step_fetch(self.ctx)
        self.assertEqual(self.ctx.warnings, [])


if __name__ == "__main__":
    unittest.main()
