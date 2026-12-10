# Your feedback shapes the next build

## While playing

Choose **Feedback** on the title screen, command header, or results screen.

1. Pick Bug, Confusing, Idea, or Enjoyed it.
2. Describe what you noticed and the change you would like.
3. Choose **Review on GitHub**, check the prefilled report, then submit the issue.

GitHub needs sign-in, and submitted issues are public. If you prefer not to sign in, choose **Copy report** and send it to your presenter or project maintainer using your normal communication channel.

Reports include only the game version, browser/desktop category, mode, difficulty, chapter, simulated game time, and game state. No account identifiers, tenant data, device fingerprints, or screenshots are collected automatically. Do not put secrets or customer data in the message.

Long reports are kept intact in the copyable report. If a link would exceed Windows' URL limit, copy the report and paste it into the GitHub form; the game explicitly tells you when this is needed.

## From GitHub

Use the [player feedback template](https://github.com/WardStarbird/Perception-SOC-Game/issues/new?template=player-feedback.md).

## How we incorporate it

Start each daily review with the **[feedback inbox and action queue](https://github.com/WardStarbird/Perception-SOC-Game/issues?q=is%3Aissue+is%3Aopen+label%3Afeedback-queue)**.

The [feedback workflow](../.github/workflows/feedback-queue.yml) refreshes **one rolling issue**, not a new issue every day. It runs daily at **17:15 UTC**, when feedback issues change, and on demand from Actions. GitHub can delay schedules or disable them in inactive repositories; check Actions if the queue's refresh timestamp stops advancing. Fork maintainers must enable Actions and scheduled workflows themselves.

### Daily maintainer pass

1. Read **Needs review**. Reproduce bugs and group duplicate or conflicting reports.
2. Classify with `bug`, `enhancement`, or `accessibility`. Record a decision in a comment; add `triaged` once reviewed.
3. Move accepted features, fixes, and UX updates to `planned`. Define the acceptance criteria, assign an owner, and choose a milestone when known.
4. Add `in-progress` when implementation starts. Link the implementation pull request or commit.
5. Add a regression test where behavior is testable; check the actual UI for UX changes.
6. Close the report with a release/download link and invite the reporter to retry. Explain duplicate or declined reports rather than implying they shipped.

| Queue section | Source issue state |
|---|---|
| Needs review | Open `feedback`, without a review or work-status label |
| Planned features and updates | Open `feedback` + `planned` |
| In progress | Open `feedback` + `in-progress` (takes precedence over `planned`) |
| Reviewed / not yet committed | Open `feedback` + `triaged`, without a work-status label |
| Recently closed | Closed `feedback` in the last 14 days; not necessarily shipped |

Keep the `feedback` label on source reports. Remove `in-progress` to return work to Planned; remove both work-status labels to return it to Reviewed. The queue includes counts and links to complete filtered lists when a section has more than 15 entries.

The queue body is generated. **Change labels, assignees, milestones, and comments on the source reports**, not its generated lists. Discussion in the queue's comments is preserved. The `feedback-queue` label identifies the managed inbox and should not be applied to unrelated issues.

Automation lists public issue titles and status labels; it does not copy report bodies, send feedback to an LLM, approve suggestions, or implement changes. Maintainers still perform the daily review and choose what to ship.
