"use strict";
const menu = document.getElementById("mobileMenu");
const mobileNav = document.getElementById("mobileNav");
menu?.addEventListener("click", () => {
  const opening = mobileNav.hidden;
  mobileNav.hidden = !opening;
  menu.setAttribute("aria-expanded", String(opening));
  menu.textContent = opening ? "✕" : "☰";
});
mobileNav?.addEventListener("click", (e) => {
  if (e.target.closest("a")) {
    mobileNav.hidden = true;
    menu.setAttribute("aria-expanded", "false");
    menu.textContent = "☰";
  }
});
document.getElementById("backToTop")?.addEventListener("click", (e) => {
  e.preventDefault();
  window.scrollTo({
    top: 0,
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
  });
});
const observer =
  "IntersectionObserver" in window
    ? new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add("visible");
              observer.unobserve(e.target);
            }
          });
        },
        { threshold: 0.07 },
      )
    : null;
document
  .querySelectorAll(".reveal")
  .forEach((e) =>
    observer ? observer.observe(e) : e.classList.add("visible"),
  );
document.addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch") return;
  const card = e.target.closest(".spotlight-card");
  if (!card) return;
  const r = card.getBoundingClientRect();
  card.style.setProperty("--mx", e.clientX - r.left + "px");
  card.style.setProperty("--my", e.clientY - r.top + "px");
  card.style.setProperty("--lit", "1");
});
document.addEventListener("pointerout", (e) => {
  const card = e.target.closest(".spotlight-card");
  if (card && !card.contains(e.relatedTarget))
    card.style.setProperty("--lit", "0");
});
