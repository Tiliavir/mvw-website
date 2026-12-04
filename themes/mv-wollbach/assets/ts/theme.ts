const theme = localStorage.getItem("mvw-theme");
if (theme === "light" || theme === "dark") {
  document.documentElement.dataset.theme = theme;
}
