/* 발표·공유 모드 전용 도구 (스포트라이트 Zoom 돋보기 & 라이브 텍스트 입력창) */
(function () {
  const ZOOM_MIN = 1.3;
  const ZOOM_MAX = 4.5;
  const ZOOM_STEP = 0.2;
  const ZOOM_DEFAULT = 2.0;
  const LENS_MIN_RATIO = 0.32;
  const LENS_MAX_RATIO = 0.62;

  const NOTE_FONT_MIN = 28;
  const NOTE_FONT_MAX = 84;
  const NOTE_FONT_STEP = 4;
  const NOTE_FONT_DEFAULT = 44;
  const NOTE_RESIZE_MIN_W = 160;
  const NOTE_RESIZE_MIN_H = 72;
  const NOTE_THEMES = [
    { value: "dark", label: "어두운 배경 + 흰 글씨 + 노란 테두리" },
    { value: "yellow", label: "노란 배경 + 검정 글씨 + 검정 테두리" },
    { value: "light", label: "흰 배경 + 검정 글씨 + 파란 테두리" }
  ];

  const BG_CLICK_GUARD_MS = 260;

  function clamp(min, value, max) {
    return Math.min(Math.max(value, min), max);
  }

  function isEditableTarget(el) {
    if (!el || typeof el !== "object") return false;
    if (el.isContentEditable) return true;
    const tag = String(el.tagName || "").toUpperCase();
    if (tag === "TEXTAREA" || tag === "SELECT") return true;
    if (tag !== "INPUT") return false;
    const type = String(el.type || "text").toLowerCase();
    return !["button", "checkbox", "radio", "file", "range", "reset", "submit", "color"].includes(type);
  }

  function isKeyF(event) {
    return event.code === "KeyF" || String(event.key || "").toLowerCase() === "f" || event.key === "ㄹ";
  }

  function isKeyZ(event) {
    return event.code === "KeyZ" || String(event.key || "").toLowerCase() === "z" || event.key === "ㅋ";
  }

  function isKeyT(event) {
    return event.code === "KeyT" || String(event.key || "").toLowerCase() === "t" || event.key === "ㅅ";
  }

  function isEscapeKey(event) {
    return event.key === "Escape" || event.code === "Escape";
  }

  function lockEscapeKey() {
    try {
      const result = navigator.keyboard?.lock?.(["Escape"]);
      if (result && typeof result.catch === "function") {
        result.catch(() => {});
      }
    } catch (_err) {
      // file:// 환경이나 미지원 브라우저는 안전하게 무시
    }
  }

  function unlockEscapeKey() {
    try {
      navigator.keyboard?.unlock?.();
    } catch (_err) {
      // 안전하게 무시
    }
  }

  function init(context) {
    const {
      state,
      elements,
      togglePresentFullscreen,
      togglePassageShareFullscreen
    } = context || {};

    const pointer = {
      x: Math.round(window.innerWidth / 2),
      y: Math.round(window.innerHeight / 2),
      hasMoved: false
    };

    // 공통 상태
    let activePageKey = null;
    let suppressBackgroundClickUntil = 0;

    // 돋보기 상태
    let magnifierActive = false;
    let magnifierHost = null;
    let magnifierOverlay = null;
    let magnifierLens = null;
    let magnifierHud = null;
    let magnifierHudZoom = null;
    let magnifierCloneRoot = null;
    let magnifierObserver = null;
    let cloneRefreshRaf = null;
    let zoom = ZOOM_DEFAULT;
    let isPinned = false;
    let pinnedX = pointer.x;
    let pinnedY = pointer.y;

    // 라이브 텍스트 메모 상태
    let notesLayer = null;
    let notesHost = null;
    let notes = [];
    let noteSeq = 1;
    let noteZCounter = 1;

    function getActiveContext() {
      if (elements?.screenOffOverlay && !elements.screenOffOverlay.classList.contains("hidden")) {
        return null;
      }
      const fsEl = document.fullscreenElement;
      if (fsEl) {
        return { host: fsEl, isFullscreen: true, mode: state.mode };
      }
      if (state.mode === "present" && elements?.presentView) {
        return { host: elements.presentView, isFullscreen: false, mode: "present" };
      }
      if (state.mode === "passage-share" && elements?.passageShareView) {
        return { host: elements.passageShareView, isFullscreen: false, mode: "passage-share" };
      }
      if (state.mode === "vocabulary-share" && elements?.vocabularyShareView) {
        return { host: elements.vocabularyShareView, isFullscreen: false, mode: "vocabulary-share" };
      }
      return null;
    }

    function getCurrentPageKey() {
      if (state.mode === "present") {
        return `present:${state.currentPassageIndex}:${state.currentSentenceIndex}`;
      }
      if (state.mode === "passage-share") {
        return `passage-share:${state.currentPassageIndex}:${state.passageShareMode}`;
      }
      if (state.mode === "vocabulary-share") {
        return `vocabulary-share:${state.currentPassageIndex}:${state.vocabularyShareFocusRow ?? "all"}:${state.vocabularyShareSelectedItemId ?? "none"}`;
      }
      return `inactive:${state.mode}`;
    }

    function getStageScale() {
      return clamp(0.75, Math.min(window.innerWidth / 1600, window.innerHeight / 900), 1.35);
    }

    function updateStageScale() {
      const scale = String(Number(getStageScale().toFixed(3)));
      if (notesLayer) {
        notesLayer.style.setProperty("--pt-scale", scale);
      }
      if (magnifierOverlay) {
        magnifierOverlay.style.setProperty("--pt-scale", scale);
      }
    }

    function resetScrollOffsetsOnce(anchorEl, hostEl) {
      const isWindowedPassageShare = state.mode === "passage-share" && !document.fullscreenElement;
      try {
        window.scrollTo(0, 0);
      } catch (_err) {
        // 무시
      }
      if (document.documentElement) {
        document.documentElement.scrollTop = 0;
        document.documentElement.scrollLeft = 0;
      }
      if (document.body) {
        document.body.scrollTop = 0;
        document.body.scrollLeft = 0;
      }

      const candidates = [
        elements?.app,
        document.querySelector("main"),
        elements?.presentView,
        elements?.presentView?.querySelector?.(".presentation-stage-container"),
        elements?.presentView?.querySelector?.(".presentation-stage"),
        elements?.passageShareView,
        elements?.vocabularyShareView,
        hostEl
      ];

      if (anchorEl) {
        let cur = anchorEl.parentElement;
        while (cur && cur !== document.body && cur !== document.documentElement) {
          if (!(isWindowedPassageShare && cur.classList?.contains("passage-share-content"))) {
            candidates.push(cur);
          }
          cur = cur.parentElement;
        }
      }

      const seen = new Set();
      candidates.forEach((node) => {
        if (!node || seen.has(node)) return;
        seen.add(node);
        if (isWindowedPassageShare && node.classList?.contains("passage-share-content")) {
          return;
        }
        if (node.scrollTop !== 0) node.scrollTop = 0;
        if (node.scrollLeft !== 0) node.scrollLeft = 0;
      });
    }

    function resetScrollOffsets(anchorEl, hostEl) {
      const targetHost = hostEl || magnifierHost || notesHost || getActiveContext()?.host || null;
      resetScrollOffsetsOnce(anchorEl, targetHost);
      requestAnimationFrame(() => resetScrollOffsetsOnce(anchorEl, targetHost));
    }

    function getPointerCoords() {
      if (pointer.hasMoved) {
        return { x: pointer.x, y: pointer.y };
      }
      return {
        x: Math.round(window.innerWidth / 2),
        y: Math.round(window.innerHeight / 2)
      };
    }

    function suppressBackgroundClicks(ms = BG_CLICK_GUARD_MS) {
      suppressBackgroundClickUntil = Math.max(suppressBackgroundClickUntil, Date.now() + ms);
    }

    function isInsideToolUi(target) {
      if (!target || typeof target.closest !== "function") return false;
      return Boolean(
        target.closest(".pt-note") ||
        target.closest(".pt-magnifier-hud") ||
        target.closest(".pt-magnifier-overlay")
      );
    }

    function isInsideMagnifierUi(target) {
      if (!target) return false;
      if (magnifierOverlay && magnifierOverlay.contains(target)) return true;
      if (magnifierHud && magnifierHud.contains(target)) return true;
      return false;
    }

    /* ======================================================================
       돋보기 (Spotlight Zoom)
       ====================================================================== */
    function resolveLensBackgroundColor(host) {
      try {
        const hostBg = window.getComputedStyle(host).backgroundColor;
        if (hostBg && hostBg !== "transparent" && hostBg !== "rgba(0, 0, 0, 0)") {
          return hostBg;
        }
        if (elements?.app) {
          const appBg = window.getComputedStyle(elements.app).backgroundColor;
          if (appBg && appBg !== "transparent" && appBg !== "rgba(0, 0, 0, 0)") {
            return appBg;
          }
        }
      } catch (_err) {
        // 무시
      }
      const isDark = elements?.app?.dataset?.theme === "dark";
      return isDark ? "#0f172a" : "#f8fafc";
    }

    function getLensDiameter() {
      const t = (zoom - ZOOM_MIN) / (ZOOM_MAX - ZOOM_MIN);
      const ratio = LENS_MIN_RATIO + clamp(0, t, 1) * (LENS_MAX_RATIO - LENS_MIN_RATIO);
      return Math.round(Math.min(window.innerWidth, window.innerHeight) * ratio);
    }

    function updateMagnifierHud() {
      if (!magnifierHud || !magnifierHudZoom) return;
      magnifierHudZoom.textContent = `🔍 ${zoom.toFixed(1)}×`;
      magnifierHud.classList.toggle("is-pinned", isPinned);
      if (magnifierOverlay) {
        magnifierOverlay.classList.toggle("is-pinned", isPinned);
      }
    }

    function updateMagnifierGeometry() {
      if (!magnifierActive || !magnifierHost || !magnifierLens) return;

      const diameter = getLensDiameter();
      const radius = diameter / 2;
      const coords = isPinned ? { x: pinnedX, y: pinnedY } : getPointerCoords();
      const hostRect = magnifierHost.getBoundingClientRect();

      magnifierLens.style.width = `${diameter}px`;
      magnifierLens.style.height = `${diameter}px`;
      magnifierLens.style.transform = `translate3d(${coords.x - radius}px, ${coords.y - radius}px, 0)`;

      if (magnifierCloneRoot) {
        const lx = coords.x - hostRect.left;
        const ly = coords.y - hostRect.top;
        const tx = radius - lx * zoom;
        const ty = radius - ly * zoom;
        magnifierCloneRoot.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${zoom})`;
      }

      updateMagnifierHud();
    }

    function collectNonMagnifierElements(root, selector) {
      return Array.from(root.querySelectorAll(selector)).filter((el) => {
        return !(el.closest(".pt-magnifier-overlay") || el.closest(".pt-magnifier-hud"));
      });
    }

    function rebuildMagnifierClone() {
      if (!magnifierActive || !magnifierHost || !magnifierLens) return;

      const hostRect = magnifierHost.getBoundingClientRect();
      const isHostFullscreen = document.fullscreenElement === magnifierHost;

      // 원본의 입력값과 스크롤 상태를 복제 전에 수집
      const origTextareas = collectNonMagnifierElements(magnifierHost, "textarea");
      const origInputs = collectNonMagnifierElements(magnifierHost, "input");
      const origSelects = collectNonMagnifierElements(magnifierHost, "select");
      const origScrollables = [];
      const allOrigEls = [magnifierHost, ...collectNonMagnifierElements(magnifierHost, "*")];
      allOrigEls.forEach((el, idx) => {
        if (el.scrollTop > 0 || el.scrollLeft > 0) {
          origScrollables.push({ idx, scrollTop: el.scrollTop, scrollLeft: el.scrollLeft });
        }
      });

      const clone = magnifierHost.cloneNode(true);

      // 복제본 내 오버레이/HUD 제거
      clone.querySelectorAll(".pt-magnifier-overlay, .pt-magnifier-hud").forEach((el) => el.remove());

      // 중복 id 제거
      clone.removeAttribute("id");
      clone.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));

      // 전체화면 의사 클래스 미러링
      if (isHostFullscreen) {
        clone.classList.add("pt-clone-fullscreen");
      }

      // 복제 루트 기준 크기 및 스케일 변수
      clone.classList.add("pt-magnifier-clone-root");
      clone.style.width = `${hostRect.width}px`;
      clone.style.height = `${hostRect.height}px`;
      clone.style.setProperty("--pt-scale", String(Number(getStageScale().toFixed(3))));
      clone.setAttribute("aria-hidden", "true");

      // textarea / input / select 값 동기화
      const cloneTextareas = clone.querySelectorAll("textarea");
      origTextareas.forEach((origTa, idx) => {
        const cloneTa = cloneTextareas[idx];
        if (!cloneTa) return;
        cloneTa.value = origTa.value;
        cloneTa.textContent = origTa.value;
        cloneTa.setAttribute("tabindex", "-1");
      });

      const cloneInputs = clone.querySelectorAll("input");
      origInputs.forEach((origInput, idx) => {
        const cloneInput = cloneInputs[idx];
        if (!cloneInput) return;
        cloneInput.value = origInput.value;
        cloneInput.checked = origInput.checked;
        cloneInput.setAttribute("tabindex", "-1");
      });

      const cloneSelects = clone.querySelectorAll("select");
      origSelects.forEach((origSelect, idx) => {
        const cloneSelect = cloneSelects[idx];
        if (!cloneSelect) return;
        cloneSelect.selectedIndex = origSelect.selectedIndex;
        cloneSelect.setAttribute("tabindex", "-1");
      });

      // 윈도우 모드에서 position: fixed 자식의 좌표 보정
      if (!isHostFullscreen) {
        const fixedSelectors = [
          ".pt-notes-layer",
          ".element-detail-overlay",
          ".passage-share-topic-modal",
          ".vocab-image-overlay"
        ].join(", ");
        clone.querySelectorAll(fixedSelectors).forEach((fixedEl) => {
          fixedEl.style.left = `${-hostRect.left}px`;
          fixedEl.style.top = `${-hostRect.top}px`;
          fixedEl.style.right = "auto";
          fixedEl.style.bottom = "auto";
          fixedEl.style.width = `${window.innerWidth}px`;
          fixedEl.style.height = `${window.innerHeight}px`;
        });
      }

      // 배경색 동기화
      magnifierLens.style.setProperty("--pt-lens-bg", resolveLensBackgroundColor(magnifierHost));

      magnifierLens.innerHTML = "";
      magnifierLens.appendChild(clone);
      magnifierCloneRoot = clone;

      // 복제 후 스크롤 오프셋 동기화
      if (origScrollables.length > 0) {
        const allCloneEls = [clone, ...clone.querySelectorAll("*")];
        origScrollables.forEach(({ idx, scrollTop, scrollLeft }) => {
          const cloneEl = allCloneEls[idx];
          if (!cloneEl) return;
          cloneEl.scrollTop = scrollTop;
          cloneEl.scrollLeft = scrollLeft;
        });
      }

      updateMagnifierGeometry();
    }

    function scheduleCloneRefresh() {
      if (!magnifierActive || cloneRefreshRaf !== null) return;
      cloneRefreshRaf = requestAnimationFrame(() => {
        cloneRefreshRaf = null;
        if (!magnifierActive) return;
        const nextKey = getCurrentPageKey();
        if (activePageKey !== null && nextKey !== activePageKey) {
          cleanupAllTools();
          return;
        }
        rebuildMagnifierClone();
      });
    }

    function disconnectMagnifierObserver() {
      if (magnifierObserver) {
        magnifierObserver.disconnect();
        magnifierObserver = null;
      }
      if (cloneRefreshRaf !== null) {
        cancelAnimationFrame(cloneRefreshRaf);
        cloneRefreshRaf = null;
      }
    }

    function connectMagnifierObserver() {
      disconnectMagnifierObserver();
      if (!magnifierHost || typeof MutationObserver !== "function") return;
      magnifierObserver = new MutationObserver((mutations) => {
        const hasRelevantMutation = mutations.some((mutation) => {
          if (isInsideMagnifierUi(mutation.target)) return false;
          if (
            mutation.addedNodes.length > 0 &&
            Array.from(mutation.addedNodes).every((node) => isInsideMagnifierUi(node))
          ) {
            return false;
          }
          if (
            mutation.removedNodes.length > 0 &&
            Array.from(mutation.removedNodes).every((node) => isInsideMagnifierUi(node))
          ) {
            return false;
          }
          return true;
        });
        if (!hasRelevantMutation) return;

        const nextKey = getCurrentPageKey();
        if (activePageKey !== null && nextKey !== activePageKey) {
          cleanupAllTools();
          return;
        }
        scheduleCloneRefresh();
      });
      magnifierObserver.observe(magnifierHost, {
        childList: true,
        subtree: true,
        attributes: true,
        characterData: true
      });
    }

    function openMagnifier() {
      const ctx = getActiveContext();
      if (!ctx) return;

      if (magnifierActive && magnifierHost === ctx.host) {
        updateMagnifierGeometry();
        return;
      }

      closeMagnifier();
      activePageKey = getCurrentPageKey();
      magnifierActive = true;
      magnifierHost = ctx.host;
      zoom = ZOOM_DEFAULT;
      isPinned = false;

      const coords = getPointerCoords();
      pinnedX = coords.x;
      pinnedY = coords.y;

      magnifierOverlay = document.createElement("div");
      magnifierOverlay.className = "pt-magnifier-overlay";
      magnifierOverlay.setAttribute("role", "presentation");
      magnifierOverlay.style.setProperty("--pt-scale", String(Number(getStageScale().toFixed(3))));

      magnifierLens = document.createElement("div");
      magnifierLens.className = "pt-magnifier-lens";
      magnifierOverlay.appendChild(magnifierLens);

      magnifierHud = document.createElement("div");
      magnifierHud.className = "pt-magnifier-hud";
      magnifierHud.setAttribute("role", "region");
      magnifierHud.setAttribute("aria-label", "돋보기 제어 안내");

      magnifierHudZoom = document.createElement("span");
      magnifierHudZoom.className = "pt-hud-zoom";
      magnifierHudZoom.textContent = `🔍 ${zoom.toFixed(1)}×`;

      const pinBadge = document.createElement("span");
      pinBadge.className = "pt-hud-pin";
      pinBadge.textContent = "📌 고정";

      const hint = document.createElement("span");
      hint.className = "pt-hud-hint";
      hint.textContent = "Ctrl+휠 크기 · 클릭 고정 · Z/Esc 해제";

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "pt-hud-close";
      closeBtn.setAttribute("aria-label", "돋보기 닫기");
      closeBtn.title = "돋보기 닫기 (Z / Esc)";
      closeBtn.textContent = "✕";

      closeBtn.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        suppressBackgroundClicks();
        closeMagnifier();
      });

      magnifierHud.appendChild(magnifierHudZoom);
      magnifierHud.appendChild(pinBadge);
      magnifierHud.appendChild(hint);
      magnifierHud.appendChild(closeBtn);

      // 배경 클릭/포인터 전파 차단
      magnifierOverlay.addEventListener("pointerdown", (event) => {
        event.stopPropagation();
      });
      magnifierOverlay.addEventListener("mousedown", (event) => {
        event.stopPropagation();
      });
      magnifierOverlay.addEventListener("click", (event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        isPinned = !isPinned;
        if (isPinned) {
          pinnedX = event.clientX;
          pinnedY = event.clientY;
        } else {
          pointer.x = event.clientX;
          pointer.y = event.clientY;
          pointer.hasMoved = true;
        }
        updateMagnifierGeometry();
      });

      magnifierHud.addEventListener("pointerdown", (event) => event.stopPropagation());
      magnifierHud.addEventListener("mousedown", (event) => event.stopPropagation());
      magnifierHud.addEventListener("click", (event) => event.stopPropagation());

      magnifierHost.appendChild(magnifierOverlay);
      magnifierHost.appendChild(magnifierHud);

      rebuildMagnifierClone();
      connectMagnifierObserver();
    }

    function closeMagnifier() {
      disconnectMagnifierObserver();
      magnifierActive = false;
      isPinned = false;
      magnifierCloneRoot = null;
      if (magnifierOverlay) {
        magnifierOverlay.remove();
        magnifierOverlay = null;
      }
      if (magnifierHud) {
        magnifierHud.remove();
        magnifierHud = null;
      }
      magnifierLens = null;
      magnifierHudZoom = null;
      magnifierHost = null;
    }

    function toggleMagnifier() {
      if (magnifierActive) {
        closeMagnifier();
      } else {
        openMagnifier();
      }
    }

    /* ======================================================================
       라이브 텍스트 입력창 (Live Text Notes)
       ====================================================================== */
    function ensureNotesLayer(host) {
      if (notesLayer && notesHost === host && notesLayer.isConnected) {
        return notesLayer;
      }
      if (notesLayer) {
        notesLayer.remove();
      }
      notesLayer = document.createElement("div");
      notesLayer.className = "pt-notes-layer";
      notesLayer.style.setProperty("--pt-scale", String(Number(getStageScale().toFixed(3))));
      notesHost = host;
      host.appendChild(notesLayer);
      return notesLayer;
    }

    function clampNotePosition(note, x, y) {
      const rect = note.el.getBoundingClientRect();
      const width = rect.width || 220;
      const height = rect.height || 76;
      const minX = 8;
      const minY = 8;
      const maxX = Math.max(minX, window.innerWidth - width - 8);
      const maxY = Math.max(minY, window.innerHeight - height - 8);
      const nextX = clamp(minX, Math.round(x), maxX);
      const nextY = clamp(minY, Math.round(y), maxY);
      return { x: nextX, y: nextY };
    }

    function applyNotePosition(note, x, y) {
      note.x = x;
      note.y = y;
      note.el.style.left = `${x}px`;
      note.el.style.top = `${y}px`;
      note.el.classList.toggle("is-toolbar-bottom", y < 54);
    }

    function bringNoteToFront(note) {
      noteZCounter += 1;
      note.el.style.zIndex = String(noteZCounter);
    }

    function removeNote(noteId) {
      const index = notes.findIndex((item) => item.id === noteId);
      if (index === -1) return;
      const [removed] = notes.splice(index, 1);
      removed.el.remove();
      if (notes.length === 0 && notesLayer) {
        notesLayer.remove();
        notesLayer = null;
        notesHost = null;
      }
      scheduleCloneRefresh();
    }

    function clearAllNotes() {
      if (notes.length === 0) return;
      notes.forEach((note) => note.el.remove());
      notes = [];
      if (notesLayer) {
        notesLayer.remove();
        notesLayer = null;
        notesHost = null;
      }
      scheduleCloneRefresh();
    }

    function syncNoteReplicatedValue(note) {
      note.wrap.dataset.replicatedValue = note.textarea.value;
    }

    function setNoteTheme(note, themeValue) {
      note.theme = themeValue;
      note.el.dataset.theme = themeValue;
      note.el.querySelectorAll(".pt-theme-swatch").forEach((swatch) => {
        const isActive = swatch.dataset.theme === themeValue;
        swatch.classList.toggle("is-active", isActive);
        swatch.setAttribute("aria-pressed", String(isActive));
      });
      scheduleCloneRefresh();
    }

    function adjustNoteFontSize(note, delta) {
      note.fontSize = clamp(NOTE_FONT_MIN, note.fontSize + delta, NOTE_FONT_MAX);
      note.el.style.setProperty("--pt-note-size", `${note.fontSize}px`);
      const clamped = clampNotePosition(note, note.x, note.y);
      applyNotePosition(note, clamped.x, clamped.y);
      scheduleCloneRefresh();
    }

    function createLiveNoteAt(clientX, clientY) {
      const ctx = getActiveContext();
      if (!ctx) return null;

      activePageKey = getCurrentPageKey();
      const layer = ensureNotesLayer(ctx.host);

      const note = {
        id: `pt-note-${noteSeq++}`,
        el: null,
        textarea: null,
        wrap: null,
        x: 0,
        y: 0,
        fontSize: NOTE_FONT_DEFAULT,
        theme: "dark",
        isDragging: false,
        isResizing: false,
        customWidth: null,
        customHeight: null
      };

      const noteEl = document.createElement("div");
      noteEl.className = "pt-note";
      noteEl.dataset.noteId = note.id;
      noteEl.dataset.theme = note.theme;
      noteEl.style.setProperty("--pt-note-size", `${note.fontSize}px`);

      // 미니 플로팅 툴바
      const toolbar = document.createElement("div");
      toolbar.className = "pt-note-toolbar";
      // 툴바 버튼 클릭/드래그 시 textarea blur로 빈 메모가 삭제되는 현상 방지
      toolbar.addEventListener("mousedown", (event) => {
        event.preventDefault();
        event.stopPropagation();
      });

      const dragHandle = document.createElement("button");
      dragHandle.type = "button";
      dragHandle.className = "pt-note-drag-handle";
      dragHandle.tabIndex = -1;
      dragHandle.title = "드래그하여 위치 이동";
      dragHandle.textContent = "⠿ 이동";

      const decBtn = document.createElement("button");
      decBtn.type = "button";
      decBtn.className = "pt-note-btn";
      decBtn.tabIndex = -1;
      decBtn.title = "글자 작게";
      decBtn.textContent = "A-";
      decBtn.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        adjustNoteFontSize(note, -NOTE_FONT_STEP);
      });

      const incBtn = document.createElement("button");
      incBtn.type = "button";
      incBtn.className = "pt-note-btn";
      incBtn.tabIndex = -1;
      incBtn.title = "글자 크게";
      incBtn.textContent = "A+";
      incBtn.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        adjustNoteFontSize(note, NOTE_FONT_STEP);
      });

      const themeGroup = document.createElement("div");
      themeGroup.className = "pt-theme-group";
      NOTE_THEMES.forEach(({ value, label }) => {
        const swatch = document.createElement("button");
        swatch.type = "button";
        swatch.className = "pt-theme-swatch";
        swatch.dataset.theme = value;
        swatch.tabIndex = -1;
        swatch.title = label;
        swatch.setAttribute("aria-label", label);
        swatch.classList.toggle("is-active", value === note.theme);
        swatch.setAttribute("aria-pressed", String(value === note.theme));
        swatch.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          setNoteTheme(note, value);
        });
        themeGroup.appendChild(swatch);
      });

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "pt-note-btn pt-note-close";
      closeBtn.tabIndex = -1;
      closeBtn.title = "메모 삭제";
      closeBtn.setAttribute("aria-label", "메모 삭제");
      closeBtn.textContent = "✕";
      closeBtn.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        suppressBackgroundClicks();
        removeNote(note.id);
      });

      toolbar.appendChild(dragHandle);
      toolbar.appendChild(decBtn);
      toolbar.appendChild(incBtn);
      toolbar.appendChild(themeGroup);
      toolbar.appendChild(closeBtn);

      // CSS Grid 자동 확장 입력 영역
      const wrap = document.createElement("div");
      wrap.className = "pt-note-editor-wrap";
      wrap.dataset.replicatedValue = "";

      const textarea = document.createElement("textarea");
      textarea.className = "pt-note-textarea";
      textarea.rows = 1;
      textarea.placeholder = "내용 입력...";
      textarea.setAttribute("spellcheck", "false");
      textarea.setAttribute("aria-label", "라이브 텍스트 메모");

      const resizeE = document.createElement("div");
      resizeE.className = "pt-note-resize-handle is-e";
      resizeE.title = "드래그하여 가로 크기 조절";
      resizeE.setAttribute("aria-hidden", "true");

      const resizeS = document.createElement("div");
      resizeS.className = "pt-note-resize-handle is-s";
      resizeS.title = "드래그하여 세로 크기 조절";
      resizeS.setAttribute("aria-hidden", "true");

      const resizeSE = document.createElement("div");
      resizeSE.className = "pt-note-resize-handle is-se";
      resizeSE.title = "드래그하여 크기 조절";
      resizeSE.setAttribute("aria-hidden", "true");

      wrap.appendChild(textarea);
      noteEl.appendChild(toolbar);
      noteEl.appendChild(wrap);
      noteEl.appendChild(resizeE);
      noteEl.appendChild(resizeS);
      noteEl.appendChild(resizeSE);

      note.el = noteEl;
      note.textarea = textarea;
      note.wrap = wrap;

      // 초기 좌표 클램핑 (상단 툴바 공간 56px 및 확대된 초기 폭 360px 반영)
      const initialX = clamp(16, Math.round(clientX), Math.max(16, window.innerWidth - 380));
      const initialY = clamp(56, Math.round(clientY), Math.max(56, window.innerHeight - 100));
      applyNotePosition(note, initialX, initialY);
      bringNoteToFront(note);

      // 마우스 드래그 크기 조절 (setPointerCapture)
      const bindResizeHandle = (handleEl, { resizeX, resizeY }) => {
        let startX = 0;
        let startY = 0;
        let startW = 0;
        let startH = 0;
        let resizePointerId = null;

        // 빈 메모 리사이즈 시작 시 textarea blur 오삭제 방지
        handleEl.addEventListener("mousedown", (event) => {
          event.preventDefault();
          event.stopPropagation();
        });

        const stopResize = (event) => {
          if (!note.isResizing || (resizePointerId !== null && event.pointerId !== resizePointerId)) {
            return;
          }
          try {
            if (handleEl.hasPointerCapture?.(event.pointerId)) {
              handleEl.releasePointerCapture(event.pointerId);
            }
          } catch (_err) {
            // 무시
          }
          note.isResizing = false;
          resizePointerId = null;
          noteEl.classList.remove("is-resizing");
          suppressBackgroundClicks();
          scheduleCloneRefresh();
        };

        handleEl.addEventListener("pointerdown", (event) => {
          if (event.button !== 0 && event.pointerType === "mouse") return;
          event.preventDefault();
          event.stopPropagation();
          note.isResizing = true;
          resizePointerId = event.pointerId;
          bringNoteToFront(note);
          const wrapRect = wrap.getBoundingClientRect();
          startX = event.clientX;
          startY = event.clientY;
          startW = wrapRect.width;
          startH = wrapRect.height;
          noteEl.classList.add("is-resizing");
          try {
            handleEl.setPointerCapture?.(event.pointerId);
          } catch (_err) {
            // 무시
          }
        });

        handleEl.addEventListener("pointermove", (event) => {
          if (!note.isResizing || (resizePointerId !== null && event.pointerId !== resizePointerId)) {
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          const maxW = Math.max(NOTE_RESIZE_MIN_W, window.innerWidth - note.x - 12);
          const maxH = Math.max(NOTE_RESIZE_MIN_H, window.innerHeight - note.y - 12);
          if (resizeX) {
            const nextW = clamp(NOTE_RESIZE_MIN_W, Math.round(startW + (event.clientX - startX)), maxW);
            note.customWidth = nextW;
            wrap.style.width = `${nextW}px`;
            wrap.style.minWidth = "0";
            wrap.style.maxWidth = "none";
          }
          if (resizeY) {
            const nextH = clamp(NOTE_RESIZE_MIN_H, Math.round(startH + (event.clientY - startY)), maxH);
            note.customHeight = nextH;
            wrap.style.minHeight = `${nextH}px`;
          }
          scheduleCloneRefresh();
        });

        handleEl.addEventListener("pointerup", stopResize);
        handleEl.addEventListener("pointercancel", stopResize);
      };

      bindResizeHandle(resizeE, { resizeX: true, resizeY: false });
      bindResizeHandle(resizeS, { resizeX: false, resizeY: true });
      bindResizeHandle(resizeSE, { resizeX: true, resizeY: true });

      // 포인터 드래그 이동 (setPointerCapture)
      let dragOffsetX = 0;
      let dragOffsetY = 0;
      let activePointerId = null;

      const stopDrag = (event) => {
        if (!note.isDragging || (activePointerId !== null && event.pointerId !== activePointerId)) {
          return;
        }
        try {
          if (dragHandle.hasPointerCapture?.(event.pointerId)) {
            dragHandle.releasePointerCapture(event.pointerId);
          }
        } catch (_err) {
          // 무시
        }
        note.isDragging = false;
        activePointerId = null;
        noteEl.classList.remove("is-dragging");
        suppressBackgroundClicks();
        scheduleCloneRefresh();
      };

      dragHandle.addEventListener("pointerdown", (event) => {
        if (event.button !== 0 && event.pointerType === "mouse") return;
        event.preventDefault();
        event.stopPropagation();
        note.isDragging = true;
        activePointerId = event.pointerId;
        bringNoteToFront(note);
        dragOffsetX = event.clientX - note.x;
        dragOffsetY = event.clientY - note.y;
        noteEl.classList.add("is-dragging");
        try {
          dragHandle.setPointerCapture?.(event.pointerId);
        } catch (_err) {
          // 무시
        }
      });

      dragHandle.addEventListener("pointermove", (event) => {
        if (!note.isDragging || (activePointerId !== null && event.pointerId !== activePointerId)) {
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        const clamped = clampNotePosition(note, event.clientX - dragOffsetX, event.clientY - dragOffsetY);
        applyNotePosition(note, clamped.x, clamped.y);
        scheduleCloneRefresh();
      });

      dragHandle.addEventListener("pointerup", stopDrag);
      dragHandle.addEventListener("pointercancel", stopDrag);

      // 이벤트 전파 격리
      noteEl.addEventListener("pointerdown", (event) => {
        bringNoteToFront(note);
        event.stopPropagation();
      });
      noteEl.addEventListener("mousedown", (event) => event.stopPropagation());
      noteEl.addEventListener("click", (event) => event.stopPropagation());

      noteEl.addEventListener("keydown", (event) => {
        if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
          event.preventDefault();
          event.stopPropagation();
          suppressBackgroundClicks();
          textarea.blur();
          return;
        }
        if (isEscapeKey(event)) {
          // Esc는 window 캡처 리스너의 3단계 우선순위 정책으로 처리
          return;
        }
        event.stopPropagation();
      });

      textarea.addEventListener("focus", () => {
        bringNoteToFront(note);
        resetScrollOffsets(noteEl, ctx.host);
      });

      textarea.addEventListener("input", () => {
        syncNoteReplicatedValue(note);
        const clamped = clampNotePosition(note, note.x, note.y);
        applyNotePosition(note, clamped.x, clamped.y);
        resetScrollOffsets(noteEl, ctx.host);
        scheduleCloneRefresh();
      });

      textarea.addEventListener("blur", () => {
        resetScrollOffsets(noteEl, ctx.host);
        suppressBackgroundClicks();
        if (!note.isDragging && !note.isResizing && textarea.value.trim() === "") {
          removeNote(note.id);
          return;
        }
        scheduleCloneRefresh();
      });

      notes.push(note);
      layer.appendChild(noteEl);

      // 실제 렌더링된 크기를 기준으로 화면 경계 내 재클램핑
      const initialClamped = clampNotePosition(note, note.x, note.y);
      applyNotePosition(note, initialClamped.x, initialClamped.y);

      // 즉시 포커스 (preventScroll로 숨겨진 스크롤 오프셋 방지)
      try {
        textarea.focus({ preventScroll: true });
      } catch (_err) {
        textarea.focus();
      }
      resetScrollOffsets(noteEl, ctx.host);
      scheduleCloneRefresh();
      return note;
    }

    /* ======================================================================
       전체 정리 & 라이프사이클
       ====================================================================== */
    function cleanupAllTools() {
      closeMagnifier();
      clearAllNotes();
      activePageKey = null;
    }

    function notifyStateChange() {
      const ctx = getActiveContext();
      const nextKey = getCurrentPageKey();
      if (!ctx || (activePageKey !== null && nextKey !== activePageKey)) {
        cleanupAllTools();
        activePageKey = ctx ? nextKey : null;
        return;
      }
      activePageKey = nextKey;
      updateStageScale();
      if (magnifierActive) {
        if (magnifierHost !== ctx.host) {
          cleanupAllTools();
          return;
        }
        scheduleCloneRefresh();
      }
    }

    /* ======================================================================
       전역 이벤트 리스너
       ====================================================================== */
    function handlePointerTrack(event) {
      if (typeof event.clientX !== "number" || typeof event.clientY !== "number") return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.hasMoved = true;
      if (magnifierActive && !isPinned) {
        updateMagnifierGeometry();
      }
    }

    function handleWheelCapture(event) {
      if (!magnifierActive) return;
      if (!(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      const delta = event.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
      zoom = clamp(ZOOM_MIN, Math.round((zoom + delta) * 10) / 10, ZOOM_MAX);
      updateMagnifierGeometry();
    }

    function handleBackgroundClickGuard(event) {
      if (Date.now() >= suppressBackgroundClickUntil) return;
      if (isInsideToolUi(event.target)) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
    }

    function handleKeydownCapture(event) {
      const ctx = getActiveContext();

      // Esc 3단계 우선순위: 1) 텍스트 창 모두 닫기 -> 2) 돋보기 해제 -> 3) 전체화면 종료
      if (isEscapeKey(event)) {
        if (notes.length > 0) {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
          clearAllNotes();
          resetScrollOffsets(null, ctx?.host || null);
          return;
        }
        if (magnifierActive) {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
          closeMagnifier();
          return;
        }
        if (document.fullscreenElement) {
          const isElementDetailOpen = Boolean(
            elements?.elementDetailOverlay &&
            !elements.elementDetailOverlay.classList.contains("hidden")
          );
          const isTopicModalOpen = Boolean(
            elements?.passageShareTopicModal &&
            !elements.passageShareTopicModal.classList.contains("hidden")
          );
          if (!isElementDetailOpen && !isTopicModalOpen) {
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
            document.exitFullscreen?.().catch?.(() => {});
          }
        }
        return;
      }

      // 편집 중에는 일반 단축키(F, Z, T) 비활성화
      if (isEditableTarget(event.target) || isEditableTarget(document.activeElement)) {
        return;
      }

      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) {
        return;
      }

      if (!ctx) return;

      // F (KeyF / ㄹ): 전체화면 토글
      if (isKeyF(event)) {
        if (document.fullscreenElement) {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
          document.exitFullscreen?.().catch?.(() => {});
          return;
        }
        if (state.mode === "present" && typeof togglePresentFullscreen === "function") {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
          togglePresentFullscreen();
          return;
        }
        if (state.mode === "passage-share" && typeof togglePassageShareFullscreen === "function") {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
          togglePassageShareFullscreen();
          return;
        }
        return;
      }

      // Z (KeyZ / ㅋ): 돋보기 토글
      if (isKeyZ(event)) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        toggleMagnifier();
        return;
      }

      // T (KeyT / ㅅ): 마우스 위치 라이브 텍스트 입력창 생성
      if (isKeyT(event)) {
        // 기존 7단계 창 모드에서 우리말 주제 배너/모달이 활성화된 경우 기존 단축키(T) 동작 유지
        const isTopicBannerVisible = Boolean(
          elements?.passageShareTopicBanner &&
          !elements.passageShareTopicBanner.classList.contains("hidden")
        );
        const isTopicModalVisible = Boolean(
          elements?.passageShareTopicModal &&
          !elements.passageShareTopicModal.classList.contains("hidden")
        );
        if (state.mode === "passage-share" && !ctx.isFullscreen && (isTopicBannerVisible || isTopicModalVisible)) {
          return;
        }

        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        const coords = getPointerCoords();
        createLiveNoteAt(coords.x, coords.y);
      }
    }

    function handleFullscreenChange() {
      cleanupAllTools();
      updateStageScale();
      if (document.fullscreenElement) {
        lockEscapeKey();
      } else {
        unlockEscapeKey();
      }
      resetScrollOffsets(null, document.fullscreenElement || getActiveContext()?.host || null);
    }

    function handleResize() {
      updateStageScale();
      notes.forEach((note) => {
        if (note.customWidth !== null) {
          const maxW = Math.max(NOTE_RESIZE_MIN_W, window.innerWidth - 16);
          if (note.customWidth > maxW) {
            note.customWidth = maxW;
            note.wrap.style.width = `${maxW}px`;
          }
        }
        const clamped = clampNotePosition(note, note.x, note.y);
        applyNotePosition(note, clamped.x, clamped.y);
      });
      if (magnifierActive) {
        scheduleCloneRefresh();
        updateMagnifierGeometry();
      }
    }

    function handleScroll() {
      if (magnifierActive) {
        scheduleCloneRefresh();
      }
    }

    function handlePageUnload() {
      cleanupAllTools();
      unlockEscapeKey();
    }

    window.addEventListener("pointermove", handlePointerTrack, { passive: true });
    window.addEventListener("mousemove", handlePointerTrack, { passive: true });
    window.addEventListener("pointerdown", handlePointerTrack, { passive: true });
    window.addEventListener("wheel", handleWheelCapture, { passive: false, capture: true });
    window.addEventListener("click", handleBackgroundClickGuard, true);
    window.addEventListener("keydown", handleKeydownCapture, true);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", handleScroll, true);
    window.addEventListener("beforeunload", handlePageUnload);
    window.addEventListener("pagehide", handlePageUnload);

    return {
      notifyStateChange,
      cleanupAll: cleanupAllTools,
      toggleMagnifier,
      closeMagnifier,
      createLiveNoteAt,
      clearAllNotes
    };
  }

  window.PresentToolsFeature = { init };
})();
