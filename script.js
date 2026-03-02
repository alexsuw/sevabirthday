const deck = document.getElementById("deck");
const panels = Array.from(document.querySelectorAll(".panel"));
const prevButton = document.getElementById("prevButton");
const nextButton = document.getElementById("nextButton");
const progressFill = document.querySelector(".progress__fill");
const soundToggle = document.getElementById("soundToggle");
const pinataButton = document.getElementById("pinataButton");
const pinata = document.getElementById("pinata");
const explosion = document.getElementById("explosion");
const finalScene = document.getElementById("finalScene");

const totalSlides = panels.length;
let activeIndex = 0;
let explosionTimer;
let dragState = null;
let audioContext = null;
let soundEnabled = true;
let lastSoundPanel = -1;

const poses = {
  smile: {
    leftArm: "rotate(10deg)",
    leftForearm: "rotate(8deg)",
    rightArm: "rotate(-18deg)",
    rightForearm: "rotate(-10deg)",
    mouthWidth: "1.8rem",
    mouthHeight: "0.32rem",
  },
  party: {
    leftArm: "rotate(42deg) translateY(-2px)",
    leftForearm: "rotate(28deg)",
    rightArm: "rotate(-42deg) translateY(-2px)",
    rightForearm: "rotate(-28deg)",
    mouthWidth: "2.1rem",
    mouthHeight: "0.36rem",
  },
  calm: {
    leftArm: "rotate(4deg)",
    leftForearm: "rotate(2deg)",
    rightArm: "rotate(-4deg)",
    rightForearm: "rotate(-2deg)",
    mouthWidth: "1.55rem",
    mouthHeight: "0.26rem",
  },
  point: {
    leftArm: "rotate(6deg)",
    leftForearm: "rotate(8deg)",
    rightArm: "rotate(-56deg) translate(8px, -8px)",
    rightForearm: "rotate(-12deg)",
    mouthWidth: "1.7rem",
    mouthHeight: "0.28rem",
  },
  open: {
    leftArm: "rotate(28deg)",
    leftForearm: "rotate(12deg)",
    rightArm: "rotate(-28deg)",
    rightForearm: "rotate(-12deg)",
    mouthWidth: "1.8rem",
    mouthHeight: "0.3rem",
  },
  cool: {
    leftArm: "rotate(2deg)",
    leftForearm: "rotate(8deg)",
    rightArm: "rotate(-18deg)",
    rightForearm: "rotate(-4deg)",
    mouthWidth: "1.95rem",
    mouthHeight: "0.34rem",
  },
  hit: {
    leftArm: "rotate(10deg)",
    leftForearm: "rotate(6deg)",
    rightArm: "rotate(-74deg) translate(12px, -18px)",
    rightForearm: "rotate(-18deg)",
    mouthWidth: "2rem",
    mouthHeight: "0.34rem",
  },
};

const explosionItems = [
  { icon: "₽", x: "-180px", y: "-130px", r: "-140deg", delay: "0.00s", left: "72%", top: "42%", size: "1.9rem" },
  { icon: "💸", x: "-120px", y: "-210px", r: "110deg", delay: "0.05s", left: "72%", top: "42%", size: "1.8rem" },
  { icon: "✦", x: "10px", y: "-220px", r: "-60deg", delay: "0.1s", left: "72%", top: "42%", size: "1.7rem" },
  { icon: "🎉", x: "130px", y: "-180px", r: "180deg", delay: "0.14s", left: "72%", top: "42%", size: "1.8rem" },
  { icon: "❤", x: "170px", y: "-70px", r: "90deg", delay: "0.18s", left: "72%", top: "42%", size: "1.6rem" },
  { icon: "🍬", x: "40px", y: "-260px", r: "-150deg", delay: "0.22s", left: "72%", top: "42%", size: "1.7rem" },
  { icon: "★", x: "-230px", y: "-40px", r: "140deg", delay: "0.26s", left: "72%", top: "42%", size: "1.7rem" },
  { icon: "⚡", x: "-40px", y: "-280px", r: "220deg", delay: "0.3s", left: "72%", top: "42%", size: "1.6rem" },
  { icon: "✺", x: "220px", y: "-120px", r: "-180deg", delay: "0.34s", left: "72%", top: "42%", size: "1.5rem" },
  { icon: "❋", x: "-260px", y: "-180px", r: "160deg", delay: "0.38s", left: "72%", top: "42%", size: "1.6rem" },
  { icon: "🖤", x: "120px", y: "-250px", r: "-100deg", delay: "0.42s", left: "72%", top: "42%", size: "1.4rem" },
];

