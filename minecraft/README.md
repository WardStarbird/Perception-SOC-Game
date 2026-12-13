# GLASSHOUSE: Signal War for Minecraft Bedrock (prototype)

A first playable port of the [browser game](../README.md) (v0.4.0) as a Minecraft Bedrock add-on. A game, not a security product.

**Status: server-tested, not yet played.** On Bedrock Dedicated Server 1.26.70.3 the packs load without content errors and a headless session runs end to end: the arena builds, threats spawn, walk to their targets and attack, hits are credited correctly, and both the win and loss paths finish with a report. Not yet checked in the game client: how the mobs and services look, the Playbook menu, right-clicking the role items, and the HUD.

## What is in it

- A 49 x 49 command floor that builds around you.
- Wave 1 of the original: Identity Gateway, Public App Cluster and Perception Core under attack by ARTEX Scouts, Credential Sprayers and ARTEX Exploiters, on Easy, Normal or Hard.
- Three role items: **Breach Pulse** (red), **Aegis Field** (blue), **Restore Protocol** (green), with the original numbers and cooldowns.
- A HUD line with service integrity, wave counters and cooldowns, and a response report at the end.

Not yet: waves 2 and 3, the Web Shell Anchor, the Onyx duel, agent teams, Swarm, tutorial, custom art.

## Install and play

1. Get `Glasshouse-Signal-War.mcaddon`: download it from a [release](https://github.com/WardStarbird/Perception-SOC-Game/releases) newer than v0.4.0, or build it here with `npm ci` and `npm run build` (it lands in `dist/`). Double-click it; Minecraft opens and imports both packs.
2. Create a new world: **Creative**, flat is easiest, cheats on. Under **Behavior Packs** activate *GLASSHOUSE: Signal War* (the resource pack comes with it).
3. In the world you are given a **Playbook**. Use it (right-click) and choose **Build arena here**, then use it again and pick a difficulty.
4. Switch to survival if you want the weapons to feel right: `/gamemode survival`.

Fight threats with the sword and bow. Use the blue or green item while looking at a service to help that one; otherwise it picks the service that needs it most. Threats only attack services, never you.

If the Playbook does nothing, these do the same job: `/scriptevent glasshouse:build`, `/scriptevent glasshouse:start normal`, `/scriptevent glasshouse:reset`, `/scriptevent glasshouse:kit`.

Headless check (no player needed, the area must be loaded, for example by a ticking area): `/scriptevent glasshouse:selftest <x> <y> <z> [easy|normal|hard]` builds and starts a session and logs progress to the content log; `/scriptevent glasshouse:pulse` then fires Shield, Repair and Pulse.

To see script or pack errors, turn on **Settings > Creator > Enable Content Log GUI**.

## How it maps to the original

| Original | Here |
|---|---|
| `../src/game.js` simulation | `packs/BP/scripts/sim.js`, pure and tested with `npm test` |
| Enemies steer and attack in script | Custom mobs whose AI targets only the service entities |
| Service integrity | Script-owned; each service is an end-crystal-style hit target the engine can never destroy |
| Carbine, heat | Vanilla sword and bow |
| Click a health indicator to direct support | Look at the service when using the item |

Threat health is rescaled for Minecraft weapons (20 / 30 / 16). Damage to services, shields, repairs and cooldowns keep the original values.

## Develop

This folder is self-contained: its own `package.json`, tests and [workflow](../.github/workflows/minecraft.yml). The browser game's `npm test` and Pages deploy do not include it, and changes here do not redeploy the browser game. Run these from the `minecraft` folder after `npm ci`:

```powershell
npm test
```

```powershell
npm run check
```

```powershell
npm run build
```

Mob looks reuse Mojang's own skeleton, stray, cave spider and end crystal client definitions under `glasshouse:` identifiers. Built against game 1.26.65, `@minecraft/server` 2.4.0 and `@minecraft/server-ui` 2.0.0.

Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.
