const field = document.querySelector(".field");
const screens = document.querySelectorAll(".screen");
const navigation = document.querySelectorAll(".navigation button");
const parentSections = {
  arena: "home",
  battlefield: "home",
  inventory: "hero",
  mail: "hero",
  skills: "hero",
};

document.querySelector(".game").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-screen]");
  if (!button) return;

  const screenId = button.dataset.screen;
  const activeSection = parentSections[screenId] ?? screenId;
  const currentScreen = document.getElementById(screenId);

  for (const screen of screens) {
    screen.hidden = screen !== currentScreen;
  }

  for (const item of navigation) {
    if (item.dataset.screen === activeSection) {
      item.setAttribute("aria-current", "page");
    } else {
      item.removeAttribute("aria-current");
    }
  }

  field.scrollTop = 0;
  if (screenId === "home") {
    navigation[0].focus();
  } else {
    currentScreen.querySelector("h1").focus();
  }
});
