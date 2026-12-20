// The look of the game. Later, put an image path (e.g. "img/red-car.png") instead of a colour/emoji.
// Images are drawn for a car pointing RIGHT; the game rotates them for cars that go up/down.
window.PC_ASSETS = {
  board: "",              // board background image (empty = plain colour)
  exit: "🏁",
  red: { img: "", color: "#d64545", icon: "🚗" },     // the car that must escape
  others: [               // other cars; they take colours in turn. img is used for every length if set
    { img: "", color: "#2f80ed" }, { img: "", color: "#f2b84b" }, { img: "", color: "#27ae60" },
    { img: "", color: "#8e6bbf" }, { img: "", color: "#e07a5f" }, { img: "", color: "#4fb3bf" },
    { img: "", color: "#7f8c8d" }, { img: "", color: "#c06c84" }
  ]
};
