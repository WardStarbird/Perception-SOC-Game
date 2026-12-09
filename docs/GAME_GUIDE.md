# GLASSHOUSE / Game and intelligence guide

Protect with SOC with Perception

**GLASSHOUSE: Signal War / Caldova: Perception** is a story-led, isometric action game built with Three.js and Vite. You are **Kadji Bell, CISO of Caldova**, actively leading a fictional Red response team while directing Blue and Green support. Mission 01 deploys **Protect Against a Threat** against ARTEX-inspired attack paths and an Onyx Sleet game proxy.

Public threat reporting informs the lessons; combat, shields, instant repairs, difficulty ratings, and the adaptive boss are fictional. This is not a reenactment of an Onyx Sleet intrusion or an official Microsoft product. Real Perception role descriptions and dated sources are available in optional Intel.

This is a gameplay prototype, **not an Unreal Engine project or an Xbox build**. It uses no Xbox services, real security telemetry, external game assets, or offensive security functionality. The Xbox CLI is not required.

## Play

[Play GLASSHOUSE: Signal War](https://wardstarbird.github.io/Perception-SOC-Game/) in a desktop WebGL2-capable browser. No installation or sign-in is needed. Click **TAKE COMMAND**; pause whenever you want.

## Run

Requires a current Node.js LTS release compatible with Vite (Node 22.12+).

```powershell
git clone https://github.com/WardStarbird/Perception-SOC-Game.git
Set-Location Perception-SOC-Game
npm ci
npm run dev
```

Open the localhost URL printed by Vite. Use a desktop browser with WebGL2 and hardware acceleration enabled.

The launch buttons become available only after the first successful 3D render. A rendering or context failure is shown explicitly rather than leaving a working-looking HUD over an empty scene. Browsers without HDR color-buffer support use clearly labeled standard lighting without bloom; the game rules are identical.

```powershell
npm test
npm run build
npm run preview
```

The [Pages workflow](../.github/workflows/pages.yml) tests and builds `main` for the repository's URL, then publishes the static game. Repository **Settings / Pages / Source** must be **GitHub Actions**. Deployment uses GitHub's built-in token, not a stored personal token or a game backend.

## Start here

The title has one primary action: **TAKE COMMAND**. It starts the incident immediately, not a briefing or a mandatory tutorial. One short radio beat explains the current threat and the next useful action. Click a threat to move into range and fire; click Shield or Repair for help. No keyboard memorization is required.

**Practice** is available in Controls. This safe, self-paced bay demonstrates movement, marking, a three-target Pulse, an actual intercepted volley, targeted repair, a five-target swarm, and paused inspection. Deploying the incident resets practice costs, damage, and cooldowns. Intel and detailed controls are optional and pause the world.

**Guided** is the default mission: slower arrivals and movement, a four-hostile cap, longer attack warnings, reduced damage, and ten-second breathers. The opening pressures Identity and Apps simultaneously: choose which attacker Red contains and where support buys time. Idle teams cannot win for you. Directed play is tested to win within five simulation minutes; the reference strategy takes about three. This is not a measured customer success rate. **Challenge** retains the faster, less forgiving combat rules.

## Controls

| Input | Action |
| --- | --- |
| Click floor | Move Kadji along a route around racks and the core |
| Click threat / threat label during live play | Mark for Red; automatically approach and attack |
| Click threat while paused / optional threat list | Inspect only; explicitly queue an attack in Intel if wanted |
| Click asset / asset status / Kadji | Override automatic support targeting; click again to return to automatic. Inspect while paused |
| Arrow keys / W A D X | Optional direct, screen-relative movement; X is backward |
| Mouse wheel / on-screen + and minus buttons | Zoom the isometric view |
| E / 1 | Red Breach Pulse |
| Shield / 2 | Protect the most pressured destination, or your selected override |
| Repair / 3 | Repair the most damaged destination, or your selected override |
| S | Deploy 24 temporary Red reinforcements |
| F | Toggle automatic fire |
| Q / Hold Red | Clear the Red mark and stop standing team fire; summoned swarms remain autonomous |
| Space / Escape / P | Pause or resume |
| H / Controls | Open the field guide; live combat pauses |
| I / Intel | Open Blue's dossier; live combat pauses |
| Sound off / on | Opt into original procedural ambience and combat cues |

No mouse capture or aiming is required. Kadji remains the playable Red lead. Inspection does not change Red's existing combat order. While paused, explicitly choose **Queue attack for Red** to change it, or queue a movement destination. **Hold Red** is also available in Intel to revoke a queued attack without resuming. It cancels pursuit but preserves a separately ordered retreat route. Combat abilities execute only after resuming. Switching away from the browser also pauses live play.

## Validation scope

The automated suite covers the shared economy, player-led targeting, suggested support destinations and explicit overrides, fictional boss adaptation, story priorities, unobstructed label placement, combat profiles, practice payoffs, navigation, pause/reduced-motion behavior, graphics helpers, an idle loss, and a directed guided win within five simulation minutes.

Native-time browser checks exercise the complete tutorial, wrong support destinations, inspection versus queued attacks, cease-fire controls, and off-camera marker placement. Desktop HUD checks measure the clipped rectangle union of visible HUD surfaces and world labels at 1280x720 and 1440x900 against a 70% unobstructed-playfield target. Optional paused dialogs are intentionally excluded.

An isolated native-speed Edge walkthrough won using mouse input in **02:59** of game time, exercised all three chapters and the proxy encounter, and reported no uncaught browser errors. Sampled active scenes retained over 76% unobstructed playfield. This automated reference run is not a customer completion-time or fun benchmark.

AI security/gamer personas informed this pass and its follow-up fixes. Their source/screenshot assessments are not human customer playtesting, measured fun, accessibility certification, or broad hardware-performance validation.

## Mission

Deploy as **Red**, with four persistent Red, four Blue, and four Green game agents. Red teammates hold fire until you mark a threat; inspecting one is not a mark. Blue and Green provide modest local support, concentrated at the destination you command. Their one-click actions recommend a destination from current pressure, damage and existing shields; selecting an asset overrides that recommendation. Cooldowns are independent, so shielding does not prevent an immediate repair.

The story moves from borrowed identities to an application foothold and a directing signal. A marked threat gets the relevant short explanation rather than an unrelated instruction. Incoming attack tethers and charge rings show which destination is threatened. The final proxy periodically redirects pressure away from strong shields and active recovery, then chooses supporting enemies for that opening. This is transparent rule-based game behavior, not a claim that Onyx Sleet learns during an intrusion.

Survive three attack phases while keeping the **identity gateway**, **public app cluster**, **network core**, and your **Perception Budget** above zero. Asset integrity is tracked separately: compromising any critical asset ends the mission. Your budget is your agent's health: every run starts with **$10,000**.

**SCUs are ammunition.** Each fired round, including player, permanent Red, and swarm gunfire, consumes one SCU and deducts **$6.00** from that same budget. Cooldown, overheating, and insufficient-funds attempts consume neither funds nor SCUs. The compact health display shows recent budget changes; the debrief reports total simulated SCU spending. Less than $6 remaining prevents firing; reaching $0 ends the mission immediately. **All amounts are game assumptions, not product pricing, real consumption measurements, or effectiveness promises.** There is no billing or purchase integration.

Threat attacks drain budget too: each base agent damage point costs $100, with Guided applying a 35% damage multiplier. For example, an unshielded scout hit costs $245 in Guided or $700 in Challenge. Asset damage affects that asset's integrity instead. Racks block shots and movement. Enemy intent rings and asset warnings telegraph incoming attacks.

- **Red / Breach Pulse:** stronger carbine; deals 100 damage to each enemy within 14 arena units.
- **Blue / Aegis Field:** creates an 80-point shield for eight seconds at **one recommended or chosen destination**: Identity, Apps, Core, or Kadji. It never refunds budget or protects the entire organization at once.
- **Green / Restore Protocol:** restores up to 40 integrity at **one chosen asset**, or up to $1,000 of health budget when Kadji is explicitly selected. It can also restore 10 points of that destination's existing active shield.

Each team's cooldown persists independently: Red 14 seconds, Blue 16, Green 18. Personal Green recovery is capped at the starting $10,000 and does not erase gross SCU spending. There are no passive budget refunds or phase-clear refunds. The carbine overheats at 100 heat and unlocks after cooling to 30. Cleared phases provide a ten-second breather in Guided or four seconds in Challenge. Victory awards a core-integrity score bonus.

### Agent swarms

Press **S** to deploy **24 additional Red agents for 8 seconds**, with a **30-second cooldown**. The twelve original playbook agents remain when reinforcements leave.

- **Red:** standing teammates support your mark; temporary swarms seek hostiles autonomously. Both navigate around racks and spend shared SCUs. Shots respect cover.
- **Blue:** agents maintain small local shields. A commanded field protects only its chosen destination; another asset cannot borrow that shield.
- **Green:** agents repair their assigned system and existing active shield. Only an explicit personal Green command restores health budget.

Blue and Green support actions consume no SCUs. Each destination's shield caps independently at 100 points. Green can repair an active field but cannot create one. Digital allies do not have individual health pools or block your shots. Pause freezes combat, movement, and cooldowns. Redeployment resets the operation.

The debrief separates Kadji's and Red's neutralizations, Blue's absorbed damage, and Green's actual restored integrity and simulated-budget recovery. It says when no repairs were needed rather than claiming damage was repaired. It also reports time, budget, simulated SCU spending, and TTPs encountered.

### Threat profiles and TTP labels

Up to four priority threats carry plain-language names, selectable ATT&CK labels and health bars; a marked or inspected threat takes priority. Dashed tracking markers keep off-camera targets actionable. Labels are placed around the actual HUD and each other rather than over the controls. Blue's tracking labels remain visible through racks; shots and movement still respect cover. Practice clusters share a label instead of stacking five plates. Optional Intel pauses the world and separates reported facts, game interpretation and counterplay.

| Threat / game difficulty | Verified technique | Gameplay interpretation |
| --- | --- | --- |
| ARTEX Scout / Low | [T1595: Active Scanning](https://attack.mitre.org/techniques/T1595/) | Stand-off probes attack from seven units away. |
| Credential Sprayer / Elevated | [T1110.003: Password Spraying](https://attack.mitre.org/techniques/T1110/003/) | Targets identity infrastructure with three-hit bursts at range. |
| ARTEX Exploiter / High | [T1190: Exploit Public-Facing Application](https://attack.mitre.org/techniques/T1190/) | Fast attacks prioritize public apps; 20% of damage penetrates shields. |
| Web Shell Anchor / Severe | [T1505.003: Web Shell](https://attack.mitre.org/techniques/T1505/003/) | 40% armor; regenerates six health per second after two seconds without a hit. Red's pulse bypasses armor. |
| Onyx Sleet proxy / Critical | [G0138: Andariel / Onyx Sleet actor](https://attack.mitre.org/groups/G0138/) | Fictional orchestration: chooses openings around shields/recovery, summons supporting archetypes every 14 seconds in Guided or six in Challenge, and accelerates below half health. |

These are deliberately different combat rules, not real exploits, measured success rates, or official ATT&CK severity ratings. The four techniques are ARTEX capability mappings, **not an asserted Onyx Sleet campaign chain**. Microsoft's password-spraying example concerns Storm-0940. Its Onyx Sleet reporting assesses PDF-lure creation as highly likely AI-assisted while describing human-directed operations. [T1566.001: Spearphishing Attachment](https://attack.mitre.org/techniques/T1566/001/) belongs to that actor intelligence, not to the boss's powers or the list of simulated techniques.

### Datacenter

The orthographic camera is **true isometric**: equal X/Y/Z viewing offsets give a 35.264-degree elevation and equal projected axis scales. Camera tests check equal scale, 120-degree axis separation, and correct ground picking after resize/zoom. The closer default framing and zoom controls keep Kadji prominent.

The original **Glasshouse** diorama replaces green code rain with midnight-blue architecture, glass asset vaults, a faceted Perception prism, layered floor panels and flowing signal conduits. Warm ivory and cyan identify friendly systems; hostile constructs use angular ultraviolet/magenta silhouettes. Pods between the camera and Kadji fade without changing collision or cover.

Kadji has a larger ivory/coral silhouette, a cyan friendly halo, articulated movement and a coat. Hostiles have separate silhouettes, charge arcs and impact tells. Combat uses bounded pools of beams, sparks, fragments, pulses, repair crosses and arrival effects, with shield ripples and subtle camera impact. HDR bloom is restrained; standard lighting remains supported.

Optional Web Audio supplies original synthesized ambience and action cues. Sound is off until explicitly enabled, pauses with the operation, and requires no downloaded audio or service. No film frames, logos, characters, music, or other movie assets are used.

Tactical pause freezes character poses, effects, data motion, and ambient animation. Reduced-motion preferences suppress decorative motion and particle bursts. This is procedural browser 3D, not an Unreal-quality photorealistic asset pack.

Ambient fill, floor contrast, and material highlights are tuned for a readable datacenter rather than a black silhouette. Frame timing starts from the first animation callback and clamps backwards timestamps to zero, preventing a negative startup delta from breaking animated data paths. HDR post-processing does not require multisampled floating-point buffers.

### Caldova theme

The setting is **Caldova SOC Center**, with **Kadji Bell as CISO and Red lead**, based on the user's supplied demo story. The linked security-team deck required Microsoft sign-in and was not readable in this session; other branding and unnamed team identities remain provisional rather than invented from the deck.

Rajdhani display type, IBM Plex Sans body text, and IBM Plex Mono tactical labels are self-hosted through Fontsource, with no Segoe or remote Google Fonts dependency. The unmodified font redistribution licenses are included in [public/licenses](../public/licenses/) and copied into the production build.

### Intelligence sources

Reporting and product-role descriptions were reviewed on **December 9, 2026**; the central fact/source catalog is [src/intel.js](../src/intel.js).

- [Microsoft Threat Intelligence: ARTEX framework analysis, November 25, 2026](https://www.microsoft.com/en-us/security/blog/2026/11/25/what-defenders-need-to-know-artex-agentic-ai-framework-threat-actors-abuse/).
- [Microsoft Threat Intelligence: North Korean AI adoption, October 29, 2026](https://www.microsoft.com/en-us/security/blog/2026/10/29/tracking-ai-adoption-in-north-korean-threat-actor-tradecraft/).
- [MITRE ATT&CK: Andariel / Onyx Sleet, G0138](https://attack.mitre.org/groups/G0138/).
- [Google Threat Intelligence: agentic threat activity, November 16, 2026](https://cloud.google.com/blog/topics/threat-intelligence/agentic-threat-activity-crosses-a-significant-threshold).
- [Microsoft Learn: Perception overview, updated December 3, 2026](https://learn.microsoft.com/en-us/security/agentic-security/agentic-security-overview).
- [Microsoft Learn: supervise agentic work, updated December 3, 2026](https://learn.microsoft.com/en-us/security/agentic-security/agentic-security-supervise-work).

**Game roles are a metaphor, not the product contract.** Real Perception Red agents simulate attacker behavior and map exposed paths; the documented Recon Agent is read-only. Blue agents detect, triage and investigate. Green agents prioritize remediation/hardening, and changes can require review. Humans approve high-impact work. The game's shooting, shields, instantaneous recovery and adaptive boss do not claim those product capabilities or guaranteed outcomes.

The simulation, fonts, sound and game assets run locally. Game agents are scripted, not live LLM agents, and no Perception API is connected. Only deliberately opened source links leave the app. No ARTEX code, payloads, scanning, real billing or organization changes are performed.

## Unreal / Xbox follow-up

Use this prototype to validate combat feel, role balance, and the threat-to-enemy metaphor before recreating the systems in Unreal. An Unreal browser delivery path such as [Pixel Streaming](https://dev.epicgames.com/documentation/en-us/unreal-engine/overview-of-pixel-streaming-in-unreal-engine) additionally requires an Unreal application, a GPU-capable host, and streaming infrastructure. Xbox packaging, platform services, and publishing are separate later milestones.
