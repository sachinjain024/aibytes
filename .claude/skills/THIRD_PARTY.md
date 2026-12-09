# Third-party skills

These skill folders are vendored, unchanged, from [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) at commit `57d90c8` (2026-12-02), under its MIT licence (below). To update, copy `skills/` from a newer commit over these folders and change the commit here.

This repo's own conventions win over their defaults: specs go in `docs/specs/`, plans and task lists in `docs/plans/` (not `SPEC.md` or `tasks/`), and decision records in `docs/decisions/`. See CLAUDE.md.

Because they are vendored unmodified, their scripts are exempt from CLAUDE.md's rule that every skill script is covered by the test suite. None runs automatically; each runs only when invoked by hand. The three untested scripts:
- `accessibility-engineering/scripts/audit-a11y.sh`: fetches npm packages (`@axe-core/cli`, `pa11y`, pinned versions) with `npx --yes` each time it is invoked.
- `constraint-driven-development/scripts/quality-gate.mjs`
- `idea-refine/scripts/idea-refine.sh`: writes `docs/ideas/`, a location CLAUDE.md does not otherwise list.

Skills:
- accessibility-engineering
- api-and-interface-design
- browser-testing-with-devtools
- ci-cd-and-automation
- code-review-and-quality
- code-simplification
- constraint-driven-development
- context-engineering
- debugging-and-error-recovery
- deprecation-and-migration
- documentation-and-adrs
- doubt-driven-development
- frontend-ui-engineering
- git-workflow-and-versioning
- idea-refine
- incremental-implementation
- interview-me
- observability-and-instrumentation
- performance-optimization
- planning-and-task-breakdown
- security-and-hardening
- shipping-and-launch
- source-driven-development
- spec-driven-development
- test-driven-development
- using-agent-skills

## Licence

```
MIT License

Copyright (c) 2025 Addy Osmani

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
