// All the look of the game is here. Later, replace an emoji with an image path (e.g. "img/hit.png").
// A value that contains "/" or "." is shown as an <img>, anything else is shown as text.
window.BS_ASSETS = {
  water: "",          // water square (leave empty for plain blue)
  ship: "🚢",
  hit: "💥",
  miss: "💧",
  sunk: "🔥",
  fleet: [            // name, length
    { name: "Carrier", len: 5 },
    { name: "Battleship", len: 4 },
    { name: "Cruiser", len: 3 },
    { name: "Submarine", len: 3 },
    { name: "Destroyer", len: 2 }
  ]
};
