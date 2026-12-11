# GLASSHOUSE / Game and intelligence guide

Protect with SOC with Perception

**GLASSHOUSE: Signal War / Caldova: Perception** is a story-led, isometric action game built with Three.js and Vite. You are **Kadji Bell, CISO of Caldova**, actively leading a fictional Red response team while directing Blue and Green support. Mission 01 deploys **Protect Against a Threat** against ARTEX-inspired attack paths and an Onyx Sleet game proxy.

Public threat reporting informs the lessons; combat, shields, instant repairs, difficulty ratings, and the adaptive boss are fictional. This is not a reenactment of an Onyx Sleet intrusion or an official Microsoft product. Real Perception role descriptions and dated sources are available in optional Intel.

This is a gameplay prototype, **not an Unreal Engine project or an Xbox build**. It uses no Xbox services, real security telemetry, external game assets, or offensive security functionality. The Xbox CLI is not required.

## Play

[Play GLASSHOUSE: Signal War](https://wardstarbird.github.io/Perception-SOC-Game/) in a desktop WebGL2-capable browser. Choose **LEARN TO PLAY**, or **LAUNCH PLAYBOOK** to configure a session; pause whenever you want.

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

The opening uses a separate cinematic tableau, not the gameplay warehouse as a menu backdrop. **LAUNCH PLAYBOOK** opens the searchable catalog. Only **Protect against a threat** is available; **Project Illume** replaces Triage alert as a coming-soon card, and the other playbooks remain disabled.

Selecting the available playbook opens a review screen with **Tool Profile: ARTEX** and four reference roles: Threat Intelligence, Recon, Detection Authoring, and Posture Prioritization. The game starts only when you choose **Start session**. Back returns to the catalog; Cancel, Close, or Escape returns to the title without starting combat. These are simulated inputs and role descriptions, not a live product connection.

**LEARN TO PLAY** remains a separate front-page action. One short radio beat explains the current threat and next useful action. No keyboard memorization is required.

The safe, self-paced **tutorial** highlights one action at a time: move to the light, mark a target, use Pulse, intercept a volley, restore the app, deploy a swarm, then pause and inspect. Services are selected for you in the tutorial. The incident resets integrity and cooldowns; **Skip** is available on the coach panel.

Choose **Easy, Normal, or Hard on the title screen** before launching. Normal is the default. Each level changes the number and arrival rate of threats, concurrent pressure, damage, and final boss integrity.

| Difficulty | Wave 1 / 2 / 3 threats | Concurrent threat cap | Boss integrity |
|---|---|---|---|
| Easy | 4 / 6 / 5 | 4 | 700 |
| Normal | 6 / 9 / 7 | 5 | 900 |
| Hard | 8 / 12 / 10 | 8 | 1,100 |

These are datacenter-wave totals; the boss is a separate final encounter. The opening still pressures Identity and Apps simultaneously, with short radio instructions. Idle teams cannot win for you. Automated policies making decisions every 1.5 seconds can win all three levels; this is not a human completion-time or fun benchmark.

## Controls

| Input | Action |
| --- | --- |
| Click floor | Move Kadji along a route around racks and the core |
| Click threat / threat label during live play | Mark for Red; automatically approach and attack |
| Click threat while paused / optional threat list | Inspect only; explicitly queue an attack in Intel if wanted |
| Click asset / numbered top health indicator | Override automatic support targeting; click again to return to automatic. Inspect while paused |
| WASD / arrow keys | Direct screen-relative movement; S is backward. X remains a legacy backward alias |
| Mouse wheel / on-screen + and minus buttons | Zoom the isometric view |
| E | Red Breach Pulse |
| Shield / 2 | Protect the most pressured destination, or your selected override |
| Repair / 3 | Repair the most damaged destination, or your selected override |
| 1 / numpad 1 | Deploy 24 temporary Red reinforcements |
| F | Toggle automatic fire |
| Q / Hold Red | Clear the Red mark and stop standing team fire; summoned swarms remain autonomous |
| Space / Escape / P | Pause or resume |
| H / Controls | Open the field guide; live combat pauses |
| I / Intel | Open Blue's dossier; live combat pauses |
| Sound off / on | Opt into original procedural ambience and combat cues |

No mouse capture or aiming is required. Kadji remains the playable Red lead. Inspection does not change Red's existing combat order. While paused, explicitly choose **Queue attack for Red** to change it, or queue a movement destination. **Hold Red** is also available in Intel to revoke a queued attack without resuming. It cancels pursuit but preserves a separately ordered retreat route. Combat abilities execute only after resuming. Switching away from the browser also pauses live play.

Small colored/numbered markers identify the services without floating name cards. Match **1 Identity**, **2 Public app**, **3 Data vault**, **4 Recovery**, and **P Perception Core** to the top health indicators. Only the current wave's protected services appear there. Click an indicator to direct support; click again to restore automatic targeting. Paused clicks inspect.

## Validation scope

The automated suite covers active-service integrity, progressive server activation, wave accounting, balanced swarm assignment, three difficulty wins, duel entry/bounds, typed attack tells, title-agent visibility, story, feedback, navigation, tutorial payoffs, pause/reduced motion, graphics, and desktop boundaries.

Native-time browser checks exercise the complete tutorial, wrong support destinations, inspection versus queued attacks, cease-fire controls, and off-camera marker placement. Desktop HUD checks measure the clipped rectangle union of visible HUD surfaces and world labels at 1280x720 and 1440x900 against a 70% unobstructed-playfield target. Optional paused dialogs are intentionally excluded.

A native-time Normal browser run cleared all three progressive waves and the separate duel in **02:02**, observed password sprays and a live web-shell cable, and then completed all six tutorial lessons without uncaught errors. The simulation clock was not modified. These automated reference runs are not customer completion-time or fun benchmarks.

AI security/gamer personas informed this pass and its follow-up fixes. Their source/screenshot assessments are not human customer playtesting, measured fun, accessibility certification, or broad hardware-performance validation.

## Mission

Deploy as **Red**, with four persistent Red, four Blue, and four Green game agents. Red teammates hold fire until you mark a threat; inspecting one is not a mark. Blue and Green provide modest local support, concentrated at the destination you command. Their one-click actions recommend a destination from current pressure, damage and existing shields; selecting an asset overrides that recommendation. Cooldowns are independent, so shielding does not prevent an immediate repair.

The story moves from borrowed identities to an application foothold and a directing signal. A marked threat gets the relevant short explanation rather than an unrelated instruction. Persistent web-shell cables, three-stream password sprays, exploit chevrons, scanning rings, and violet boss signals lead to the attacked resource. Charge rings and top health warnings reinforce that destination. These are visual game metaphors, not real network topology or offensive functionality.

Wave 1 protects **Identity, Public App, and Perception Core**. Wave 2 activates **Data Vault**; wave 3 adds **Recovery Server**. **Datacenter health is the lowest integrity among active critical services.** A dormant server is not targeted and cannot be selected for support. Losing any active service ends the mission.

Wave banners announce each arrival and clearance. The counter separates active threats, queued arrivals, actual neutralizations, and threats left. It resets for each wave; it does not count merely spawning an enemy as clearing it.

After wave 3, time waits at **Enter duel chamber**. Secured servers retain their integrity outside combat. Kadji and the teams move into a distinct, bounded arena for the Onyx Sleet proxy duel. The Core uplink carries its integrity into this fight and can still be shielded/repaired; abilities and Swarm recharge for the new encounter. No extra enemies spawn in the duel. Victory requires containing the proxy, not simply clearing wave 3. Kadji has no separate personal health pool.

**Shots never consume service integrity.** Player, standing Red and swarm fire are counted for the response report, but do not spend a shared health resource. Weapon heat and cooldowns create the firing rhythm.

Hostile attacks reduce the targeted service's integrity after its own shield absorbs what it can. Racks block shots and movement. Threat tethers, charge rings and service warnings show where incoming damage is aimed.

- **Red / Breach Pulse:** stronger carbine; deals 100 damage to each enemy within 14 arena units.
- **Blue / Aegis Field:** creates an 80-point shield for eight seconds at **one recommended or chosen active service**. Electric-blue helmets, hexagonal markers, fields, and UI distinguish Blue.
- **Green / Restore Protocol:** restores up to 40 integrity at **one chosen active service**. It can also restore 10 points of that service's existing active shield. Lime helmets, cross markers, and repair motes distinguish Green.

Cooldowns persist independently within an encounter: Red 14 seconds, Blue 16, Green 18. Service integrity caps at 100. The carbine overheats at 100 heat and unlocks after cooling to 30. Cleared waves provide ten seconds of breathing room on Easy, eight on Normal, or six on Hard. Victory awards a core-integrity score bonus.

### Agent swarms

Press **1** to deploy **24 additional Red agents for 8 seconds**, with a **30-second cooldown**. The twelve original playbook agents remain when reinforcements leave.

- **Red:** standing teammates support your mark. Temporary swarms divide evenly across active threats, independently of your mark, and rebalance when threats arrive or fall. Agents still travel around cover and need a clear shot; an assignment is not an instant kill.
- **Blue:** agents maintain small local shields. A commanded field protects only its chosen destination; another asset cannot borrow that shield.
- **Green:** agents repair their assigned service and existing active shield.

Each service's shield caps independently at 100 points. Green can repair an active field but cannot create one. Digital allies do not have individual health pools or block your shots. Pause freezes combat, movement, and cooldowns. Redeployment resets the operation.

The debrief separates Kadji's and Red's neutralizations, Blue's absorbed damage and Green's actual restored integrity. It credits only work that occurred and reports time, datacenter health, shots fired and techniques encountered.

### Threat profiles and TTP labels

Up to four priority threats carry plain-language names, selectable ATT&CK labels and health bars; a marked or inspected threat takes priority. Dashed tracking markers keep off-camera targets actionable. Labels are placed around the actual HUD and each other rather than over the controls. Blue's tracking labels remain visible through racks; shots and movement still respect cover. Practice clusters share a label instead of stacking five plates. Optional Intel pauses the world and separates reported facts, game interpretation and counterplay.

| Threat / game difficulty | Verified technique | Gameplay interpretation |
| --- | --- | --- |
| ARTEX Scout / Low | [T1595: Active Scanning](https://attack.mitre.org/techniques/T1595/) | Stand-off probes attack from seven units away. |
| Credential Sprayer / Elevated | [T1110.003: Password Spraying](https://attack.mitre.org/techniques/T1110/003/) | Targets identity infrastructure with three-hit bursts at range. |
| ARTEX Exploiter / High | [T1190: Exploit Public-Facing Application](https://attack.mitre.org/techniques/T1190/) | Fast attacks prioritize public apps; 20% of damage penetrates shields. |
| Web Shell Anchor / Severe | [T1505.003: Web Shell](https://attack.mitre.org/techniques/T1505/003/) | 40% armor; regenerates six health per second after two seconds without a hit. Red's pulse bypasses armor. |
| Onyx Sleet proxy / Critical | [G0138: Andariel / Onyx Sleet actor](https://attack.mitre.org/groups/G0138/) | Separate-chamber duel against the Core uplink; accelerates below half health. No endless reinforcements. |

These are deliberately different combat rules, not real exploits, measured success rates, or official ATT&CK severity ratings. The four techniques are ARTEX capability mappings, **not an asserted Onyx Sleet campaign chain**. Microsoft's password-spraying example concerns Storm-0940. Its Onyx Sleet reporting assesses PDF-lure creation as highly likely AI-assisted while describing human-directed operations. [T1566.001: Spearphishing Attachment](https://attack.mitre.org/techniques/T1566/001/) belongs to that actor intelligence, not to the boss's powers or the list of simulated techniques.

### Datacenter

The gameplay camera is **true isometric**: equal X/Y/Z viewing offsets give a 35.264-degree elevation and equal projected axis scales. Camera tests check equal scale, 120-degree axis separation and ground picking after resize/zoom. The title uses its own cinematic perspective camera and animated hero/adversary tableau.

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
