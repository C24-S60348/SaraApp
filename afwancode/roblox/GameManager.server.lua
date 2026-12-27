--[[
  GameManager.server.lua  (ServerScriptService)
  Ular Ular - Snake & Ladder Quiz (multiplayer turn manager)

  What this does (server = referee, anti-cheat):
  - Tracks players, turn order, tile positions
  - Rolls dice on the server (client never decides dice)
  - Moves players tile-by-tile and broadcasts updates
  - Detects snake/ladder tiles and asks a question
  - Validates answers on the server and applies the rule:
      LADDER + correct = climb up     | LADDER + wrong = stay
      SNAKE  + correct = safe (stay)  | SNAKE  + wrong = slide down
  - Checks win condition

  SETUP (Roblox Studio):
  1. ReplicatedStorage: add Folder "Remotes" with RemoteEvents:
       RollDice, SubmitAnswer, GameState (and optionally RequestState)
     Add ModuleScripts: BoardConfig, QuestionBank
  2. ServerScriptService: add this Script
  3. StarterGui: add the ScreenGui + LocalScript (see UI.client.lua)
  4. Workspace: add Folder "Board" containing tile Parts named 1..100
     (each tile is a BasePart whose Position is where players stand)
]]

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local BoardConfig = require(ReplicatedStorage:WaitForChild("BoardConfig"))
local QuestionBank = require(ReplicatedStorage:WaitForChild("QuestionBank"))

local Remotes = ReplicatedStorage:WaitForChild("Remotes")
local RollDice = Remotes:WaitForChild("RollDice")
local SubmitAnswer = Remotes:WaitForChild("SubmitAnswer")
local GameState = Remotes:WaitForChild("GameState")

-- ===================== GAME STATE =====================
local playersInOrder = {} -- {Player, ...}
local state = {}          -- [userId] = { tile = number, name = string }
local turnIndex = 1
local phase = "waiting"   -- waiting | rolling | moving | question | gameover
local activeQuestion = nil -- { userId, tile, type="ladder"|"snake", answer=number, dest=number }

local function getCurrentPlayer()
	return playersInOrder[turnIndex]
end

local function tileCount()
	return BoardConfig.TileCount or 100
end

local function getTilePart(n)
	local board = workspace:WaitForChild("Board")
	local tiles = board:WaitForChild("Tiles")
	return tiles:FindFirstChild(tostring(n))
end

local function getTilePosition(n)
	local part = getTilePart(n)
	if part and part:IsA("BasePart") then
		-- stand on top of the tile
		return part.Position + Vector3.new(0, 3, 0)
	end
	-- fallback: line tiles up if you haven't built the board yet
	local size = 6
	local row = math.floor((n - 1) / 10)
	local col = (n - 1) % 10
	if row % 2 == 1 then col = 9 - col end
	return Vector3.new(col * size, 3, -row * size)
end

local function broadcast(action, payload)
	payload = payload or {}
	payload.action = action
	payload.phase = phase
	payload.turnUserId = getCurrentPlayer() and getCurrentPlayer().UserId or nil
	payload.tiles = {}
	for _, p in ipairs(playersInOrder) do
		local s = state[p.UserId]
		if s then
			payload.tiles[tostring(p.UserId)] = { tile = s.tile, name = s.name }
		end
	end
	GameState:FireAllClients(payload)
end

local function moveCharacterToTile(player, tile)
	local character = player.Character
	if not character then return end
	local hrp = character:FindFirstChild("HumanoidRootPart")
	if hrp and hrp:IsA("BasePart") then
		hrp.CFrame = CFrame.new(getTilePosition(tile))
	end
end

