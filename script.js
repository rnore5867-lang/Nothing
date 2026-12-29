(() => {
  "use strict";

  const CORRECT_PASSWORD = "My love in iter";

  const screens = Array.from(document.querySelectorAll(".screen"));
  const globalBackBtn = document.getElementById("global-back-btn");
  const storyNav = document.getElementById("story-nav");
  const navDots = Array.from(document.querySelectorAll(".nav-dot"));
  const miniPlayer = document.getElementById("mini-player");

  // Lock screen
  const passwordForm = document.getElementById("password-form");
  const passwordInput = document.getElementById("password-input");
  const togglePasswordBtn = document.getElementById("toggle-password-btn");
  const passwordError = document.getElementById("password-error");
  const lockCard = document.querySelector(".lock-card");

  // Audio & players
  const bgMusic = document.getElementById("bg-music");
  const playerShowcase = document.querySelector(".player-showcase");
  const mainPlayBtn = document.getElementById("main-play-btn");
  const mainMuteBtn = document.getElementById("main-mute-btn");
  const mainVolume = document.getElementById("main-volume");
  const songProgress = document.getElementById("song-progress");
  const songCurrentTime = document.getElementById("song-current-time");
  const songDuration = document.getElementById("song-duration");
  const songStatusLabel = document.getElementById("song-status-label");

  const miniPlayBtn = document.getElementById("mini-play-btn");
  const miniPlayIcon = document.getElementById("mini-play-icon");
  const miniMuteBtn = document.getElementById("mini-mute-btn");
  const miniVolume = document.getElementById("mini-volume");
  const miniTime = document.getElementById("mini-time");
  const musicToast = document.getElementById("music-toast");

  // Screen 6: Confession
  const decisionPlayground = document.getElementById("decision-playground");
  const yesBtn = document.getElementById("yes-btn");
  const notYetBtn = document.getElementById("not-yet-btn");
  const pleadBox = document.getElementById("plead-box");
  const gentleDeclineCard = document.getElementById("gentle-decline-card");
  const acceptedKeepsake = document.getElementById("accepted-keepsake");
  const yesModal = document.getElementById("yes-modal");
  const storyStartsBtn = document.getElementById("story-starts-btn");
  const relationshipModal = document.getElementById("relationship-modal");
  const relQuestionView = document.getElementById("relationship-question-view");
  const relOutcomeView = document.getElementById("relationship-outcome-view");
  const relOutcomeHeading = document.getElementById("rel-outcome-heading");
  const relOutcomeMessage = document.getElementById("rel-outcome-message");
  const relYesBtn = document.getElementById("rel-yes-btn");
  const relTimeBtn = document.getElementById("rel-time-btn");
  const relNoBtn = document.getElementById("rel-no-btn");
  const relDodgeMsg = document.getElementById("rel-dodge-msg");
  const openMessageBoxBtn = document.getElementById("open-message-box-btn");
  const relMessageView = document.getElementById("relationship-message-view");
  const relSentView = document.getElementById("relationship-sent-view");
  const privateMessageForm = document.getElementById("private-message-form");
  const msgBodyInput = document.getElementById("msg-body-input");
  const msgNameInput = document.getElementById("msg-name-input");
  const msgConsentCheckbox = document.getElementById("msg-consent-checkbox");
  const msgHpWebsite = document.getElementById("msg-hp-website");
  const msgFormFeedback = document.getElementById("msg-form-feedback");
  const sendPrivateMsgBtn = document.getElementById("send-private-msg-btn");

  let selectedRelationshipResponse = "";

  let audioUnavailable = false;
  let toastTimer = null;
  let hoverDodgeCount = 0;
  const MAX_DESKTOP_DODGES = 3;
  const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;

  /* ---------- Navigation ---------- */
  const SCREEN_ORDER = [
    "screen-song",
    "screen-message",
    "screen-feelings",
    "screen-intro",
    "screen-confession"
  ];

  let currentScreenId = "screen-lock";

  function updateBackButtonState() {
    const isLocked = currentScreenId === "screen-lock";
    globalBackBtn.classList.toggle("hidden", isLocked);
    if (isLocked) return;

    const inModal =
      !yesModal.classList.contains("hidden") ||
      !relationshipModal.classList.contains("hidden");

    const onMusicRoot = currentScreenId === "screen-song" && !inModal;
    globalBackBtn.disabled = onMusicRoot;
    globalBackBtn.setAttribute("aria-disabled", onMusicRoot ? "true" : "false");
    globalBackBtn.title = onMusicRoot
      ? "Already at the beginning of your surprise"
      : "Go back to previous section";
  }

  function showScreen(screenId) {
    currentScreenId = screenId;
    screens.forEach((scr) => {
      scr.classList.toggle("active", scr.id === screenId);
    });

    const isLocked = screenId === "screen-lock";
    storyNav.classList.toggle("hidden", isLocked);
    // Show persistent mini player on Screens 3–6 (Screen 2 has the full showcase player)
    miniPlayer.classList.toggle("hidden", isLocked || screenId === "screen-song");

    const activeIdx = SCREEN_ORDER.indexOf(screenId);
    navDots.forEach((dot, idx) => {
      dot.classList.toggle("active", idx === activeIdx);
      dot.classList.toggle("done", idx < activeIdx);
    });

    updateBackButtonState();
    spawnHeartBurst(window.innerWidth / 2, window.innerHeight * 0.25, 4);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  globalBackBtn.addEventListener("click", () => {
    if (currentScreenId === "screen-lock") return;

    // 1. Relationship modal sub-views (never reloads or clears typed message)
    if (!relationshipModal.classList.contains("hidden")) {
      if (!relSentView.classList.contains("hidden")) {
        relSentView.classList.add("hidden");
        relMessageView.classList.remove("hidden");
      } else if (!relMessageView.classList.contains("hidden")) {
        relMessageView.classList.add("hidden");
        relOutcomeView.classList.remove("hidden");
      } else if (!relOutcomeView.classList.contains("hidden")) {
        relOutcomeView.classList.add("hidden");
        relQuestionView.classList.remove("hidden");
      } else {
        relationshipModal.classList.add("hidden");
        yesModal.classList.remove("hidden");
      }
      updateBackButtonState();
      return;
    }

    // 2. YES celebration modal -> back to confession screen
    if (!yesModal.classList.contains("hidden")) {
      yesModal.classList.add("hidden");
      updateBackButtonState();
      return;
    }

    // 3. Story screens -> previous screen (never back to password screen)
    const idx = SCREEN_ORDER.indexOf(currentScreenId);
    if (idx > 0) {
      showScreen(SCREEN_ORDER[idx - 1]);
    }
  });

  document.querySelectorAll(".next-screen-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.target;
      if (target) showScreen(target);
    });
  });

  /* ---------- Password Gate ---------- */
  togglePasswordBtn.addEventListener("click", () => {
    const hidden = passwordInput.type === "password";
    passwordInput.type = hidden ? "text" : "password";
    togglePasswordBtn.setAttribute("aria-label", hidden ? "Hide password" : "Show password");
  });

  passwordForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const entered = passwordInput.value.trim();

    if (entered !== CORRECT_PASSWORD) {
      passwordError.textContent = "Oops! That's not the magic word. Try again, sweetheart. 💗";
      passwordError.classList.remove("hidden");
      lockCard.classList.remove("shake");
      void lockCard.offsetWidth;
      lockCard.classList.add("shake");
      passwordInput.focus();
      return;
    }

    passwordError.classList.add("hidden");
    showScreen("screen-song");
    await attemptPlayMusic();
  });

  /* ---------- Music Player (Shared across all screens) ---------- */
  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "--:--";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  }

  function updateDurationDisplays() {
    const cur = bgMusic.currentTime || 0;
    const dur = Number.isFinite(bgMusic.duration) && bgMusic.duration > 0 ? bgMusic.duration : NaN;
    const curText = formatTime(cur);
    const durText = formatTime(dur);
    songCurrentTime.textContent = curText;
    songDuration.textContent = durText;
    miniTime.textContent = `${curText} / ${durText}`;
    if (Number.isFinite(dur) && dur > 0) {
      songProgress.value = String((cur / dur) * 100);
    } else {
      songProgress.value = "0";
    }
  }

  function showMusicToast(msg) {
    musicToast.textContent = msg;
    musicToast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      musicToast.classList.add("hidden");
    }, 5000);
  }

  function syncPlayerUI() {
    const playing = !bgMusic.paused && !bgMusic.ended;
    playerShowcase.classList.toggle("is-playing", playing);
    miniPlayer.classList.toggle("is-playing", playing);

    mainPlayBtn.textContent = playing ? "⏸ Pause Song" : "▶ Play Song";
    miniPlayIcon.textContent = playing ? "⏸" : "▶";

    if (audioUnavailable) {
      songStatusLabel.textContent = "Audio file missing (assets/music/your-song.mp3)";
    } else {
      songStatusLabel.textContent = playing ? "Playing softly for you ❤️" : "Paused";
    }

    const mutedIcon = bgMusic.muted || bgMusic.volume === 0 ? "🔇" : "🔊";
    mainMuteBtn.textContent = mutedIcon;
    miniMuteBtn.textContent = mutedIcon;
  }

  async function attemptPlayMusic() {
    if (audioUnavailable) return;
    bgMusic.volume = parseFloat(mainVolume.value) || 0.7;
    try {
      if (bgMusic.readyState === 0) {
        bgMusic.load();
      }
      await bgMusic.play();
      syncPlayerUI();
    } catch {
      syncPlayerUI();
      showMusicToast("Tap ▶ Play Song whenever you're ready to listen ❤️");
    }
  }

  async function togglePlayPause() {
    if (audioUnavailable) {
      showMusicToast("Could not load assets/music/your-song.mp3. Please check that the file exists.");
      return;
    }
    if (bgMusic.paused) {
      try {
        if (bgMusic.readyState === 0) {
          bgMusic.load();
        }
        await bgMusic.play();
      } catch {
        showMusicToast("Browser blocked playback — please tap ▶ again.");
      }
    } else {
      bgMusic.pause();
    }
    syncPlayerUI();
  }

  function setVolume(val) {
    const clamped = Math.max(0, Math.min(1, parseFloat(val) || 0));
    bgMusic.volume = clamped;
    mainVolume.value = String(clamped);
    miniVolume.value = String(clamped);
    if (clamped > 0 && bgMusic.muted) bgMusic.muted = false;
    syncPlayerUI();
  }

  function toggleMute() {
    bgMusic.muted = !bgMusic.muted;
    syncPlayerUI();
  }

  mainPlayBtn.addEventListener("click", togglePlayPause);
  miniPlayBtn.addEventListener("click", togglePlayPause);
  mainMuteBtn.addEventListener("click", toggleMute);
  miniMuteBtn.addEventListener("click", toggleMute);
  mainVolume.addEventListener("input", (e) => setVolume(e.target.value));
  miniVolume.addEventListener("input", (e) => setVolume(e.target.value));

  bgMusic.addEventListener("loadedmetadata", () => {
    audioUnavailable = false;
    updateDurationDisplays();
    syncPlayerUI();
  });

  bgMusic.addEventListener("durationchange", updateDurationDisplays);
  bgMusic.addEventListener("timeupdate", updateDurationDisplays);

  bgMusic.addEventListener("canplay", () => {
    audioUnavailable = false;
    syncPlayerUI();
  });

  bgMusic.addEventListener("ended", async () => {
    bgMusic.currentTime = 0;
    try {
      await bgMusic.play();
    } catch {
      syncPlayerUI();
    }
  });

  songProgress.addEventListener("input", () => {
    const dur = bgMusic.duration || 0;
    if (dur > 0) {
      bgMusic.currentTime = (parseFloat(songProgress.value) / 100) * dur;
    }
  });

  bgMusic.addEventListener("error", () => {
    audioUnavailable = true;
    syncPlayerUI();
    showMusicToast("Could not load assets/music/your-song.mp3. Please check that the file exists.");
  });

  bgMusic.addEventListener("play", syncPlayerUI);
  bgMusic.addEventListener("pause", syncPlayerUI);

  /* ---------- Screen 6: Confession YES / NOT YET ---------- */
  function moveNotYetNearby() {
    pleadBox.classList.remove("hidden");

    const box = decisionPlayground.getBoundingClientRect();
    const btnRect = notYetBtn.getBoundingClientRect();
    const yesRect = yesBtn.getBoundingClientRect();

    const maxLeft = Math.max(8, box.width - btnRect.width - 8);
    const maxTop = Math.max(8, box.height - btnRect.height - 8);

    let nextLeft = 8;
    let nextTop = 8;

    for (let i = 0; i < 20; i++) {
      const candLeft = 8 + Math.random() * Math.max(1, maxLeft - 8);
      const candTop = 8 + Math.random() * Math.max(1, maxTop - 8);

      const absLeft = box.left + candLeft;
      const absRight = absLeft + btnRect.width;
      const absTop = box.top + candTop;
      const absBottom = absTop + btnRect.height;

      const overlapsYes =
        absLeft < yesRect.right + 12 &&
        absRight > yesRect.left - 12 &&
        absTop < yesRect.bottom + 12 &&
        absBottom > yesRect.top - 12;

      const tooClose =
        Math.abs(absLeft - btnRect.left) < 28 &&
        Math.abs(absTop - btnRect.top) < 28;

      if (!overlapsYes && !tooClose) {
        nextLeft = candLeft;
        nextTop = candTop;
        break;
      }
    }

    notYetBtn.classList.add("is-dodging");
    notYetBtn.style.left = `${nextLeft}px`;
    notYetBtn.style.top = `${nextTop}px`;
  }

  ["mouseenter", "pointerenter"].forEach((evt) => {
    notYetBtn.addEventListener(evt, () => {
      moveNotYetNearby();
    });
  });

  ["pointerdown", "touchstart", "click"].forEach((evt) => {
    notYetBtn.addEventListener(
      evt,
      (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        moveNotYetNearby();
      },
      { passive: false }
    );
  });

  notYetBtn.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopImmediatePropagation();
      moveNotYetNearby();
    }
  });

  yesBtn.addEventListener("click", () => {
    pleadBox.classList.add("hidden");
    gentleDeclineCard.classList.add("hidden");
    yesModal.classList.remove("hidden");
    updateBackButtonState();
    launchCelebration();
  });

  let relDodgeCount = 0;
  const REL_DODGE_MESSAGES = [
    "Are you sure, Saranya? 🥺",
    "Please don't click me! ❤️",
    "Give us a little chance? 🥹",
    "Pretty please? 💗",
    "Waittt, think again! 😭",
    "You almost got me! 😂"
  ];

  function resetRelNoButton() {
    relDodgeCount = 0;
    relNoBtn.classList.remove("btn-rel-dodging");
    relNoBtn.style.left = "";
    relNoBtn.style.top = "";
    relNoBtn.style.width = "";
    relDodgeMsg.classList.add("hidden");
    relDodgeMsg.textContent = "";
  }

  function dodgeRelNoButton() {
    relDodgeCount += 1;
    const msgIdx = (relDodgeCount - 1) % REL_DODGE_MESSAGES.length;
    relDodgeMsg.textContent = REL_DODGE_MESSAGES[msgIdx];
    relDodgeMsg.classList.remove("hidden");

    const btnRect = relNoBtn.getBoundingClientRect();
    const yesRect = relYesBtn.getBoundingClientRect();
    const timeRect = relTimeBtn.getBoundingClientRect();

    const pad = 16;
    const minLeft = pad;
    const maxLeft = Math.max(pad, window.innerWidth - btnRect.width - pad);
    const minTop = pad;
    const maxTop = Math.max(pad, window.innerHeight - btnRect.height - pad);

    let nextLeft = minLeft;
    let nextTop = minTop;

    for (let i = 0; i < 24; i++) {
      const candLeft = minLeft + Math.random() * Math.max(1, maxLeft - minLeft);
      const candTop = minTop + Math.random() * Math.max(1, maxTop - minTop);
      const candRight = candLeft + btnRect.width;
      const candBottom = candTop + btnRect.height;

      const overlapsYes =
        candLeft < yesRect.right + 14 &&
        candRight > yesRect.left - 14 &&
        candTop < yesRect.bottom + 14 &&
        candBottom > yesRect.top - 14;

      const overlapsTime =
        candLeft < timeRect.right + 14 &&
        candRight > timeRect.left - 14 &&
        candTop < timeRect.bottom + 14 &&
        candBottom > timeRect.top - 14;

      const tooCloseToCurrent =
        Math.abs(candLeft - btnRect.left) < 40 &&
        Math.abs(candTop - btnRect.top) < 40;

      if (!overlapsYes && !overlapsTime && !tooCloseToCurrent) {
        nextLeft = candLeft;
        nextTop = candTop;
        break;
      }
    }

    relNoBtn.style.width = `${btnRect.width}px`;
    relNoBtn.classList.remove("btn-rel-dodging");
    void relNoBtn.offsetWidth;
    relNoBtn.classList.add("btn-rel-dodging");
    relNoBtn.style.left = `${nextLeft}px`;
    relNoBtn.style.top = `${nextTop}px`;
  }

  storyStartsBtn.addEventListener("click", () => {
    yesModal.classList.add("hidden");
    resetRelNoButton();
    relQuestionView.classList.remove("hidden");
    relOutcomeView.classList.add("hidden");
    relMessageView.classList.add("hidden");
    relSentView.classList.add("hidden");
    relationshipModal.classList.remove("hidden");
    updateBackButtonState();
  });

  function showRelationshipOutcome(choiceLabel, headingText, bodyText) {
    selectedRelationshipResponse = choiceLabel;
    relQuestionView.classList.add("hidden");
    if (headingText) {
      relOutcomeHeading.textContent = headingText;
      relOutcomeHeading.classList.remove("hidden");
    } else {
      relOutcomeHeading.classList.add("hidden");
    }
    relOutcomeMessage.textContent = bodyText;
    relOutcomeView.classList.remove("hidden");
  }

  relYesBtn.addEventListener("click", () => {
    launchCelebration();
    showRelationshipOutcome(
      "YES",
      "WAIT... IS THIS REALLY HAPPENING?! 😭❤️",
      "Thank you for giving us a chance, Saranya.\n\nLet's take things slowly, understand each other better, and create something beautiful together. ❤️"
    );
  });

  relTimeBtn.addEventListener("click", () => {
    showRelationshipOutcome(
      "MORE TIME",
      "",
      "Of course, Saranya. ❤️\n\nTake all the time you need. There's absolutely no pressure.\n\nYour comfort and feelings matter to me."
    );
  });

  ["mouseenter", "pointerenter"].forEach((evt) => {
    relNoBtn.addEventListener(evt, () => {
      dodgeRelNoButton();
    });
  });

  ["pointerdown", "touchstart", "click"].forEach((evt) => {
    relNoBtn.addEventListener(
      evt,
      (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        dodgeRelNoButton();
      },
      { passive: false }
    );
  });

  relNoBtn.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopImmediatePropagation();
      dodgeRelNoButton();
    }
  });

  // Proximity dodge if cursor approaches relNoBtn inside the relationship modal
  let lastProximityDodge = 0;
  relationshipModal.addEventListener("mousemove", (e) => {
    if (relQuestionView.classList.contains("hidden")) return;
    const now = Date.now();
    if (now - lastProximityDodge < 180) return;
    const rect = relNoBtn.getBoundingClientRect();
    const nearX = e.clientX >= rect.left - 18 && e.clientX <= rect.right + 18;
    const nearY = e.clientY >= rect.top - 14 && e.clientY <= rect.bottom + 14;
    if (nearX && nearY) {
      lastProximityDodge = now;
      dodgeRelNoButton();
    }
  });

  openMessageBoxBtn.addEventListener("click", () => {
    relOutcomeView.classList.add("hidden");
    msgFormFeedback.classList.add("hidden");
    relMessageView.classList.remove("hidden");
    msgBodyInput.focus();
  });

  privateMessageForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    msgFormFeedback.classList.add("hidden");

    const messageText = msgBodyInput.value.trim();
    if (!messageText) {
      msgFormFeedback.textContent = "Please write a little message before sending. ❤️";
      msgFormFeedback.classList.remove("hidden");
      msgBodyInput.focus();
      return;
    }

    if (!msgConsentCheckbox.checked) {
      msgFormFeedback.textContent =
        "Please check the consent box so I know you're comfortable sharing this message privately with me. ❤️";
      msgFormFeedback.classList.remove("hidden");
      msgConsentCheckbox.focus();
      return;
    }

    sendPrivateMsgBtn.disabled = true;
    sendPrivateMsgBtn.textContent = "Sending… 💌";

    try {
      const response = await fetch("/api/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selectedResponse: selectedRelationshipResponse || "NOT SPECIFIED",
          name: msgNameInput.value.trim(),
          message: messageText,
          consent: true,
          website: msgHpWebsite.value.trim()
        })
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        throw new Error(
          data.error || "Could not send your message right now. Please try again."
        );
      }

      relMessageView.classList.add("hidden");
      relSentView.classList.remove("hidden");
    } catch (err) {
      msgFormFeedback.textContent =
        err.message ||
        "Something went wrong while sending your message. Please try again in a moment.";
      msgFormFeedback.classList.remove("hidden");
    } finally {
      sendPrivateMsgBtn.disabled = false;
      sendPrivateMsgBtn.textContent = "SEND MY MESSAGE 💌";
    }
  });

  /* ---------- Ambient Floating Hearts & Petals ---------- */
  function initAmbientParticles() {
    const canvas = document.getElementById("ambient-canvas");
    const ctx = canvas.getContext("2d");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!ctx || reduceMotion) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    window.addEventListener("resize", () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });

    const items = Array.from({ length: 42 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 6 + Math.random() * 10,
      speedY: 0.28 + Math.random() * 0.48,
      driftX: (i % 5 === 0 ? 0.35 : 0) * (i % 2 === 0 ? 1 : -1),
      swayOffset: Math.random() * Math.PI * 2,
      alpha: 0.18 + Math.random() * 0.28,
      kind:
        i % 9 === 0
          ? "paw"
          : i % 5 === 0
          ? "star"
          : i % 4 === 0
          ? "sparkle"
          : i % 3 === 0
          ? "dot"
          : "heart",
      color: ["#C94F79", "#E0486D", "#9B65D9", "#E9A0BA"][i % 4]
    }));

    function drawHeart(x, y, size, color, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(size / 18, size / 18);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 5);
      ctx.bezierCurveTo(0, 0, -9, 0, -9, 6);
      ctx.bezierCurveTo(-9, 12, 0, 15, 0, 19);
      ctx.bezierCurveTo(0, 15, 9, 12, 9, 6);
      ctx.bezierCurveTo(9, 0, 0, 0, 0, 5);
      ctx.fill();
      ctx.restore();
    }

    function drawSparkle(x, y, size, color, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      const r = size * 0.42;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(0, 0, r, 0);
      ctx.quadraticCurveTo(0, 0, 0, r);
      ctx.quadraticCurveTo(0, 0, -r, 0);
      ctx.quadraticCurveTo(0, 0, 0, -r);
      ctx.fill();
      ctx.restore();
    }

    function drawPaw(x, y, size, color, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(size / 22, size / 22);
      ctx.globalAlpha = alpha * 0.85;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 4, 5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      [[-5, -2], [-1.7, -4.5], [1.7, -4.5], [5, -2]].forEach(([px, py]) => {
        ctx.beginPath();
        ctx.arc(px, py, 1.8, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    function tick(time) {
      ctx.clearRect(0, 0, width, height);
      const isPlayingMusic = !bgMusic.paused;
      const speedMult = isPlayingMusic ? 1.4 : 1;

      for (const p of items) {
        p.y -= p.speedY * speedMult;
        p.x += p.driftX;
        const swayX = p.x + Math.sin(time * 0.001 + p.swayOffset) * 16;
        if (p.y < -30 || p.x < -40 || p.x > width + 40) {
          p.y = height + 20;
          p.x = Math.random() * width;
        }
        if (p.kind === "heart") {
          drawHeart(swayX, p.y, p.size, p.color, p.alpha);
        } else if (p.kind === "sparkle" || p.kind === "star") {
          drawSparkle(swayX, p.y, p.size, "#FFF9F6", p.alpha + 0.12);
        } else if (p.kind === "paw") {
          drawPaw(swayX, p.y, p.size, p.color, p.alpha);
        } else {
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(swayX, p.y, p.size * 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  /* ---------- Heart Confetti & Rose Petals Celebration ---------- */
  function launchCelebration() {
    const canvas = document.getElementById("celebration-canvas");
    const ctx = canvas.getContext("2d");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!ctx || reduceMotion) return;

    const width = (canvas.width = window.innerWidth);
    const height = (canvas.height = window.innerHeight);

    const pieces = Array.from({ length: 90 }, (_, i) => ({
      x: Math.random() * width,
      y: -20 - Math.random() * height * 0.4,
      vx: (Math.random() - 0.5) * 2.5,
      vy: 2 + Math.random() * 2.8,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.08,
      size: 10 + Math.random() * 10,
      type: i % 3 === 0 ? "petal" : "heart",
      color: ["#C94F79", "#8E3158", "#E9A0BA", "#D9385A"][i % 4],
      alpha: 0.92
    }));

    let frame = 0;
    function animate() {
      frame += 1;
      ctx.clearRect(0, 0, width, height);

      let active = 0;
      for (const p of pieces) {
        p.x += p.vx + Math.sin(frame * 0.04 + p.rot) * 0.5;
        p.y += p.vy;
        p.rot += p.vRot;
        if (frame > 180) {
          p.alpha = Math.max(0, p.alpha - 0.012);
        }
        if (p.y < height + 40 && p.alpha > 0.01) {
          active += 1;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;

          if (p.type === "petal") {
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size * 0.55, p.size * 0.32, 0, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const s = p.size / 18;
            ctx.scale(s, s);
            ctx.beginPath();
            ctx.moveTo(0, -4);
            ctx.bezierCurveTo(0, -9, -9, -9, -9, -3);
            ctx.bezierCurveTo(-9, 3, 0, 6, 0, 10);
            ctx.bezierCurveTo(0, 6, 9, 3, 9, -3);
            ctx.bezierCurveTo(9, -9, 0, -9, 0, -4);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      if (active > 0) {
        requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    }

    requestAnimationFrame(animate);
  }

  /* ---------- Lightweight Heart Click Effects ---------- */
  function spawnHeartBurst(x, y, count = 5) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const colors = ["#C94F79", "#8E3158", "#E9A0BA"];
    for (let i = 0; i < count; i++) {
      const el = document.createElement("span");
      el.className = "click-heart";
      el.textContent = "♥";
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.style.color = colors[i % colors.length];
      el.style.setProperty("--dx", `${(Math.random() - 0.5) * 64}px`);
      el.style.setProperty("--dy", `${-18 - Math.random() * 44}px`);
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 760);
    }
  }

  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-primary, .btn-yes, .btn-soft-pink-primary");
    if (!btn || btn.disabled) return;
    const rect = btn.getBoundingClientRect();
    const cx = e.clientX || rect.left + rect.width / 2;
    const cy = e.clientY || rect.top + rect.height / 2;
    spawnHeartBurst(cx, cy, 5);
  });

  initAmbientParticles();
})();
