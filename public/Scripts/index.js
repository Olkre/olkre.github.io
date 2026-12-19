const playbisPhone = document.querySelector(".playbis-phone");
const playbisIsIos = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
if (playbisPhone && playbisIsIos) {
  playbisPhone.classList.add("is-ios");
  playbisPhone.querySelectorAll(".playbis-ios-fallback").forEach((image) => {
    image.src = image.dataset.src;
  });
}

const emblaNode = document.querySelector(".embla");
const options = { loop: true };
const embla = EmblaCarousel(emblaNode, options);

const prevBtn = document.querySelector(".embla__button--prev");
const nextBtn = document.querySelector(".embla__button--next");
const dotsContainer = document.querySelector(".embla__dots");

function setupHeaderPagination(carousel, name) {
  const container = document.querySelector(`[data-pagination="${name}"]`);
  if (!container) return;

  const dots = carousel.scrollSnapList().map((_, index) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "slide-pagination__dot";
    dot.setAttribute("aria-label", `Show slide ${index + 1}`);
    dot.addEventListener("click", () => carousel.scrollTo(index));
    container.appendChild(dot);
    return dot;
  });
  const update = () => dots.forEach((dot, index) => {
    const selected = index === carousel.selectedScrollSnap();
    dot.classList.toggle("is-active", selected);
    if (selected) dot.setAttribute("aria-current", "true");
    else dot.removeAttribute("aria-current");
  });
  carousel.on("select", update);
  update();
}

const setupDots = () => {
  dotsContainer.innerHTML = "";
  embla.slideNodes().forEach((_, i) => {
    const dot = document.createElement("button");
    dot.classList.add("embla__dot");
    dot.addEventListener("click", () => embla.scrollTo(i));
    dotsContainer.appendChild(dot);
  });
};

const updateDots = () => {
  const allDots = dotsContainer.querySelectorAll(".embla__dot");
  allDots.forEach((dot) => dot.classList.remove("is-selected"));
  allDots[embla.selectedScrollSnap()].classList.add("is-selected");
};

prevBtn.addEventListener("click", embla.scrollPrev);
nextBtn.addEventListener("click", embla.scrollNext);

embla.on("select", updateDots);

