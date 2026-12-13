<p align="center">
  <img src="docs/images/hero.svg" alt="GLASSHOUSE: Signal War. Your AI. Their AI. Your call." width="100%" />
</p>

<p align="center">
  <a href="https://wardstarbird.github.io/Perception-SOC-Game/"><strong>PLAY IN YOUR BROWSER</strong></a>
  &nbsp; / &nbsp;
  <a href="https://github.com/WardStarbird/Perception-SOC-Game/releases/download/v0.4.0/Glasshouse-Signal-War-Windows-x64.exe"><strong>DOWNLOAD WINDOWS .EXE</strong></a>
  &nbsp; / &nbsp;
  <a href="https://github.com/WardStarbird/Perception-SOC-Game/fork"><strong>FORK THE GAME</strong></a>
</p>

<p align="center">
  Isometric action &nbsp; | &nbsp; Story-led security &nbsp; | &nbsp; Mouse-first &nbsp; | &nbsp; Pause anytime
</p>

## Keep Caldova online.

You are **Kadji Bell, Caldova's CISO**, inside a digital command floor. An adversary is borrowing identities, finding exposed applications, and planting a way back in.

Your agents can help. **You choose the priorities.**

**GLASSHOUSE: Signal War / Caldova: Perception** makes security-response trade-offs playable: focus a threat, protect a service, recover from damage, and decide when to unleash your swarm. It is an original game inspired by public threat reporting and the idea of coordinated agentic security.

> **A game, not a security product.** Combat and agent powers are metaphors. No live telemetry, real attacks, LLM backend, billing, or Microsoft Perception connection is involved.

<p align="center">
  <img src="docs/images/gameplay.png" alt="Actual GLASSHOUSE gameplay: Kadji, the Glasshouse command floor, and coordinated agent support." width="100%" />
</p>

## Choose your way in