function ensureAudioContext() {
  if (!soundEnabled) {
    return null;
  }

  if (!audioContext) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    audioContext = new AudioCtx();
  }

  if (audioContext.state === "suspended") {
    audioContext.resume();
  }

  return audioContext;
}

function tone({
  time,
  frequency = 440,
  duration = 0.12,
  type = "sine",
  gain = 0.04,
  endFrequency = frequency,
  pan = 0,
}) {
  const ctx = ensureAudioContext();
  if (!ctx) {
    return;
  }

  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const stereo = ctx.createStereoPanner ? ctx.createStereoPanner() : null;

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, time);
  osc.frequency.exponentialRampToValueAtTime(Math.max(endFrequency, 1), time + duration);

  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.exponentialRampToValueAtTime(gain, time + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, time + duration);

  osc.connect(amp);
  if (stereo) {
    stereo.pan.setValueAtTime(pan, time);
    amp.connect(stereo);
    stereo.connect(ctx.destination);
  } else {
    amp.connect(ctx.destination);
  }

  osc.start(time);
  osc.stop(time + duration + 0.02);
}

function noiseBurst({
  time,
  duration = 0.12,
  gain = 0.014,
  filterFrequency = 1400,
  pan = 0,
}) {
  const ctx = ensureAudioContext();
  if (!ctx) {
    return;
  }

  const buffer = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * duration)), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  }

  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const amp = ctx.createGain();
  const stereo = ctx.createStereoPanner ? ctx.createStereoPanner() : null;

  source.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(filterFrequency, time);

  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.exponentialRampToValueAtTime(gain, time + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, time + duration);

  source.connect(filter);
  filter.connect(amp);
  if (stereo) {
    stereo.pan.setValueAtTime(pan, time);
    amp.connect(stereo);
    stereo.connect(ctx.destination);
  } else {
    amp.connect(ctx.destination);
  }

  source.start(time);
  source.stop(time + duration + 0.02);
}

function playSlideSound(index) {
  if (!soundEnabled || index === lastSoundPanel) {
    return;
  }

  const ctx = ensureAudioContext();
  if (!ctx) {
    return;
  }

  const t = ctx.currentTime + 0.01;

  if (index === 0) {
    tone({ time: t, frequency: 392, endFrequency: 520, duration: 0.26, type: "sine", gain: 0.028 });
    tone({ time: t + 0.08, frequency: 520, endFrequency: 658, duration: 0.2, type: "triangle", gain: 0.022, pan: 0.15 });
  }

  if (index === 1) {
    [0, 0.05, 0.1, 0.16, 0.22].forEach((offset, step) => {
      tone({
        time: t + offset,
        frequency: 900 + step * 75,
        endFrequency: 760 + step * 50,
        duration: 0.045,
        type: "square",
        gain: 0.016,
        pan: step % 2 === 0 ? -0.16 : 0.16,
      });
    });
    noiseBurst({ time: t + 0.04, duration: 0.08, gain: 0.006, filterFrequency: 2100 });
  }

  if (index === 2) {
    tone({ time: t, frequency: 280, endFrequency: 360, duration: 0.34, type: "sine", gain: 0.022 });
    tone({ time: t + 0.12, frequency: 420, endFrequency: 510, duration: 0.26, type: "triangle", gain: 0.018 });
  }

  if (index === 3) {
    tone({ time: t, frequency: 500, endFrequency: 640, duration: 0.08, type: "square", gain: 0.013 });
    tone({ time: t + 0.08, frequency: 720, endFrequency: 900, duration: 0.11, type: "square", gain: 0.013 });
    noiseBurst({ time: t + 0.03, duration: 0.07, gain: 0.005, filterFrequency: 1800 });
  }

  if (index === 4) {
    tone({ time: t, frequency: 320, endFrequency: 430, duration: 0.18, type: "sine", gain: 0.018 });
    tone({ time: t + 0.1, frequency: 470, endFrequency: 530, duration: 0.16, type: "triangle", gain: 0.015 });
  }

  if (index === 5) {
    tone({ time: t, frequency: 620, endFrequency: 790, duration: 0.14, type: "triangle", gain: 0.018 });
    tone({ time: t + 0.06, frequency: 820, endFrequency: 980, duration: 0.16, type: "sine", gain: 0.016, pan: 0.18 });
  }

  if (index === 6) {
    tone({ time: t, frequency: 220, endFrequency: 330, duration: 0.2, type: "triangle", gain: 0.02 });
    tone({ time: t + 0.11, frequency: 330, endFrequency: 500, duration: 0.22, type: "square", gain: 0.014 });
  }

  lastSoundPanel = index;
}

