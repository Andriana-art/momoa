"use strict";

const menuButton = document.querySelector(".menu-toggle");
const mobileMenu = document.getElementById("mobile-menu");
const closeButton = mobileMenu.querySelector(".menu-close");
const desktopNav = document.querySelector(".desktop-nav");
const desktopLayout = window.matchMedia("(min-width: 56rem)");
let scrollBeforeMenu = 0;
let lastFocusedElement = document.activeElement;

document.addEventListener("focusin", (event) => {
  lastFocusedElement = event.target;
});

function setMenu(open, returnFocus = true) {
  if (open) scrollBeforeMenu = window.scrollY;
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? menuButton.dataset.closeLabel : menuButton.dataset.openLabel);
  mobileMenu.hidden = !open;
  document.body.classList.toggle("menu-open", open);

  if (!open) {
    if (returnFocus) menuButton.focus({ preventScroll: true });
    window.scrollTo(0, scrollBeforeMenu);
  }
}

function closeMenuAndPreserveFocus(replacement) {
  const activeElement = document.activeElement;
  const previousFocus = activeElement && activeElement !== document.body ? activeElement : lastFocusedElement;
  const replaceFocus = previousFocus === menuButton || mobileMenu.contains(previousFocus);
  const menuWasOpen = !mobileMenu.hidden;

  if (menuWasOpen) setMenu(false, false);
  if (replaceFocus) {
    replacement.focus();
  } else if (menuWasOpen && activeElement && activeElement !== document.body && document.activeElement === activeElement) {
    const { top, bottom } = activeElement.getBoundingClientRect();
    if (top < 0 || bottom > window.innerHeight) {
      activeElement.scrollIntoView({ block: "center", inline: "nearest" });
    }
  }
}

menuButton.addEventListener("click", () => setMenu(mobileMenu.hidden));
closeButton.addEventListener("click", () => setMenu(false));
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || mobileMenu.hidden) return;
  event.preventDefault();
  setMenu(false);
});
desktopLayout.addEventListener("change", (event) => {
  // Restituer le focus lorsque le contrôle actif disparaît de la navigation.
  if (event.matches) {
    closeMenuAndPreserveFocus(desktopNav.querySelector("a"));
  } else if (desktopNav.contains(lastFocusedElement)) {
    menuButton.focus();
  }
});
window.addEventListener("pageshow", (event) => {
  if (event.persisted && !mobileMenu.hidden) {
    closeMenuAndPreserveFocus(desktopLayout.matches ? desktopNav.querySelector("a") : menuButton);
  }
});

const form = document.querySelector(".signup-form");
if (form) {
  const fields = [...form.querySelectorAll("input")];
  const confirmation = document.querySelector(".signup-confirmation");
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function showFieldError(field, invalid) {
    const message = document.getElementById(field.id + "-error");
    message.hidden = !invalid;
    if (invalid) {
      field.setAttribute("aria-invalid", "true");
      field.setAttribute("aria-describedby", message.id);
    } else {
      field.removeAttribute("aria-invalid");
      field.removeAttribute("aria-describedby");
    }
  }

  function isValid(field) {
    const value = field.value.trim();
    return field.type === "email" ? field.validity.valid && emailPattern.test(value) : value !== "";
  }

  form.addEventListener("input", (event) => {
    const field = event.target;
    if (fields.includes(field) && field.hasAttribute("aria-invalid") && isValid(field)) {
      showFieldError(field, false);
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const invalid = fields.filter((field) => !isValid(field));
    const [firstInvalid] = invalid;
    const alreadyFocused = firstInvalid === document.activeElement;
    if (alreadyFocused) {
      // Rendre l’erreur lisible, puis laisser Tab revenir au champ associé.
      const message = document.getElementById(firstInvalid.id + "-error");
      message.hidden = false;
      message.focus();
    }
    fields.forEach((field) => showFieldError(field, invalid.includes(field)));
    if (firstInvalid) {
      if (!alreadyFocused) firstInvalid.focus();
      return;
    }
    form.reset();
    form.hidden = true;
    confirmation.hidden = false;
    document.body.classList.add("signup-complete");
    confirmation.querySelector("h2").focus();
  });

  confirmation.querySelector(".signup-return").addEventListener("click", () => {
    confirmation.hidden = true;
    form.hidden = false;
    document.body.classList.remove("signup-complete");
    fields[0].focus();
  });
  document.querySelector(".signup-unavailable").hidden = true;
  form.hidden = false;
  form.inert = false;
}

// Garder la navigation native disponible tant que le script ne l’a pas remplacée.
const initialFocus = document.activeElement;
const restoreNavigationFocus = !desktopLayout.matches &&
  (desktopNav.contains(initialFocus) || initialFocus?.matches(".mobile-nav-fallback"));
document.documentElement.classList.add("js");
if (restoreNavigationFocus) menuButton.focus({ preventScroll: true });
