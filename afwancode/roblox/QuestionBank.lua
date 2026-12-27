--[[
  QuestionBank (ModuleScript) -> place in ReplicatedStorage
  Stores quiz questions for snake/ladder tiles.

  Format:
    q       = question text
    choices = { "A", "B", "C", "D" } (1-based array)
    answer  = index of correct choice (1 = first choice)

  TIP: Keep answers on the SERVER (this module is required by server script).
  Do NOT put secret answers in a LocalScript.
]]

local QuestionBank = {}

QuestionBank.Questions = {
	{ q = "What is 7 + 5?", choices = {"10", "11", "12", "13"}, answer = 3 },
	{ q = "Which planet is known as the Red Planet?", choices = {"Venus", "Mars", "Jupiter", "Saturn"}, answer = 2 },
	{ q = "What is the capital of Malaysia?", choices = {"Penang", "Johor Bahru", "Kuala Lumpur", "Ipoh"}, answer = 3 },
	{ q = "How many sides does a triangle have?", choices = {"2", "3", "4", "5"}, answer = 2 },
	{ q = "Which animal is the largest mammal?", choices = {"Elephant", "Blue Whale", "Giraffe", "Shark"}, answer = 2 },
	{ q = "What is 9 x 6?", choices = {"45", "52", "54", "56"}, answer = 3 },
	{ q = "Which gas do plants absorb from the air?", choices = {"Oxygen", "Nitrogen", "Carbon Dioxide", "Helium"}, answer = 3 },
	{ q = "What is the opposite of 'hot'?", choices = {"Warm", "Cold", "Boil", "Dry"}, answer = 2 },
	{ q = "How many days are in a week?", choices = {"5", "6", "7", "8"}, answer = 3 },
	{ q = "Which one is a fruit?", choices = {"Carrot", "Potato", "Apple", "Broccoli"}, answer = 3 },
	{ q = "What is 15 - 8?", choices = {"5", "6", "7", "8"}, answer = 3 },
	{ q = "What do bees make?", choices = {"Milk", "Honey", "Bread", "Butter"}, answer = 2 },
	{ q = "Which shape has 4 equal sides?", choices = {"Rectangle", "Triangle", "Square", "Circle"}, answer = 3 },
	{ q = "What is H2O commonly called?", choices = {"Salt", "Water", "Oxygen", "Sugar"}, answer = 2 },
	{ q = "Which is the fastest land animal?", choices = {"Lion", "Horse", "Cheetah", "Tiger"}, answer = 3 },
	{ q = "What is 100 divided by 10?", choices = {"5", "10", "20", "100"}, answer = 2 },
	{ q = "Which continent is Malaysia in?", choices = {"Europe", "Africa", "Asia", "Australia"}, answer = 3 },
	{ q = "How many hours are in one day?", choices = {"12", "24", "36", "48"}, answer = 2 },
	{ q = "Which color do you get by mixing red and white?", choices = {"Pink", "Purple", "Orange", "Brown"}, answer = 1 },
	{ q = "What is the largest ocean on Earth?", choices = {"Atlantic", "Indian", "Arctic", "Pacific"}, answer = 4 },
}

local lastIndex = nil

function QuestionBank.GetRandom()
	local n = #QuestionBank.Questions
	if n == 0 then
		return { q = "No questions yet! Add some to QuestionBank.", choices = {"OK"}, answer = 1 }
	end
	local i = math.random(1, n)
	-- avoid same question twice in a row (simple)
	if n > 1 then
		local tries = 0
		while i == lastIndex and tries < 10 do
			i = math.random(1, n)
			tries += 1
		end
	end
	lastIndex = i
	-- return a copy (safe)
	local q = QuestionBank.Questions[i]
	local choicesCopy = table.clone(q.choices)
	return { q = q.q, choices = choicesCopy, answer = q.answer }
end

return QuestionBank