function playSevaSound() {
  const ctx = ensureAudioContext();
  if (!ctx) {
    return;
  }

  const t = ctx.currentTime + 0.01;
  tone({ time: t, frequency: 540, endFrequency: 720, duration: 0.09, type: "triangle", gain: 0.014, pan: -0.12 });
  tone({ time: t + 0.07, frequency: 690, endFrequency: 580, duration: 0.1, type: "sine", gain: 0.012, pan: 0.12 });
}

function playDragSound() {
  const ctx = ensureAudioContext();
  if (!ctx) {
    return;
  }

  const t = ctx.currentTime + 0.01;
  tone({ time: t, frequency: 300, endFrequency: 250, duration: 0.05, type: "sine", gain: 0.008 });
}

function playPinataSound() {
  const ctx = ensureAudioContext();
  if (!ctx) {
    return;
  }

  const t = ctx.currentTime + 0.01;
  noiseBurst({ time: t, duration: 0.1, gain: 0.014, filterFrequency: 880 });
  tone({ time: t, frequency: 180, endFrequency: 120, duration: 0.12, type: "square", gain: 0.014 });
  [0.08, 0.13, 0.18, 0.24, 0.31].forEach((offset, index) => {
    tone({
      time: t + offset,
      frequency: 650 + index * 90,
      endFrequency: 430 + index * 60,
      duration: 0.08,
      type: "triangle",
      gain: 0.011,
      pan: index % 2 === 0 ? -0.22 : 0.22,
    });
  });
}

function sevaMarkup() {
  return `
    <div class="seva__rig">
      <div class="seva__hair"></div>
      <div class="seva__ear seva__ear--left"></div>
      <div class="seva__ear seva__ear--right"></div>
      <div class="seva__head">
        <span class="seva__brow seva__brow--left"></span>
        <span class="seva__brow seva__brow--right"></span>
        <span class="seva__eye seva__eye--left"></span>
        <span class="seva__eye seva__eye--right"></span>
        <span class="seva__nose"></span>
        <span class="seva__blush seva__blush--left"></span>
        <span class="seva__blush seva__blush--right"></span>
        <span class="seva__mouth"></span>
      </div>
      <div class="seva__neck"></div>
      <div class="seva__torso"></div>
      <div class="seva__arm seva__arm--left">
        <div class="seva__forearm seva__forearm--left">
          <div class="seva__hand seva__hand--left"></div>
        </div>
      </div>
      <div class="seva__arm seva__arm--right">
        <div class="seva__forearm seva__forearm--right">
          <div class="seva__hand seva__hand--right"></div>
        </div>
      </div>
      <div class="seva__leg seva__leg--left"></div>
      <div class="seva__leg seva__leg--right"></div>
      <div class="seva__shoe seva__shoe--left"></div>
      <div class="seva__shoe seva__shoe--right"></div>
    </div>
    <div class="seva__orbit" aria-hidden="true">
      <span></span>
      <span></span>
      <span></span>
    </div>
    <div class="seva__reaction" aria-hidden="true"></div>
  `;
}

