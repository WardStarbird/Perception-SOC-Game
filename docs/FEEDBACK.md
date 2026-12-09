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

- Review the [open feedback queue](https://github.com/WardStarbird/Perception-SOC-Game/issues?q=is%3Aissue%20is%3Aopen%20label%3Afeedback).
- Reproduce bugs and group duplicate/conflicting reports before changing the game.
- Add `bug` or `enhancement`, agree on a focused change, and assign it to a release.
- Link the implementation pull request or commit to the feedback issue.
- Add a regression test where the behavior is testable; check the actual UI for UX changes.
- Close the issue with the release/download link and invite the reporter to retry.

Feedback is reviewed by maintainers. It does not automatically execute code, change game behavior, or trigger an AI to edit the repository.