| | Start playing |
|---|---|
| **Browser** | **[Launch the game](https://wardstarbird.github.io/Perception-SOC-Game/)**. No install or sign-in. Use a desktop browser with WebGL2 and graphics acceleration. |
| **Windows** | **[Download the portable x64 executable](https://github.com/WardStarbird/Perception-SOC-Game/releases/download/v0.4.0/Glasshouse-Signal-War-Windows-x64.exe)**. Download, open, and play. The game and browser runtime are bundled; Node.js is not required. |
| **Minecraft (prototype)** | **[Bedrock add-on](minecraft/README.md)**. All three defense waves in first person with the three role abilities, for Minecraft Bedrock on Windows. A separate, early build: releases after v0.4.0 include `Glasshouse-Signal-War.mcaddon`; until then, build it from the `minecraft` folder. |
| **Source** | **[Fork this repository](https://github.com/WardStarbird/Perception-SOC-Game/fork)** and follow the developer quick start below. |

### Windows review build

- **Windows 10/11, x64.** Portable application; no installer or administrator access is required.
- Game assets work offline after download. Intelligence-source links open in your default browser.
- **Unsigned preview:** Windows or your organization may warn about or block an unsigned executable. Verify the checksum and follow your organization's policy. Do not disable security controls; use the browser version if needed.
- [Release notes and all downloads](https://github.com/WardStarbird/Perception-SOC-Game/releases/tag/v0.4.0) / [SHA-256 checksums](https://github.com/WardStarbird/Perception-SOC-Game/releases/download/v0.4.0/SHA256SUMS.txt).

```powershell
Get-FileHash .\Glasshouse-Signal-War-Windows-x64.exe -Algorithm SHA256
```

Compare the result with the release's `SHA256SUMS.txt`. A checksum verifies file integrity; it is not a trusted-publisher signature.

## How to play in 30 seconds

1. Choose **Easy / Normal / Hard** on the title screen. **Normal** is the default. First time? Try **LEARN TO PLAY**.
2. Choose **LAUNCH PLAYBOOK**, select **Protect against a threat**, review the ARTEX session, then **Start session**.
3. **Click an intruder.** Kadji moves into range and your standing Red team focuses it.
4. **Click Shield or Repair.** Support picks a destination; select a top health indicator to override it.
5. **Click Swarm.** Twenty-four agents split across active threats instead of piling onto your mark.
6. **Pause anytime.** Clear three waves, then **Enter duel chamber** for the final confrontation.

Protect **2 servers + Perception Core**, then **3 + Core**, then **all 4 + Core**. Match the small colored/numbered server markers to their health indicators at the top. Wave counters show active, incoming, contained, and remaining threats. After the floor is secured, face Onyx Sleet in a separate arena while protecting the Core uplink.

| Action | Mouse-first | Optional shortcut |
|---|---|---|
| Move | Click the floor | WASD / arrow keys |
| Focus fire | Click a threat or its label | — |
| Breach Pulse | Click Pulse when targets are close | E |
| Shield / repair | Click the team action | 2 / 3 |
| Deploy 24 reinforcements | Click Swarm | 1 |
| Stop standing Red fire | Click Hold Red | Q |
| Pause / inspect | Click Pause, then a threat | Space |

**Firing never reduces health.** Only hostile damage reduces critical-service integrity. Shielding absorbs damage; Green restores a chosen service. Heat and cooldowns govern the weapons.

<details>
  <summary>See the title screen, tutorial, and final chamber</summary>
  <p><img src="docs/images/title.png" alt="The cinematic GLASSHOUSE title scene, with Launch Playbook and Learn to Play." width="100%" /></p>
  <p><img src="docs/images/tutorial.png" alt="The safe tutorial highlights the next action and shows progress through six lessons." width="100%" /></p>
  <p><img src="docs/images/duel.png" alt="The separate Onyx Sleet duel chamber and Core uplink." width="100%" /></p>
</details>

## Feedback: help build the next release

[![Player feedback. Your signal. Our next mission. Send bugs, feature ideas and gameplay improvements.](docs/images/feedback.svg)](https://github.com/WardStarbird/Perception-SOC-Game/issues/new?template=player-feedback.md)

**[SEND FEEDBACK](https://github.com/WardStarbird/Perception-SOC-Game/issues/new?template=player-feedback.md)** &nbsp; / &nbsp; **[DAILY INBOX & ACTION QUEUE](https://github.com/WardStarbird/Perception-SOC-Game/issues?q=is%3Aissue+is%3Aopen+label%3Afeedback-queue)** &nbsp; / &nbsp; [How we act on it](docs/FEEDBACK.md)

**Found a bug? Want a new feature? Something confusing? Tell us.** Use the link above, or choose **Feedback** while playing to include your game context.

> **Feedback becomes a visible plan.** An automated daily inbox collects reports. Maintainers review them, move accepted features and updates to **Planned**, track **In progress**, and close the loop with release links. Suggestions are not automatically approved or implemented.

GitHub reports are public. No account? **Copy report** in the game and send it to your presenter. Only version and simulated state are included automatically; never include secrets or customer data.

## What makes the fight different?

**An attack chain, not a shooting gallery.** Password spraying pressures Identity. Exposed applications become footholds. Web shells resist a quick cleanup. A fictional orchestrator changes its angle as you protect the organization.

**Your AI, under your direction.** Standing Red agents follow your mark. Temporary swarms divide across all live threats and rebalance as targets arrive or fall. Electric-blue shield operators and lime-green repair operators support one active service at a time.

**Readable, not overwhelming.** Short radio beats explain what's happening. Compact server markers replace floating name cards. Web-shell cables, password-spray streams, exploit chevrons, and target warnings show which resource is being attacked. Detailed intelligence is optional.

**An original digital world.** Glass vaults, a luminous core, midnight-blue architecture, coral/ivory operators, magenta adversaries, and optional synthesized sound. No movie assets or paid asset packs.

### Real intelligence. Fictional combat.

Public Microsoft, MITRE, and Google reporting informs the lessons; the source catalog was reviewed on **December 9, 2026**. ARTEX capability mappings are not presented as a verified Onyx Sleet campaign chain.

Real Microsoft Perception roles also differ from the battlefield metaphor: Red scouts and maps exposure, Blue detects and investigates, Green prioritizes remediation and hardening, and humans approve high-impact work.

**[Read the game guide, technique profiles, and sources](docs/GAME_GUIDE.md)**.

## Fork it. Make the next incident.

Have a better encounter, a clearer story, or a more useful threat lesson? **[Start with a fork](https://github.com/WardStarbird/Perception-SOC-Game/fork).**

Good first contributions:

- Add a sourced threat scenario or a new narrative chapter.
- Improve readability, accessibility, controls, or performance.
- Create original battlefield art, effects, or sound.
- Help test on different GPUs, browsers, and Windows devices.

Small, focused pull requests are welcome. **[Contribution guide](CONTRIBUTING.md)** / **[Report a bug or suggest an idea](https://github.com/WardStarbird/Perception-SOC-Game/issues)**.

### Developer quick start

Requires **Node.js 22.12+** and npm; a current LTS release is recommended.

```powershell
git clone https://github.com/WardStarbird/Perception-SOC-Game.git
Set-Location Perception-SOC-Game
npm ci
npm run dev
```

```powershell
npm test              # Game, story, graphics, desktop asset and link handling
npm run build        # Browser production build
npm run desktop      # Offline desktop preview
npm run build:windows # Portable Windows x64 executable in release\
```

The desktop wrapper uses local bundled assets, a sandboxed renderer, context isolation, no renderer Node access, and an HTTPS source-link allowlist. It does not expose a local HTTP server or install a background service.

### Validation and release automation

**90 automated tests** cover integrity, progressive server activation, three difficulty levels, distributed swarms, the duel chamber, story, controls, feedback, navigation, graphics, and desktop boundaries. Simulated response policies acting every 1.5 seconds can win all three difficulties. A native-time Normal browser run cleared all three waves and the duel in **02:02**, then completed the tutorial, without uncaught errors. Automated reference runs are not customer completion-time or fun benchmarks.

The [Pages workflow](.github/workflows/pages.yml) tests and publishes the browser game. The [Windows release workflow](.github/workflows/windows-release.yml) packages an executable and checksums for published version tags.

AI art, story/UI, and threat-research personas helped build and review this prototype. That is **not human customer playtesting, accessibility certification, or proof of security effectiveness**.

### Licensing and acknowledgements

A project-wide reuse license has **not yet been selected**. GitHub forks, review, and contributions are welcome; confirm licensing with the maintainer before external redistribution or commercial reuse.

Three.js, Vite, Electron, and the bundled fonts retain their respective licenses. Font notices are included in [public/licenses](public/licenses/), in browser builds, and in the desktop bundle.
