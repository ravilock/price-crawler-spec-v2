# Improving code readability in Price Crawler

25 November 2026 · Proposal for discussion

The integration runner illustrates the gap between passing tests and being easy to maintain. The named functions now show the order of operations. A reader still has to trace which values configuration sets for later functions, parse a long Compose command, and switch between Bash and inline Python. None of those costs is captured by counting branches.

## What established practice supports

Google’s engineering guidance asks reviewers to assess design, complexity, naming, comments and tests together. Its Go guide treats clarity as a property of what the reader can understand, and its review guide favors focused changes that are easier to inspect. An empirical study of 370 readability improvements in merged pull requests found that the SonarQube setup it tested detected only 26 of them. These sources support using automated checks alongside review and do not establish one universal tool or threshold. [Google review guidance](https://google.github.io/eng-practices/review/reviewer/looking-for.html), [Google Go style guide](https://google.github.io/styleguide/go/guide.html), [Google guidance on small changes](https://google.github.io/eng-practices/review/developer/small-cls.html), [Dantas et al.](https://arxiv.org/abs/2309.02594).

## Three options

| Option | What it changes | Tradeoff |
| --- | --- | --- |
| 1. Add a maintainability principle to the Spec Kit constitution | Establish that a teammate must be able to follow changed control flow, inputs, outputs and failures. Require the owning repository’s checks and documented exceptions. Keep tool settings in CI configuration. | Makes readability part of project governance. Detailed rules and fixed numbers would be expensive to maintain across Shell, Go and TypeScript. |
| 2. Add short repository instructions and use standard linters | Put the local conventions, example files, and commands in an `AGENTS.md` in each owning Git repository as needed. Use existing linter configuration for rules a tool can enforce. A skill can package a repeatable review procedure if one proves useful. | Agents get instructions while editing, and CI provides consistent feedback on measurable rules. Instruction files still need upkeep, and neither instructions nor lints can judge whether a teammate can follow the code. |
| 3. Review for readability before handoff | Ask a reader to trace the main flow and one failure path from the entry point, then revise places where they must guess. Keep changes small enough to review and show the reviewer what changed, why, and how it was verified. | Directly tests the problem we observed. It takes reviewer time, so use the pass on meaningful changes and keep findings concrete. |

### 1. Draft constitutional language

> **VI. Maintainable Changes**
>
> Changed code MUST make its purpose, important inputs and side effects, and failure handling clear to a teammate. Contributors MUST run the owning repository’s required checks. Reviews MUST resolve material readability concerns or record an approved exception with its rationale.

This is a draft under the existing amendment process. The [project constitution](../../.specify/memory/constitution.md) calls for team approval and impact review. The [upstream Spec Kit template](https://github.com/github/spec-kit/blob/main/templates/constitution-template.md) provides places for project principles and governance. The local planning workflow checks the constitution before and after design. [Local planning workflow](../../.agents/skills/speckit-plan/SKILL.md).

### 2. Separate repository guidance, skills and enforcement

`AGENTS.md` is an open format for repository instructions. A `SKILL.md` packages a procedure that can load on demand. For this workspace, a useful first instruction would name one good local example and say what to copy from it. For example, use names that distinguish paths, URLs, and IDs when the distinction matters, keep setup and teardown visible in scripts, and prefer nearby code using the repository’s conventions. The service checkouts are independent Git repositories, so each can carry its own guidance. A study of context files found no general increase in benchmark task success and higher average inference cost. It did not measure human readability, and it supports keeping this experiment small and evaluating it locally. [AGENTS.md format](https://agents.md/), [Agent Skills format](https://agentskills.io/home), [Gloaguen et al.](https://arxiv.org/abs/2602.11988).

The coordination CI already runs ShellCheck against an explicit list. Adding the runner to that list would bring it under the existing check. The frontend already runs ESLint, with no explicit complexity rule in its config. Coordination setup pins golangci-lint for Go, and the current backend workflow checks formatting, vet and builds without a complexity check. ESLint has a cyclomatic complexity rule, and golangci-lint supports both `gocyclo` and `gocognit`. Cyclomatic complexity flags branching, while cognitive complexity also gives weight to nesting in Go’s `gocognit`. Try a threshold in reporting mode first, review the actual files it flags, and only then decide what should fail CI. No branch count would have flagged names like `backend` or `tmp`. [Coordination CI](../../.github/workflows/foundation.yml), [ShellCheck](https://www.shellcheck.net/), [ESLint complexity](https://eslint.org/docs/latest/rules/complexity), [golangci-lint settings](https://golangci-lint.run/docs/linters/configuration/#gocognit).

### 3. Pilot the review on the next small change

For a runner review, start at `make test-integration`. Follow the sequence through workspace creation, stack startup, test invocation and cleanup. Ask whether a reviewer can tell which Compose project and workspace cleanup owns, what happens if a test fails, and why the SPA callback needs a port without a running frontend. A focused readability edit might lay out the Compose arguments one per line and make a helper’s workspace input explicit if that saves readers from jumping between functions. Keep the existing named steps where they help communicate the sequence. [Make entry point](../../Makefile), [integration runner](../../tests/integration/stack-lifecycle.sh), [Google review guidance](https://google.github.io/eng-practices/review/reviewer/looking-for.html).

Start with the review pass and a short coordination `AGENTS.md` proposal. On the next few comparable changes, note how many substantive readability revisions the reviewer requests and whether they can trace the flow and failure handling directly from the code. Use those examples to refine the guidance and decide whether to adopt the constitutional principle or add a dedicated skill. Complexity checks can be evaluated separately against the current code before setting any limits.
