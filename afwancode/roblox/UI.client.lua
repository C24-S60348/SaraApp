--[[
  UI.client.lua (LocalScript) -> place in StarterGui/ScreenGui
  Handles the HUD, dice button, question popup, and result messages.

  SETUP (quick way):
  1. In StarterGui, create a ScreenGui named "GameUI"
  2. Inside it, create:
     - TextLabel "StatusLabel" (top, shows turn/message)
     - TextButton "RollButton" (says "Roll Dice")
     - Frame "QuestionFrame" (hidden by default) containing:
         - TextLabel "QuestionTitle"
         - TextLabel "QuestionText"
         - TextButton "Choice1"
         - TextButton "Choice2"
         - TextButton "Choice3"
         - TextButton "Choice4"
  3. Put this LocalScript inside the ScreenGui.
  You can style/position the UI however you like.
]]

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local player = Players.LocalPlayer
local Remotes = ReplicatedStorage:WaitForChild("Remotes")
local RollDice = Remotes:WaitForChild("RollDice")
local SubmitAnswer = Remotes:WaitForChild("SubmitAnswer")
local GameState = Remotes:WaitForChild("GameState")

local gui = script.Parent
local statusLabel = gui:WaitForChild("StatusLabel")
local rollButton = gui:WaitForChild("RollButton")
local questionFrame = gui:WaitForChild("QuestionFrame")
local questionTitle = questionFrame:WaitForChild("QuestionTitle")
local questionText = questionFrame:WaitForChild("QuestionText")

local choiceButtons = {
	questionFrame:WaitForChild("Choice1"),
	questionFrame:WaitForChild("Choice2"),
	questionFrame:WaitForChild("Choice3"),
	questionFrame:WaitForChild("Choice4"),
}

local function setStatus(text)
	statusLabel.Text = text or ""
end

local function showQuestion(q)
	questionFrame.Visible = true
	questionTitle.Text = (q.type == "ladder") and "🪜 Ladder Question!" or "🐍 Snake Question!"
	questionText.Text = q.text
	for i, btn in ipairs(choiceButtons) do
		local choice = q.choices[i]
		if choice then
			btn.Visible = true
			btn.Text = choice
			btn.Active = true
			btn.AutoButtonColor = true
		else
			btn.Visible = false
		end
	end
end

local function hideQuestion()
	questionFrame.Visible = false
end

local function setRollEnabled(enabled)
	rollButton.Active = enabled
	rollButton.AutoButtonColor = enabled
	rollButton.Text = enabled and "Roll Dice" or "Wait..."
end

-- initial
hideQuestion()
setRollEnabled(false)
setStatus("Joining game...")

rollButton.MouseButton1Click:Connect(function()
	if not rollButton.Active then return end
	setRollEnabled(false)
	RollDice:FireServer()
end)

for i, btn in ipairs(choiceButtons) do
	btn.MouseButton1Click:Connect(function()
		-- prevent double submit
		for _, b in ipairs(choiceButtons) do b.Active = false end
		SubmitAnswer:FireServer(i)
		setStatus("Answer sent...")
	end)
end

GameState.OnClientEvent:Connect(function(payload)
	if typeof(payload) ~= "table" then return end
	local action = payload.action
	local myTurn = (payload.turnUserId == player.UserId)

	-- messages
	if payload.message then
		setStatus(payload.message)
	end

	-- turn/roll control
	if action == "turnChanged" or action == "gameStart" or action == "landedNormal" or action == "questionResult" then
		hideQuestion()
		setRollEnabled(myTurn and payload.phase == "rolling")
		if myTurn and payload.phase == "rolling" then
			setStatus((payload.message or "") .. "\nYour turn! Click Roll Dice.")
		end
	elseif action == "diceRolled" or action == "movedStep" or action == "waiting" or action == "playerJoined" or action == "playerLeft" then
		hideQuestion()
		setRollEnabled(false)
	elseif action == "question" then
		setRollEnabled(false)
		if myTurn and payload.question then
			showQuestion(payload.question)
			setStatus("Answer the question!")
		end
	elseif action == "questionWait" then
		hideQuestion()
		setRollEnabled(false)
	elseif action == "winner" then
		hideQuestion()
		setRollEnabled(false)
		if payload.winnerUserId == player.UserId then
			setStatus("🏆 You win! Congratulations!")
		else
			setStatus("🏆 " .. (payload.winnerName or "Someone") .. " wins!")
		end
	end
end)
