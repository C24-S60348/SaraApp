--[[
  BoardBuilder.server.lua (ONE-TIME SETUP SCRIPT)
  Run this in Roblox Studio to auto-generate a 10x10 snake-and-ladder board.

  HOW TO USE:
  Option A (recommended): paste this into the Command Bar in Roblox Studio and press Enter.
  Option B: put as a Script in ServerScriptService, run Play once, then remove it.

  It creates:
    Workspace/Board/Tiles   (Parts named "1".."100" in zig-zag order)
    Workspace/Board/Spawns  (SpawnLocations for up to 4 players)
    ReplicatedStorage/Remotes (RemoteEvents needed by GameManager)

  After running, you can delete this script. Then add the other scripts.
]]

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

local TILE_SIZE = 8
local COLUMNS = 10
local ROWS = 10
local TILE_THICKNESS = 1

local function makeFolder(parent, name)
	local existing = parent:FindFirstChild(name)
	if existing then return existing end
	local f = Instance.new("Folder")
	f.Name = name
	f.Parent = parent
	return f
end

local function clearChildren(parent)
	for _, c in ipairs(parent:GetChildren()) do c:Destroy() end
end

-- Board
local board = makeFolder(Workspace, "Board")
local tilesFolder = makeFolder(board, "Tiles")
clearChildren(tilesFolder)

for row = 0, ROWS - 1 do
	for col = 0, COLUMNS - 1 do
		local n = row * COLUMNS + col + 1
		local actualCol = col
		if row % 2 == 1 then
			actualCol = (COLUMNS - 1) - col -- zig-zag
		end

		local tile = Instance.new("Part")
		tile.Name = tostring(n)
		tile.Size = Vector3.new(TILE_SIZE - 0.2, TILE_THICKNESS, TILE_SIZE - 0.2)
		tile.Anchored = true
		tile.TopSurface = Enum.SurfaceType.Smooth
		tile.BottomSurface = Enum.SurfaceType.Smooth
		tile.Position = Vector3.new(actualCol * TILE_SIZE, TILE_THICKNESS / 2, -row * TILE_SIZE)

		-- checkerboard colors
		local isDark = ((row + col) % 2 == 0)
		tile.Color = isDark and Color3.fromRGB(232, 245, 234) or Color3.fromRGB(255, 255, 255)
		-- make start/finish stand out
		if n == 1 then tile.Color = Color3.fromRGB(120, 210, 150) end
		if n == 100 then tile.Color = Color3.fromRGB(255, 215, 100) end

		tile.Parent = tilesFolder

		-- number label
		local gui = Instance.new("BillboardGui")
		gui.Name = "Number"
		gui.Size = UDim2.new(0, 40, 0, 24)
		gui.StudsOffset = Vector3.new(0, 1.2, 0)
		gui.AlwaysOnTop = false
		gui.Parent = tile

		local label = Instance.new("TextLabel")
		label.Size = UDim2.new(1, 0, 1, 0)
		label.BackgroundTransparency = 1
		label.Text = tostring(n)
		label.TextScaled = true
		label.Font = Enum.Font.GothamBold
		label.TextColor3 = Color3.fromRGB(50, 80, 65)
		label.Parent = gui
	end
end

-- Spawns (4 corners near tile 1)
local spawns = makeFolder(board, "Spawns")
clearChildren(spawns)
local spawnOffsets = {
	Vector3.new(-10, 3, 0),
	Vector3.new(-10, 3, 6),
	Vector3.new(-16, 3, 0),
	Vector3.new(-16, 3, 6),
}
for i, offset in ipairs(spawnOffsets) do
	local sp = Instance.new("SpawnLocation")
	sp.Name = "Spawn" .. i
	sp.Size = Vector3.new(6, 1, 6)
	sp.Anchored = true
	sp.Position = Vector3.new(0, 0.5, 0) + offset
	sp.Color = Color3.fromRGB(200, 230, 210)
	sp.CanCollide = true
	sp.Neutral = true
	sp.Parent = spawns
end

-- Remotes
local remotes = makeFolder(ReplicatedStorage, "Remotes")
local function ensureRemote(name, className)
	local r = remotes:FindFirstChild(name)
	if not r then
		r = Instance.new(className)
		r.Name = name
		r.Parent = remotes
	end
	return r
end
ensureRemote("RollDice", "RemoteEvent")
ensureRemote("SubmitAnswer", "RemoteEvent")
ensureRemote("GameState", "RemoteEvent")

print("Ular Ular board built! Tiles: 100, Spawns: 4, Remotes ready.")
print("Next: add BoardConfig + QuestionBank ModuleScripts in ReplicatedStorage,")
print("GameManager Script in ServerScriptService, and UI LocalScript in StarterGui.")