function applyPose(sevaNode, poseName) {
  const pose = poses[poseName] || poses.smile;
  const leftArm = sevaNode.querySelector(".seva__arm--left");
  const rightArm = sevaNode.querySelector(".seva__arm--right");
  const leftForearm = sevaNode.querySelector(".seva__forearm--left");
  const rightForearm = sevaNode.querySelector(".seva__forearm--right");
  const mouth = sevaNode.querySelector(".seva__mouth");

  leftArm.style.transform = pose.leftArm;
  rightArm.style.transform = pose.rightArm;
  leftForearm.style.transform = pose.leftForearm;
  rightForearm.style.transform = pose.rightForearm;
  mouth.style.width = pose.mouthWidth;
  mouth.style.height = pose.mouthHeight;
}

function mountSeva() {
  document.querySelectorAll(".seva").forEach((node) => {
    node.innerHTML = sevaMarkup();
    applyPose(node, node.dataset.pose);
    setupSevaInteraction(node);
  });
}

function emitReaction(node) {
  const reaction = node.querySelector(".seva__reaction");
  reaction.innerHTML = `
    <span class="seva__reaction-item" style="--x:-36px;--y:-68px;--r:-18deg">✦</span>
    <span class="seva__reaction-item" style="--x:0px;--y:-88px;--r:8deg">❤</span>
    <span class="seva__reaction-item" style="--x:34px;--y:-64px;--r:18deg">✺</span>
  `;
  reaction.classList.remove("is-active");
  void reaction.offsetWidth;
  reaction.classList.add("is-active");
}

function triggerSevaWave(node) {
  const poseName = node.dataset.pose;
  applyPose(node, poseName);
  node.classList.remove("is-waving");
  node.classList.remove("is-excited");
  void node.offsetWidth;
  node.classList.add("is-waving");
  node.classList.add("is-excited");
  emitReaction(node);
  playSevaSound();

  window.setTimeout(() => {
    node.classList.remove("is-waving");
    node.classList.remove("is-excited");
    applyPose(node, poseName);
  }, 1250);
}

function updateDraggedSeva(clientX, clientY) {
  if (!dragState) {
    return;
  }

  const dx = clientX - dragState.startX;
  const dy = clientY - dragState.startY;
  dragState.moved = dragState.moved || Math.abs(dx) > 6 || Math.abs(dy) > 6;

  dragState.node.style.setProperty("--drag-x", `${dx}px`);
  dragState.node.style.setProperty("--drag-y", `${dy}px`);
  dragState.node.style.setProperty("--tilt", `${Math.max(-16, Math.min(16, dx / 10))}deg`);
}

function releaseDraggedSeva() {
  if (!dragState) {
    return;
  }

  const { node, pointerId, moved } = dragState;
  node.classList.remove("is-dragging");
  node.classList.add("is-returning");
  node.style.removeProperty("--drag-x");
  node.style.removeProperty("--drag-y");
  node.style.removeProperty("--tilt");

  if (pointerId !== null) {
    node.releasePointerCapture(pointerId);
  }

  if (!moved) {
    triggerSevaWave(node);
  } else {
    emitReaction(node);
    playDragSound();
  }

  window.setTimeout(() => {
    node.classList.remove("is-returning");
  }, 520);

  dragState = null;
}

function setupSevaInteraction(node) {
  node.addEventListener("click", (event) => {
    if (dragState && dragState.node === node && dragState.moved) {
      return;
    }

    if (event.detail > 0) {
      triggerSevaWave(node);
    }
  });

  node.addEventListener("pointerdown", (event) => {
    if (event.button !== undefined && event.button !== 0) {
      return;
    }

    dragState = {
      node,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    };

    node.setPointerCapture(event.pointerId);
    node.classList.remove("is-returning");
    node.classList.add("is-dragging");
  });

  node.addEventListener("pointermove", (event) => {
    if (!dragState || dragState.node !== node) {
      return;
    }

    updateDraggedSeva(event.clientX, event.clientY);
  });

  node.addEventListener("pointerup", () => {
    if (dragState && dragState.node === node) {
      releaseDraggedSeva();
    }
  });

  node.addEventListener("pointercancel", () => {
    if (dragState && dragState.node === node) {
      releaseDraggedSeva();
    }
  });
}

