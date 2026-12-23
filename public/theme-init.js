// Runs before first paint (loaded from the document head) so the chosen theme, contrast and motion are in place with no flash.
// Light is the default for everyone who has not chosen; the system colour setting is deliberately not followed.
(function () {
  var d = document.documentElement;
  var theme = "light", contrast = false, motion = "auto";
  try {
    var t = JSON.parse(localStorage.getItem("bookingit.theme") || "null");
    if (t) {
      if (t.themeSet && (t.theme === "dark" || t.theme === "light")) theme = t.theme;
      if (t.contrast === true) contrast = true;
      if (t.motion === "full" || t.motion === "reduced") motion = t.motion;
    }
  } catch (e) { /* storage unavailable: stay on the defaults */ }
  var reduce = false;
  try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { /* ignore */ }
  d.dataset.theme = theme;
  if (contrast) d.dataset.contrast = "high";
  d.dataset.motion = motion === "auto" ? (reduce ? "reduced" : "full") : motion;
  var m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute("content", contrast ? "#000000" : theme === "dark" ? "#09050f" : "#e9e0ff");
})();
