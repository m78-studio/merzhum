"use strict";

function bindHero() {
  // Видео первого экрана играет само, без звука и по кругу. Кнопки паузы нет.
  const video = document.querySelector("#hero-video");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  function loadClip() {
    // Если в системе включено «уменьшить движение», показываем только картинку
    if (reducedMotion.matches) {
      video.pause();
      video.classList.remove("has-frame");
      return;
    }

    const src = video.dataset.src;
    if (video.getAttribute("src") !== src) {
      video.classList.remove("has-frame");
      video.src = src;
    }
    video.muted = true;
    video.play().catch(() => {});
  }

  video.addEventListener("playing", () => video.classList.add("has-frame"));
  video.addEventListener("error", () => video.classList.remove("has-frame"));
  reducedMotion.addEventListener("change", loadClip);
  loadClip();
}

function bindProgram() {
  const tabs = Array.from(document.querySelectorAll(".program-tabs [role=tab]"));

  function selectTab(tab) {
    for (const option of tabs) {
      const selected = option === tab;
      option.setAttribute("aria-selected", String(selected));
      option.tabIndex = selected ? 0 : -1;
      document.getElementById(option.getAttribute("aria-controls")).hidden = !selected;
    }
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectTab(tab));
    tab.addEventListener("keydown", event => {
      const next = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      selectTab(tabs[next]);
      tabs[next].focus();
    });
  });
}

function bindLayers() {
  const buttons = document.querySelectorAll("[data-layer]");
  const marker = document.querySelector("#layer-marker");
  const detail = document.querySelector("#layer-detail");
  const layers = {
    shell: ["62%", "82%", "Тонкий корпус держит форму десерта."],
    mousse: ["55%", "28%", "Мусс даёт десерту нежную текстуру."],
    filling: ["59%", "52%", "Манго и маракуйя дают яркий вкус."],
  };

  for (const button of buttons) {
    button.addEventListener("click", () => {
      const shouldShow = button.getAttribute("aria-pressed") !== "true";
      for (const option of buttons) option.setAttribute("aria-pressed", String(option === button && shouldShow));
      const [x, y, description] = layers[button.dataset.layer];
      marker.style.setProperty("--pin-x", x);
      marker.style.setProperty("--pin-y", y);
      marker.hidden = !shouldShow;
      detail.hidden = !shouldShow;
      detail.textContent = shouldShow ? description : "";
    });
  }
}

function bindGallery() {
  const comparison = document.querySelector("#compare");
  const hint = document.querySelector("#compare-hint");
  const split = document.querySelector("#compare-slider");
  const detail = document.querySelector("#gallery-detail");
  const photo = document.querySelector("#gallery-large");
  const caption = document.querySelector("#gallery-caption");
  const reset = document.querySelector("#compare-return");
  const showcase = document.querySelector("#gallery-cta");
  const whatsapp = document.querySelector("#whatsapp-link");
  const destination = new URL(whatsapp.href);
  const baseMessage = destination.searchParams.get("text");
  const options = Array.from(document.querySelectorAll(".dessert-grid button"));
  let active = null;

  function showSplit() {
    comparison.style.setProperty("--split", split.value + "%");
    split.setAttribute("aria-valuetext", "Разрез виден на " + (100 - Number(split.value)) + " процентов");
  }

  function selectPhoto(option) {
    active = option;
    for (const button of options) button.setAttribute("aria-pressed", String(button === active));
    if (active) {
      const title = active.querySelector("span").textContent;
      photo.src = "assets/" + active.dataset.photo;
      photo.alt = title;
      caption.textContent = title;
    }
    comparison.hidden = Boolean(active);
    hint.hidden = Boolean(active);
    detail.hidden = !active;
    reset.hidden = !active;
    updateInterest(active?.dataset.kind);
  }

  function updateInterest(interest) {
    const message = interest ? baseMessage + "\nМеня интересует направление: " + interest + "." : baseMessage;
    // encodeURIComponent, а не searchParams: иначе пробелы станут «+» и могут попасть в текст WhatsApp
    whatsapp.href = destination.origin + destination.pathname + "?text=" + encodeURIComponent(message);
  }

  split.addEventListener("input", showSplit);
  for (const option of options) option.addEventListener("click", () => selectPhoto(active === option ? null : option));
  reset.addEventListener("click", () => {
    selectPhoto(null);
    split.focus({ preventScroll: true });
    comparison.scrollIntoView({ block: "nearest" });
  });
  showcase.addEventListener("click", () => updateInterest(active?.dataset.kind ?? "Корпусные десерты"));
}

bindHero();
bindProgram();
bindLayers();
bindGallery();

function bindReviews() {
  const dialog = document.querySelector('#review-dialog');
  const original = document.querySelector('#review-original');
  const title = document.querySelector('#review-dialog-title');
  const reader = document.querySelector('#review-reader');
  const zoom = document.querySelector('#review-zoom');
  let trigger;

  function resetZoom() {
    reader.classList.remove('is-zoomed');
    zoom.setAttribute('aria-pressed', 'false');
    zoom.textContent = 'Увеличить';
    reader.scrollTo(0, 0);
  }

  for (const link of document.querySelectorAll('[data-review]')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      trigger = link;
      title.textContent = link.dataset.reviewTitle;
      original.alt = 'Исходная переписка — ' + link.dataset.reviewTitle;
      original.src = link.href;
      resetZoom();
      dialog.showModal();
    });
  }
  zoom.addEventListener('click', () => {
    const enlarged = reader.classList.toggle('is-zoomed');
    zoom.setAttribute('aria-pressed', String(enlarged));
    zoom.textContent = enlarged ? 'Уменьшить' : 'Увеличить';
  });
  document.querySelector('#review-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    resetZoom();
    trigger?.focus({ preventScroll: true });
  });
}

bindReviews();

/*
 * Закреплённая кнопка WhatsApp на телефоне.
 * Появляется, когда первый экран ушёл вверх,
 * и прячется у тарифов и финального призыва, чтобы не дублировать их кнопки.
 */
function bindStickyCta() {
  const bar = document.querySelector("#sticky-cta");
  const hero = document.querySelector(".hero");
  const ownButtons = [document.querySelector("#formats"), document.querySelector("#apply")];
  if (!bar || !hero || !("IntersectionObserver" in window)) return;

  bar.hidden = false;
  const visible = new Map();

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) visible.set(entry.target, entry.isIntersecting);
    const heroOnScreen = visible.get(hero) ?? true;
    const ctaOnScreen = ownButtons.some(section => visible.get(section));
    bar.classList.toggle("is-visible", !heroOnScreen && !ctaOnScreen);
  }, { threshold: 0.05 });

  observer.observe(hero);
  for (const section of ownButtons) if (section) observer.observe(section);
}

bindStickyCta();
