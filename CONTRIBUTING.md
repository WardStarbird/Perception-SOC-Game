# Make the next incident

Thanks for helping make GLASSHOUSE clearer, more engaging, and more useful.

## Start with a fork

1. Fork the repository into your account.
2. Clone your fork and create a focused feature branch.
3. Run `npm ci`, then `npm run dev`.
4. Make a small, coherent improvement.
5. Run `npm test` and `npm run build`.
6. Open a pull request explaining the player benefit and how you checked it.

For visual changes, include an actual gameplay screenshot. For desktop changes, also run `npm run build:windows` on Windows and check the packaged executable.

The desktop toolchain targets portable Windows, not Squirrel or macOS installers. Unused peer installer backends are omitted, and archive/glob dependencies are pinned to maintained versions. Review those choices and test the packaged app before adding another target.

## Good contributions

- Short, understandable story beats and encounters.
- Accessibility, input, readability, or performance improvements.
- Original art, audio, and effects.
- Dated, primary-source threat lessons.
- Reproductions of bugs on different browsers or Windows devices.

## Keep the learning trustworthy

- Link public sources and include their publication or review dates.
- Separate observed actor behavior from tooling capabilities and fictional game mechanics.
- Do not imply that game powers are real Microsoft Perception capabilities.
- Keep high-impact security decisions human-controlled in the explanation.
- Do not add real payloads, scanning, live tenant access, telemetry collection, secrets, or private documents.
- Use original or appropriately licensed assets; include required notices.

## Pull-request checklist

- The game remains easy to enter and playable with a mouse.
- Important information is readable; optional detail stays optional.
- Existing datacenter-health, pause, support, and navigation behavior remains intact unless the PR explicitly changes it.
- Relevant tests cover new behavior, and the build passes.
- Screenshots and logs contain no personal or customer data.

The root project has no selected reuse license yet. Please check with the maintainer before redistributing a modified build or using it commercially. Third-party licenses remain in force.
