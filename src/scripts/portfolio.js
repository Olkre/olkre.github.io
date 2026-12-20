import EmblaCarousel from "embla-carousel";

function playPreview(video) {
  const sources = video.querySelectorAll("source[data-src]");
  if (sources.length) {
    for (const source of sources) {
      source.src = source.dataset.src;
      delete source.dataset.src;
    }
    video.load();
  }
  if (video.paused) video.play().catch(() => {});
}

const playbisPhone = document.querySelector(".playbis-phone");
const playbisIsIos = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const embla = EmblaCarousel(playbisPhone.querySelector(".embla"), { loop: true });
const dotsContainer = playbisPhone.querySelector(".embla__dots");

const setupDots = () => {
  dotsContainer.innerHTML = "";
  embla.slideNodes().forEach((_, i) => {
    const dot = document.createElement("button");
    dot.classList.add("embla__dot");
    dot.type = "button";
    dot.setAttribute("aria-label", `Show Playbis story ${i + 1}`);
    dot.addEventListener("click", () => embla.scrollTo(i));
    dotsContainer.appendChild(dot);
  });
};

const updateDots = () => {
  const allDots = dotsContainer.querySelectorAll(".embla__dot");
  allDots.forEach((dot) => dot.classList.remove("is-selected"));
  allDots[embla.selectedScrollSnap()].classList.add("is-selected");
};

embla.on("select", updateDots);

setupDots();
updateDots();

// Advance the Playbis stories only while the phone is visible and unattended.
if (playbisPhone) {
  const duration = 5000;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false;
  let hovered = false;
  let focused = false;
  let elapsed = 0;
  let lastFrame = 0;
  let frame = 0;
  const dots = [...dotsContainer.children];
  const stories = embla.slideNodes().map((slide) => ({
    video: slide.querySelector("video"),
    fallback: slide.querySelector(".playbis-ios-fallback"),
  }));
  let playingStory;

  function syncStory() {
    const nextStory = visible && !document.hidden && !reducedMotion.matches
      ? stories[embla.selectedScrollSnap()]
      : undefined;
    if (playingStory === nextStory) return;
    playingStory?.video.pause();
    playingStory?.fallback.removeAttribute("src");
    playingStory = nextStory;
    if (!nextStory) return;
    if (playbisIsIos) nextStory.fallback.src = nextStory.fallback.dataset.src;
    else playPreview(nextStory.video);
  }

  const renderProgress = () => {
    const active = embla.selectedScrollSnap();
    dots.forEach((dot, index) => {
      const progress = index < active ? 1 : index === active ? elapsed / duration : 0;
      dot.style.setProperty("--story-progress", String(Math.min(1, progress)));
    });
  };
  const tick = (now) => {
    frame = 0;
    if (!visible || hovered || focused || document.hidden || reducedMotion.matches) {
      lastFrame = 0;
      return;
    }
    if (lastFrame) elapsed += now - lastFrame;
    lastFrame = now;
    if (elapsed >= duration) {
      elapsed = 0;
      embla.scrollNext();
      return;
    }
    renderProgress();
    frame = requestAnimationFrame(tick);
  };
  const updatePlayback = () => {
    syncStory();
    dots.forEach((dot, index) => {
      if (index === embla.selectedScrollSnap()) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastFrame = 0;
    if (visible && !hovered && !focused && !document.hidden && !reducedMotion.matches) {
      frame = requestAnimationFrame(tick);
    }
    renderProgress();
  };
  embla.on("select", () => { elapsed = 0; updatePlayback(); });
  playbisPhone.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "touch") { hovered = true; updatePlayback(); }
  });
  playbisPhone.addEventListener("pointerleave", () => { hovered = false; updatePlayback(); });
  playbisPhone.addEventListener("focusin", () => { focused = true; updatePlayback(); });
  playbisPhone.addEventListener("focusout", (event) => {
    if (!playbisPhone.contains(event.relatedTarget)) { focused = false; updatePlayback(); }
  });
  document.addEventListener("visibilitychange", updatePlayback);
  reducedMotion.addEventListener("change", updatePlayback);
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updatePlayback();
    }, { threshold: 0.35 });
    observer.observe(playbisPhone);
  } else {
    visible = true;
    updatePlayback();
  }
}

// Play only the archive previews that are on screen.
const folder = document.querySelector("#case5");
const folderVideo = folder.querySelector("video");
const folderLabel = folder.querySelector("[data-play-label]");
const designathonVideo = document.querySelector("video.designathon-preview");
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");
const visiblePreviews = new Set();
let folderHovered = false;