setupDots();
updateDots();
setupHeaderPagination(embla, "embla");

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

  const renderProgress = () => {
    const active = embla.selectedScrollSnap();
    dotsContainer.querySelectorAll(".embla__dot").forEach((dot, index) => {
      const progress = index < active ? 1 : index === active ? elapsed / duration : 0;
      dot.style.setProperty("--story-progress", String(Math.min(1, progress)));
      if (index === active) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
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

$(document).ready(function () {
  $(".video-hover-trigger").hover(
    function () {
      if (this.id === "case4") return;
      console.log("video trigger activated");
      // on mouse enter
      var video = $(this).find("video")[0];
      var text = $(this).find(".hover-play-text")[0];
      video?.play().catch(() => {});
    },
    function () {
      if (this.id === "case4") return;
      // on mouse leave
      var video = $(this).find("video")[0];
      video?.pause();
    }
  );
});

// The Wood&Room logo animation loops by default; its control pauses or resumes it.
(() => {
  const card = document.querySelector("#case4");
  if (!card) return;
  const videos = [...card.querySelectorAll("video.hover-play-video")];
  if (!videos.length) return;

  const button = document.createElement("button");
  button.type = "button";
  button.className = "archive-video-toggle";
  button.setAttribute("aria-label", "Pause Wood&Room logo animation");
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';
  card.querySelector(":scope > .case-header")?.append(button);

  const sync = () => {
    const activeVideo = videos.find((video) => getComputedStyle(video).display !== "none") || videos[0];
    const playing = !activeVideo.paused;
    button.setAttribute("aria-label", `${playing ? "Pause" : "Play"} Wood&Room logo animation`);
    button.setAttribute("aria-pressed", String(!playing));
    button.innerHTML = playing
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7z"/></svg>';
  };
  videos.forEach((video) => {
    video.muted = true;
    video.loop = true;
    video.play().catch(() => {});
    video.addEventListener("play", sync);
    video.addEventListener("pause", sync);
  });
  button.addEventListener("click", () => {
    const activeVideo = videos.find((video) => getComputedStyle(video).display !== "none") || videos[0];
    if (activeVideo.paused) activeVideo.play().catch(() => {});
    else activeVideo.pause();
  });
  sync();
})();

// Keep each preview's status tied to its own video, including failed playback.
document.querySelectorAll("#case4, #case5").forEach((card) => {
  const video = card.querySelector("video.hover-play-video");
  const label = card.querySelector("[data-play-label]");
  if (!video || !label) return;
  const update = () => {
    label.textContent = video.paused ? "Hover to play" : "Playing";
    card.classList.toggle("is-playing", !video.paused);
  };
  video.addEventListener("play", update);
  video.addEventListener("pause", update);
  update();
});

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

// Arrange archive previews in the vertical grid.
(() => {
  const track = document.querySelector('.archive-track');
  if (!track) return;

  ['#case4', '#case-wr-scaling'].forEach((selector) => {
    const archivedCard = track.querySelector(selector);
    if (!archivedCard) return;
    archivedCard.querySelectorAll('video').forEach((video) => {
      video.pause();
      video.removeAttribute('src');
      video.querySelectorAll('source').forEach((source) => source.removeAttribute('src'));
      video.load();
    });
    archivedCard.remove();
  });
  const comingSoonCard = [...track.querySelectorAll('.cases-column > :is(div, section), .designathon-card')]
    .find((card) => card.querySelector(':scope > .case-header h4')?.textContent.trim().toLowerCase() === 'more coming soon..');
  comingSoonCard?.remove();

  // The archive shows the Playbis screen carousel as a preview; its in-card
  // pagination controls are unnecessary in this compact card layout.
  track.querySelector('#case1 > .case-header .slide-pagination')?.remove();

  // Group the related benefit designs into one rotating archive preview.
  const benefitCarousel = track.querySelector('#case2');
  if (benefitCarousel) {
    const benefitSources = [...benefitCarousel.querySelectorAll('.custom-embla__slide > .bcard')];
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
      clone.querySelectorAll('video').forEach((video) => {
        video.pause();
        video.preload = 'none';
      });
      return clone;
    });
    [...benefitSources, ...benefitClones].forEach((card) => {
      card.classList.remove('video-hover-trigger');
      window.jQuery?.(card).off('mouseenter mouseleave');
    });
    const benefits = [...benefitSources, ...benefitClones];
    const header = benefitCarousel.querySelector(':scope > .case-header');
    const oldControls = header?.querySelector('.slide-pagination');
    oldControls?.remove();
    if (header && benefits.length) {
      const slides = document.createElement('div');
      slides.className = 'archive-benefit-slides';
      slides.tabIndex = 0;
      slides.setAttribute('role', 'region');
      slides.setAttribute('aria-roledescription', 'carousel');
      slides.setAttribute('aria-label', '3D Benefit cards');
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
      benefits.forEach((benefit) => {
        benefit.classList.add('archive-benefit-slide');
        slides.append(benefit);
      });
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
          benefit.querySelectorAll('video').forEach((video) => {
            if (active) {
              try { video.currentTime = 0; } catch {}
              video.preload = 'auto';
              video.play().catch(() => {});
            } else video.pause();
          });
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
      benefitCarousel.replaceChildren(header, slides);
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
      schedule();
    }
  }

  const cards = [...track.querySelectorAll('.cases-column > :is(div, section), .designathon-card')]
    .filter((card) => card.querySelector(':scope > .case-header'));
  cards.forEach((card) => {
    const header = card.querySelector(':scope > .case-header');
    const workplaceCard = Boolean(card.querySelector(':scope > img[src$="case5_1.webp"]'));
    const airpodsCard = Boolean(card.querySelector(':scope > img[src$="case6.webp"]'));
    const preview = document.createElement('div');
    preview.className = 'archive-preview';
    [...card.childNodes].forEach((node) => {
      if (node !== header) preview.append(node);
    });
    const designathonVideo = preview.querySelector("video.designathon-preview");
    if (designathonVideo) {
      const crop = document.createElement("div");
      crop.className = "designathon-crop";
      designathonVideo.replaceWith(crop);
      crop.append(designathonVideo);

      const seekToMidpoint = () => {
        if (designathonVideo.dataset.initialSeekDone === "1") return;
        const duration = designathonVideo.duration;
        if (!Number.isFinite(duration) || duration <= 0) return;
        designathonVideo.dataset.initialSeekDone = "1";
        try {
          designathonVideo.currentTime = Math.min(duration * 0.55, Math.max(0, duration - 1));
        } catch {}
      };
      if (designathonVideo.readyState >= 1) seekToMidpoint();
      else designathonVideo.addEventListener("loadedmetadata", seekToMidpoint, { once: true });
    }
    const videoToggle = header.querySelector(".archive-video-toggle");
    if (videoToggle) preview.append(videoToggle);

    if (workplaceCard || airpodsCard) {
      card.classList.add(workplaceCard ? 'archive-workplace-card' : 'archive-airpods-card');
      const title = header.querySelector('h4');
      const projectLink = [...header.querySelectorAll('a[href]')]
        .find((link) => /^https?:/.test(link.href));
      if (projectLink && title) {
        const href = projectLink.href;
        const titleLink = document.createElement('a');
        titleLink.className = 'archive-title-link';
        titleLink.href = href;
        titleLink.target = '_blank';
        titleLink.rel = 'noopener noreferrer';
        title.replaceWith(titleLink);
        titleLink.append(title);

        const previewLink = document.createElement('a');
        previewLink.className = 'archive-preview-link';
        previewLink.href = href;
        previewLink.target = '_blank';
        previewLink.rel = 'noopener noreferrer';
        previewLink.setAttribute('aria-label', `Open ${title.textContent.trim()}`);
        preview.append(previewLink);
      }
    }
    card.prepend(preview);
  });
})();
