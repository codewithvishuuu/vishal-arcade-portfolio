// Runs before the bundle so a saved dark theme never flashes light first.
(() => {
  try {
    const saved = localStorage.getItem("vk-theme");
    const dark = saved ? saved === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
  } catch (_) {}
})();