function syncPreviews() {
  const canPlay = !document.hidden && !motion.matches;
  if (canPlay && visiblePreviews.has(folderVideo) && (!canHover.matches || folderHovered)) {
    playPreview(folderVideo);
  } else folderVideo.pause();

  if (canPlay && visiblePreviews.has(designathonVideo)) playPreview(designathonVideo);
  else designathonVideo.pause();
}

function updateFolderLabel() {
  folderLabel.textContent = folderVideo.paused ? "Hover to play" : "Playing";
  folder.classList.toggle("is-playing", !folderVideo.paused);
}
folderVideo.addEventListener("play", updateFolderLabel);
folderVideo.addEventListener("pause", updateFolderLabel);
folder.addEventListener("pointerenter", () => { folderHovered = true; syncPreviews(); });
folder.addEventListener("pointerleave", () => { folderHovered = false; syncPreviews(); });
document.addEventListener("visibilitychange", syncPreviews);
motion.addEventListener("change", syncPreviews);
canHover.addEventListener("change", syncPreviews);

function seekDesignathonPreview() {
  const duration = designathonVideo.duration;
  if (!Number.isFinite(duration) || duration <= 0) return;
  designathonVideo.currentTime = Math.min(duration * 0.55, Math.max(0, duration - 1));
}
if (designathonVideo.readyState >= 1) seekDesignathonPreview();
else designathonVideo.addEventListener("loadedmetadata", seekDesignathonPreview, { once: true });

const previews = [folderVideo, designathonVideo];
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) visiblePreviews.add(entry.target);
      else visiblePreviews.delete(entry.target);
    }
    syncPreviews();
  });
  previews.forEach((video) => observer.observe(video));
} else {
  previews.forEach((video) => visiblePreviews.add(video));
  syncPreviews();
}

// Bio-mark metal shimmer: play on load + hover; finish even after pointer leaves
(() => {
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  if (reduceMotion) return;

  const canHover = window.matchMedia(
    "(hover: hover) and (pointer: fine)"
  ).matches;

  function playShimmer(mark) {
    if (!mark || mark.dataset.shimmerRunning === "1") return;
    const targets = mark.querySelectorAll(
      ".bio-mark-media, .bio-mark-label:not(.bio-mark-label-spacer)"
    );
    let pending = targets.length;
    if (pending === 0) return;
    mark.dataset.shimmerRunning = "1";

    const onEnd = (event) => {
      const name = event.animationName || "";
      if (
        !name.startsWith("bio-metal-shimmer") &&
        !name.startsWith("bio-jwu-shimmer")
      )
        return;
      pending -= 1;
      if (pending > 0) return;
      mark.classList.remove("is-shimmering");
      mark.dataset.shimmerRunning = "0";
      mark.removeEventListener("animationend", onEnd);
    };

    mark.addEventListener("animationend", onEnd);
    mark.classList.add("is-shimmering");
  }

  document.querySelectorAll(".bio-mark").forEach((mark) => {
    if (!canHover) return;
    mark.addEventListener("pointerenter", () => playShimmer(mark));
  });

  // Soon after load, during the name entrance
  window.setTimeout(() => {
    playShimmer(document.querySelector(".bio-mark--name"));
  }, 180);
})();

