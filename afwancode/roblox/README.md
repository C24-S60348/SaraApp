# Ular Ular — Roblox (Luau) scripts

These scripts match the A–Z plan and the "what to do first" checklist on the website.

## The rule (built into GameManager)
- Land on a **ladder** + question: **Correct** = climb up. **Wrong** = stay.
- Land on a **snake** + question: **Correct** = safe/stay. **Wrong** = slide down.
- Normal tile: no question.

## Files (where to put them in Roblox Studio)

| File in this folder | Roblox Studio location | Type |
|---|---|---|
| `BoardBuilder.server.lua` | Command Bar (paste & run once) OR temporary Script | Script (one-time) |
| `BoardConfig.lua` | `ReplicatedStorage/BoardConfig` | ModuleScript |
| `QuestionBank.lua` | `ReplicatedStorage/QuestionBank` | ModuleScript |
| `GameManager.server.lua` | `ServerScriptService/GameManager` | Script |
| `UI.client.lua` | `StarterGui/GameUI/UI` | LocalScript |

## Quick setup (minimum playable)

1. Open **Roblox Studio** → new **Baseplate**.
2. Run `BoardBuilder.server.lua` from the **Command Bar** (View → Command Bar). This creates the 100-tile board + 4 spawns + the RemoteEvents in `ReplicatedStorage/Remotes`.
3. In `ReplicatedStorage`, create a **ModuleScript** named `BoardConfig` and paste `BoardConfig.lua`.
4. In `ReplicatedStorage`, create a **ModuleScript** named `QuestionBank` and paste `QuestionBank.lua`.
5. In `ServerScriptService`, create a **Script** named `GameManager` and paste `GameManager.server.lua`.
6. In `StarterGui`, create a **ScreenGui** named `GameUI`. Inside it add:
   - `TextLabel` named **StatusLabel** (top of screen)
   - `TextButton` named **RollButton** (text "Roll Dice")
   - `Frame` named **QuestionFrame** (center popup) containing:
     - `TextLabel` **QuestionTitle**
     - `TextLabel` **QuestionText**
     - `TextButton` **Choice1**, **Choice2**, **Choice3**, **Choice4**
7. Put `UI.client.lua` as a **LocalScript** inside `GameUI`.
8. Test: **Test → Players = 2 → Start** (multiplayer simulation). For solo test, uncomment the auto-start block at the bottom of `GameManager.server.lua` or set min players to 1.

## Notes
- The **server** decides dice and validates answers (clients can't cheat by picking the "right" answer locally).
- `QuestionBank` is required by the server only — don't expose answers to LocalScripts.
- The board builder makes a simple 10x10 grid. You can replace tiles with your own 3D models later (keep names `1`..`100`).
- For "we ARE the board player" mode (Version 2), see the guide on the website: the same logic works; you just move the player's character and use a follow camera.