local function advanceTurn()
	if #playersInOrder == 0 then return end
	turnIndex = (turnIndex % #playersInOrder) + 1
	phase = "rolling"
	broadcast("turnChanged", { message = "It's " .. getCurrentPlayer().Name .. "'s turn." })
end

local function finishMove(player, landedTile)
	local s = state[player.UserId]
	if not s then return end

	-- WIN CHECK
	if landedTile >= tileCount() then
		s.tile = tileCount()
		moveCharacterToTile(player, s.tile)
		phase = "gameover"
		broadcast("winner", { winnerUserId = player.UserId, winnerName = player.Name, message = player.Name .. " wins!" })
		return
	end

	-- SNAKE / LADDER CHECK
	local ladderDest = BoardConfig.Ladders[landedTile]
	local snakeDest = BoardConfig.Snakes[landedTile]
	local specialType = nil
	local dest = nil

	if ladderDest then
		specialType = "ladder"
		dest = ladderDest
	elseif snakeDest then
		specialType = "snake"
		dest = snakeDest
	end

	if specialType then
		local q = QuestionBank.GetRandom()
		activeQuestion = {
			userId = player.UserId,
			tile = landedTile,
			type = specialType,
			answer = q.answer, -- correct choice index (1-based)
			dest = dest,
		}
		phase = "question"
		-- Send question ONLY to the player who must answer (no correct answer leaked)
		GameState:FireClient(player, {
			action = "question",
			phase = phase,
			turnUserId = player.UserId,
			question = {
				text = q.q,
				choices = q.choices,
				type = specialType,
				tile = landedTile,
			},
		})
		-- Tell others what's happening
		for _, other in ipairs(playersInOrder) do
			if other.UserId ~= player.UserId then
				GameState:FireClient(other, {
					action = "questionWait",
					phase = phase,
					turnUserId = player.UserId,
					message = player.Name .. " landed on a " .. specialType .. " and is answering a question...",
				})
			end
		end
		return
	end

	-- NORMAL TILE
	phase = "rolling"
	broadcast("landedNormal", { userId = player.UserId, tile = landedTile, message = player.Name .. " landed on tile " .. landedTile .. "." })
	advanceTurn()
end

-- ===================== DICE ROLL =====================
RollDice.OnServerEvent:Connect(function(player)
	if phase ~= "rolling" then return end
	local current = getCurrentPlayer()
	if not current or current.UserId ~= player.UserId then return end
	local s = state[player.UserId]
	if not s then return end

	phase = "moving"
	local roll = math.random(1, 6)
	broadcast("diceRolled", { userId = player.UserId, roll = roll, message = player.Name .. " rolled a " .. roll .. "!" })

	-- move step by step
	local target = math.min(s.tile + roll, tileCount())
	for t = s.tile + 1, target do
		s.tile = t
		moveCharacterToTile(player, t)
		broadcast("movedStep", { userId = player.UserId, tile = t })
		task.wait(0.35) -- step animation pacing
	end

	finishMove(player, s.tile)
end)

-- ===================== ANSWER =====================
SubmitAnswer.OnServerEvent:Connect(function(player, choiceIndex)
	if phase ~= "question" then return end
	if not activeQuestion then return end
	if activeQuestion.userId ~= player.UserId then return end
	if typeof(choiceIndex) ~= "number" then return end

	local s = state[player.UserId]
	if not s then return end

	local correct = (choiceIndex == activeQuestion.answer)
	local qType = activeQuestion.type
	local dest = activeQuestion.dest
	local fromTile = s.tile
	local message = ""

	if qType == "ladder" then
		if correct then
			s.tile = dest
			moveCharacterToTile(player, s.tile)
			message = "Correct! " .. player.Name .. " climbs the ladder to tile " .. dest .. "!"
		else
			-- stay where you are (no climb)
			message = "Wrong! " .. player.Name .. " stays on tile " .. fromTile .. " (no climb)."
		end
	elseif qType == "snake" then
		if correct then
			-- safe, stay
			message = "Correct! " .. player.Name .. " is safe and stays on tile " .. fromTile .. "."
		else
			s.tile = dest
			moveCharacterToTile(player, s.tile)
			message = "Wrong! " .. player.Name .. " slides down the snake to tile " .. dest .. "!"
		end
	end

	local answeredUserId = player.UserId
	local finalTile = s.tile
	activeQuestion = nil

	-- show result to everyone
	broadcast("questionResult", {
		userId = answeredUserId,
		correct = correct,
		qType = qType,
		fromTile = fromTile,
		tile = finalTile,
		message = message,
	})

	task.wait(1.2)

	-- after result, check win or continue
	if finalTile >= tileCount() then
		phase = "gameover"
		broadcast("winner", { winnerUserId = answeredUserId, winnerName = player.Name, message = player.Name .. " wins!" })
		return
	end

	advanceTurn()
end)

-- ===================== PLAYERS =====================
local function startGame()
	turnIndex = 1
	phase = "rolling"
	broadcast("gameStart", { message = "Game started! " .. getCurrentPlayer().Name .. " goes first." })
end

Players.PlayerAdded:Connect(function(player)
	table.insert(playersInOrder, player)
	state[player.UserId] = { tile = 1, name = player.Name }

	player.CharacterAdded:Connect(function()
		task.wait(0.2)
		local s = state[player.UserId]
		if s then moveCharacterToTile(player, s.tile) end
	end)

	-- auto-start when 2+ players; for solo testing you can lower this to 1
	if #playersInOrder >= 2 and phase == "waiting" then
		startGame()
	else
		broadcast("playerJoined", { message = player.Name .. " joined (" .. #playersInOrder .. " players)." })
		-- helpful for solo Studio testing:
		if #playersInOrder == 1 and phase == "waiting" then
			broadcast("waiting", { message = "Waiting for players... (solo test: set min players to 1 in GameManager)" })
		end
	end
end)

Players.PlayerRemoving:Connect(function(player)
	for i, p in ipairs(playersInOrder) do
		if p.UserId == player.UserId then
			table.remove(playersInOrder, i)
			if turnIndex > #playersInOrder then turnIndex = 1 end
			break
		end
	end
	state[player.UserId] = nil
	broadcast("playerLeft", { message = player.Name .. " left the game." })
	if #playersInOrder == 0 then
		phase = "waiting"
		turnIndex = 1
	end
end)

-- If you want solo testing, uncomment this to auto-start with 1 player after a short wait:
-- task.delay(5, function()
-- 	if phase == "waiting" and #playersInOrder >= 1 then startGame() end
-- end)