// Add looping controls and interaction to the server-rendered benefit preview.
(() => {
  const benefitCarousel = document.querySelector('#case2');
  const slides = benefitCarousel.querySelector('.archive-benefit-slides');
  const benefitSources = [...slides.children];
  const benefitClones = benefitSources.map((source) => {
    const clone = source.cloneNode(true);
    const sourceHeading = source.querySelector('h2');
    const cloneHeading = clone.querySelector('h2');
    if (sourceHeading && cloneHeading) cloneHeading.style.color = getComputedStyle(sourceHeading).color;
    clone.removeAttribute('id');
    clone.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
    clone.setAttribute('aria-hidden', 'true');
    clone.inert = true;
    clone.classList.add('archive-benefit-clone');
    return clone;
  });
  const benefits = [...benefitSources, ...benefitClones];
  slides.append(...benefitClones);
  slides.tabIndex = 0;
  const controls = document.createElement('div');
  controls.className = 'archive-benefit-controls';
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'Choose benefit design');
  const rotationDuration = 4500;
  controls.style.setProperty('--archive-rotation-duration', `${rotationDuration}ms`);
  let current = 0;
  let timer;
  let visible = false;
  let mouseHovered = false;
  let touching = false;
  let keyboardFocused = false;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const stopControlEvent = (event) => {
    event.stopPropagation();
  };
  controls.addEventListener('pointerdown', stopControlEvent);
  controls.addEventListener('pointerup', stopControlEvent);
  controls.addEventListener('click', stopControlEvent);

  const makeArrow = (direction, label, path) => {
    const arrow = document.createElement('button');
    arrow.type = 'button';
    arrow.className = 'archive-benefit-arrow';
    arrow.setAttribute('aria-label', label);
    arrow.innerHTML = `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="${path}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    arrow.addEventListener('pointerdown', stopControlEvent);
    arrow.addEventListener('click', (event) => {
      event.stopPropagation();
      suppressClick = false;
      show((current + direction + benefits.length) % benefits.length, direction);
      schedule();
    });
    return arrow;
  };

  const prevArrow = makeArrow(-1, 'Previous benefit card', 'M10 3.5 5.5 8 10 12.5');
  const nextArrow = makeArrow(1, 'Next benefit card', 'M6 3.5 10.5 8 6 12.5');
  controls.append(prevArrow);

  const buttons = benefitSources.map((benefit, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'archive-benefit-pill';
    button.setAttribute('aria-label', `Show ${benefit.querySelector('h2')?.textContent.trim() || 'benefit design'}`);
    const progress = document.createElement('span');
    progress.setAttribute('aria-hidden', 'true');
    button.append(progress);
    button.addEventListener('pointerdown', stopControlEvent);
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      suppressClick = false;
      show(index);
      schedule();
    });
    controls.append(button);
    return button;
  });
  controls.append(nextArrow);

  function show(index, direction = 0, releaseDrag = false) {
    const loopLength = benefits.length;
    index = (index + loopLength) % loopLength;
    if (direction === 1 || direction === -1) {
      const enteringIndex = (current + direction * 2 + loopLength) % loopLength;
      const reposition = benefits[enteringIndex];
      reposition.style.transition = 'none';
      reposition.dataset.position = direction === 1 ? 'hidden-next' : 'hidden-previous';
      void reposition.offsetWidth;
      reposition.style.transition = '';
    }
    if (releaseDrag) {
      slides.classList.remove('is-dragging');
      void slides.offsetWidth;
    }
    const previous = current;
    current = index;
    benefits.forEach((benefit, i) => {
      const active = i === index;
      let relative = i - index;
      if (relative > benefitSources.length) relative -= loopLength;
      if (relative < -benefitSources.length) relative += loopLength;
      benefit.dataset.position = relative === 0 ? 'center' : relative === 1 ? 'next' : relative === -1 ? 'previous' : relative < 0 ? 'hidden-previous' : 'hidden-next';
      benefit.classList.toggle('is-active', active);
      benefit.toggleAttribute('inert', Math.abs(relative) > 1);
      benefit.setAttribute('aria-hidden', String(!active));
      if (active && i !== previous) {
        const video = benefit.querySelector('video');
        if (video.readyState >= 1) video.currentTime = 0;
      }
    });
    if (releaseDrag) slides.style.removeProperty('--archive-drag-x');
    buttons.forEach((button, i) => {
      const active = i === index % benefitSources.length;
      button.classList.toggle('is-active', active);
      button.firstElementChild.style.animation = 'none';
      void button.offsetWidth;
      button.firstElementChild.style.animation = '';
      if (active) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
  }
  function schedule() {
    clearTimeout(timer);
    const canPlay = visible && !document.hidden && !reducedMotion.matches;
    benefits.forEach((benefit, index) => {
      const video = benefit.querySelector('video');
      if (canPlay && index === current) playPreview(video);
      else video.pause();
    });
    const canAdvance = visible && !reducedMotion.matches && !document.hidden && !mouseHovered && !touching && !keyboardFocused;
    controls.classList.toggle('is-paused', !canAdvance);
    if (canAdvance) {
      timer = setTimeout(() => { show((current + 1) % benefits.length, 1); schedule(); }, rotationDuration);
    }
  }
  function pause() {
    clearTimeout(timer);
    controls.classList.add('is-paused');
  }
  let pointerStart = null;
  let suppressClick = false;
  const syncHover = (pointerType) => {
    mouseHovered = pointerType === 'mouse' ? benefitCarousel.matches(':hover') : false;
  };
  slides.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0) || event.target.closest('.archive-benefit-controls')) return;
    const card = event.target.closest('.archive-benefit-slide');
    const now = performance.now();
    pointerStart = {
      id: event.pointerId,
      pointerType: event.pointerType,
      x: event.clientX,
      y: event.clientY,
      lastX: event.clientX,
      lastTime: now,
      vx: 0,
      axis: null,
      dragging: false,
      released: false,
      card,
    };
    touching = true;
    pause();
  });
  window.addEventListener('pointermove', (event) => {
    if (!pointerStart || pointerStart.id !== event.pointerId || pointerStart.released) return;
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    if (!pointerStart.axis) {
      if (Math.hypot(dx, dy) < 8) return;
      if (Math.abs(dy) >= Math.abs(dx) * 0.85) {
        pointerStart.axis = 'y';
        touching = false;
        schedule();
        return;
      }
      pointerStart.axis = 'x';
      pointerStart.dragging = true;
      slides.classList.add('is-dragging');
    }
    if (pointerStart.axis !== 'x') return;
    const now = performance.now();
    const dt = now - pointerStart.lastTime;
    if (dt > 0) pointerStart.vx = (event.clientX - pointerStart.lastX) / dt;
    pointerStart.lastX = event.clientX;
    pointerStart.lastTime = now;
    const triggerDistance = Math.max(28, Math.min(48, slides.clientWidth * 0.1));
    const flicked = Math.abs(pointerStart.vx) > 0.35 && Math.abs(dx) > 14 && Math.sign(pointerStart.vx) === Math.sign(dx);
    if (Math.abs(dx) >= triggerDistance || flicked) {
      pointerStart.released = true;
      touching = false;
      suppressClick = true;
      syncHover(pointerStart.pointerType);
      const direction = dx < 0 ? 1 : -1;
      show((current + direction + benefits.length) % benefits.length, direction, true);
      schedule();
      event.preventDefault();
      return;
    }
    const pushDx = dx * 0.45;
    slides.style.setProperty('--archive-drag-x', `${pushDx}px`);
    event.preventDefault();
  }, { passive: false });
  const finishPointer = (event, cancelled = false) => {
    if (!pointerStart || pointerStart.id !== event.pointerId) return;
    const { x, y, card, dragging, released, pointerType } = pointerStart;
    pointerStart = null;
    syncHover(pointerType);
    if (released) {
      setTimeout(() => { suppressClick = false; }, 0);
      schedule();
      return;
    }
    touching = false;
    if (cancelled) {
      slides.classList.remove('is-dragging');
      slides.style.removeProperty('--archive-drag-x');
      schedule();
      return;
    }
    const dx = event.clientX - x;
    const dy = event.clientY - y;
    if (card && slides.contains(event.target) && Math.hypot(dx, dy) < 14 && card.dataset.position !== 'center') {
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 0);
      slides.classList.remove('is-dragging');
      slides.style.removeProperty('--archive-drag-x');
      const direction = card.dataset.position === 'next' ? 1 : -1;
      show((current + direction + benefits.length) % benefits.length, direction);
    } else if (dragging) {
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 0);
      slides.classList.remove('is-dragging');
      slides.style.removeProperty('--archive-drag-x');
    }
    schedule();
  };
  window.addEventListener('pointerup', (event) => finishPointer(event, false));
  window.addEventListener('pointercancel', (event) => finishPointer(event, true));
  window.addEventListener('blur', () => {
    if (!pointerStart) return;
    pointerStart = null;
    touching = false;
    mouseHovered = false;
    suppressClick = false;
    slides.classList.remove('is-dragging');
    slides.style.removeProperty('--archive-drag-x');
    schedule();
  });
  slides.addEventListener('dragstart', (event) => event.preventDefault());
  slides.addEventListener('click', (event) => {
    if (event.target.closest('.archive-benefit-controls')) return;
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    const card = event.target.closest('.archive-benefit-slide');
    if (!card || card.dataset.position === 'center') return;
    const direction = card.dataset.position === 'next' ? 1 : -1;
    show((current + direction + benefits.length) % benefits.length, direction);
    schedule();
  });
  slides.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      show((current + 1) % benefits.length, 1);
      schedule();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      show((current - 1 + benefits.length) % benefits.length, -1);
      schedule();
    }
  });
  slides.append(controls);
  benefitCarousel.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') { mouseHovered = true; pause(); }
  });
  benefitCarousel.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') { mouseHovered = false; schedule(); }
  });
  benefitCarousel.addEventListener('focusin', (event) => {
    keyboardFocused = Boolean(event.target?.matches?.(':focus-visible'));
    if (keyboardFocused) pause();
  });
  benefitCarousel.addEventListener('focusout', () => setTimeout(() => {
    keyboardFocused = Boolean(benefitCarousel.querySelector(':focus-visible')) || slides.matches(':focus-visible');
    schedule();
  }, 0));
  document.addEventListener('visibilitychange', schedule);
  reducedMotion.addEventListener('change', schedule);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }, { threshold: 0.25 }).observe(benefitCarousel);
  } else visible = true;
  show(0);
  // Commit the initial slide positions before enabling transitions.
  void slides.offsetWidth;
  slides.classList.add("is-ready");
  schedule();
})();