function mountExplosion() {
  explosion.innerHTML = explosionItems
    .map(
      (item) => `
        <span
          class="explosion__piece"
          style="--x:${item.x};--y:${item.y};--r:${item.r};--delay:${item.delay};--left:${item.left};--top:${item.top};--size:${item.size}"
        >${item.icon}</span>
      `
    )
    .join("");
}

function setActive(index) {
  activeIndex = index;
  panels.forEach((panel, panelIndex) => {
    panel.classList.toggle("is-active", panelIndex === index);
  });

  progressFill.style.width = `${((index + 1) / totalSlides) * 100}%`;
  prevButton.disabled = index === 0;
  nextButton.disabled = index === totalSlides - 1;
  prevButton.style.opacity = index === 0 ? "0.35" : "1";
  nextButton.style.opacity = index === totalSlides - 1 ? "0.35" : "1";
  playSlideSound(index);
}

function detectActivePanel() {
  const midpoint = deck.scrollLeft + deck.clientWidth / 2;
  let closestIndex = 0;
  let closestDistance = Number.POSITIVE_INFINITY;

  panels.forEach((panel, index) => {
    const center = panel.offsetLeft + panel.offsetWidth / 2;
    const distance = Math.abs(center - midpoint);
    if (distance < closestDistance) {
      closestDistance = distance;
      closestIndex = index;
    }
  });

  setActive(closestIndex);
}

function goToPanel(index) {
  const target = Math.max(0, Math.min(index, totalSlides - 1));
  panels[target].scrollIntoView({
    behavior: "smooth",
    inline: "start",
    block: "nearest",
  });
}

function triggerPinata() {
  pinata.classList.remove("is-hit", "is-broken");
  explosion.classList.remove("is-active");
  finalScene.classList.remove("is-exploding");
  void pinata.offsetWidth;
  pinata.classList.add("is-hit");
  playPinataSound();

  window.setTimeout(() => {
    pinata.classList.add("is-broken");
    void explosion.offsetWidth;
    explosion.classList.add("is-active");
    finalScene.classList.add("is-exploding");
  }, 180);

  window.clearTimeout(explosionTimer);
  explosionTimer = window.setTimeout(() => {
    explosion.classList.remove("is-active");
    pinata.classList.remove("is-hit", "is-broken");
    finalScene.classList.remove("is-exploding");
  }, 2300);
}

deck.addEventListener("scroll", detectActivePanel, { passive: true });
window.addEventListener("resize", detectActivePanel);

deck.addEventListener(
  "wheel",
  (event) => {
    if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
      deck.scrollLeft += event.deltaY;
      event.preventDefault();
    }
  },
  { passive: false }
);

prevButton.addEventListener("click", () => goToPanel(activeIndex - 1));
nextButton.addEventListener("click", () => goToPanel(activeIndex + 1));

document.addEventListener("keydown", (event) => {
  ensureAudioContext();
  if (event.key === "ArrowRight" || event.key === "PageDown") {
    event.preventDefault();
    goToPanel(activeIndex + 1);
  }

  if (event.key === "ArrowLeft" || event.key === "PageUp") {
    event.preventDefault();
    goToPanel(activeIndex - 1);
  }
});

pinataButton.addEventListener("click", triggerPinata);
soundToggle.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundToggle.classList.toggle("is-muted", !soundEnabled);
  soundToggle.setAttribute("aria-pressed", String(soundEnabled));
  soundToggle.textContent = soundEnabled ? "sound on" : "sound off";
  if (soundEnabled) {
    lastSoundPanel = -1;
    playSlideSound(activeIndex);
  }
});

document.addEventListener(
  "pointerdown",
  () => {
    if (!soundEnabled) {
      return;
    }

    const ctx = ensureAudioContext();
    if (ctx && ctx.state === "running" && lastSoundPanel === -1) {
      playSlideSound(activeIndex);
    }
  },
  { once: true }
);

mountSeva();
mountExplosion();
setActive(0);
