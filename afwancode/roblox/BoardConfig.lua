--[[
  BoardConfig (ModuleScript)  -> place in ReplicatedStorage
  Defines the board: tile count, ladders, and snakes.

  IMPORTANT: ladder bottom must be < top. Snake head must be > tail.
  The tile numbers here must match your tile Part names in Workspace/Board/Tiles.
]]

local BoardConfig = {}

BoardConfig.TileCount = 100

-- [bottomTile] = topTile  (player answers question when landing on bottom)
BoardConfig.Ladders = {
	[3]  = 22,
	[5]  = 8,
	[11] = 26,
	[20] = 29,
	[27] = 56,
	[36] = 44,
	[51] = 67,
	[71] = 91,
	[80] = 100, -- can be a win if you want (or set to 99)
}

-- [headTile] = tailTile  (player answers question when landing on head)
BoardConfig.Snakes = {
	[17] = 4,
	[19] = 7,
	[21] = 9,
	[43] = 34,
	[50] = 30,
	[56] = 53,
	[62] = 18,
	[87] = 24,
	[95] = 75,
	[98] = 79,
}

-- Optional: validate config (run in Studio command bar with require)
function BoardConfig.Validate()
	for bottom, top in pairs(BoardConfig.Ladders) do
		assert(typeof(bottom) == "number" and typeof(top) == "number", "Ladder keys/values must be numbers")
		assert(bottom < top, "Ladder bottom must be below top: " .. tostring(bottom))
		assert(bottom >= 1 and top <= BoardConfig.TileCount, "Ladder out of range: " .. tostring(bottom))
	end
	for head, tail in pairs(BoardConfig.Snakes) do
		assert(typeof(head) == "number" and typeof(tail) == "number", "Snake keys/values must be numbers")
		assert(head > tail, "Snake head must be above tail: " .. tostring(head))
		assert(head >= 1 and head <= BoardConfig.TileCount, "Snake out of range: " .. tostring(head))
	end
	-- no tile should be both a snake head and a ladder bottom
	for k in pairs(BoardConfig.Ladders) do
		assert(BoardConfig.Snakes[k] == nil, "Tile is both ladder and snake: " .. tostring(k))
	end
	return true
end

return BoardConfig
