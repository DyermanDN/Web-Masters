/**
 * exam-engine.js — Motor del Examen OISO Becas
 * Maneja: cámara, timer, anti-trampas, fullscreen, preguntas
 */

const ExamEngine = (() => {

  /* ── Config ────────────────────────────────────────────────── */
  const TOTAL_TIME   = 20 * 60;  // 20 minutos en segundos
  const Q_TIME       = 60;       // 1 minuto por pregunta
  const MAX_VIOLATIONS = 3;      // Máximo de infracciones antes de descalificar

  /* ── Estado ────────────────────────────────────────────────── */
  let state = {
    questions:      [],
    currentIndex:   0,
    answers:        {},       // { questionIndex: selectedOption }
    totalRemaining: TOTAL_TIME,
    qRemaining:     Q_TIME,
    violations:     0,
    cameraStream:   null,
    running:        false,
    mainTimer:      null,
    qTimer:         null,
    answered:       false
  };

  /* ── DOM refs ──────────────────────────────────────────────── */
  const $ = id => document.getElementById(id);

  /* ══════════════════════════════════════════════════════════════
     CÁMARA
  ══════════════════════════════════════════════════════════════ */

  async function requestCamera(videoEl) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } },
        audio: false
      });
      videoEl.srcObject = stream;
      state.cameraStream = stream;
      return true;
    } catch (err) {
      console.warn('Cámara denegada:', err);
      return false;
    }
  }

  function startPipCamera() {
    const pipVideo = $('pip-video');
    if (pipVideo && state.cameraStream) {
      pipVideo.srcObject = state.cameraStream;
    }
  }

  function stopCamera() {
    if (state.cameraStream) {
      state.cameraStream.getTracks().forEach(t => t.stop());
      state.cameraStream = null;
    }
  }

  /* ══════════════════════════════════════════════════════════════
     FULLSCREEN
  ══════════════════════════════════════════════════════════════ */

  function requestFullscreen() {
    const el = document.documentElement;
    if (el.requestFullscreen)              el.requestFullscreen();
    else if (el.webkitRequestFullscreen)   el.webkitRequestFullscreen();
    else if (el.mozRequestFullScreen)      el.mozRequestFullScreen();
  }

  function exitFullscreen() {
    if (document.exitFullscreen)              document.exitFullscreen();
    else if (document.webkitExitFullscreen)   document.webkitExitFullscreen();
  }

  function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }

  /* ══════════════════════════════════════════════════════════════
     ANTI-TRAMPAS
  ══════════════════════════════════════════════════════════════ */

  function setupAntiCheat() {
    // Cambio de pestaña / visibilidad
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && state.running) {
        triggerViolation('Cambiaste de pestaña');
      }
    });

    // Pérdida de foco de ventana
    window.addEventListener('blur', () => {
      if (state.running) {
        triggerViolation('Cambiaste de ventana');
      }
    });

    // Salida de fullscreen
    document.addEventListener('fullscreenchange', () => {
      if (!isFullscreen() && state.running) {
        triggerViolation('Saliste del modo pantalla completa');
        requestFullscreen(); // intentar re-entrar
      }
    });

    // Click derecho
    document.addEventListener('contextmenu', e => {
      if (state.running) e.preventDefault();
    });

    // Teclas bloqueadas
    document.addEventListener('keydown', e => {
      if (!state.running) return;
      const blocked = ['F12', 'F11', 'F5'];
      const ctrlBlocked = ['c', 'v', 'u', 's', 'a', 'p', 'j', 'i'];
      if (blocked.includes(e.key)) { e.preventDefault(); return; }
      if (e.ctrlKey && ctrlBlocked.includes(e.key.toLowerCase())) { e.preventDefault(); return; }
      if (e.altKey && e.key === 'Tab') { e.preventDefault(); return; }
      if (e.metaKey) { e.preventDefault(); return; }
    });

    // Intentar prevenir copiar/pegar
    document.addEventListener('copy',  e => { if (state.running) e.preventDefault(); });
    document.addEventListener('paste', e => { if (state.running) e.preventDefault(); });
  }

  function triggerViolation(reason) {
    state.violations++;
    Storage.saveViolations(state.violations);

    const overlay   = $('violation-overlay');
    const msgEl     = $('violation-msg');
    const countEl   = $('violation-count');

    if (msgEl)   msgEl.textContent = reason;
    if (countEl) countEl.textContent = `Infracción ${state.violations} de ${MAX_VIOLATIONS}`;
    if (overlay) overlay.classList.add('show');

    // Pausar timers mientras está la advertencia
    pauseTimers();

    // Si supera el máximo → descalificar
    if (state.violations >= MAX_VIOLATIONS) {
      if ($('resume-btn')) $('resume-btn').disabled = true;
      if ($('disqualified-msg')) $('disqualified-msg').style.display = 'block';
    }
  }

  function resumeAfterViolation() {
    if (state.violations >= MAX_VIOLATIONS) {
      // Descalificado — forzar finalización con nota 0
      finalizeExam(true);
      return;
    }
    const overlay = $('violation-overlay');
    if (overlay) overlay.classList.remove('show');
    requestFullscreen();
    resumeTimers();
  }

  /* ══════════════════════════════════════════════════════════════
     TIMERS
  ══════════════════════════════════════════════════════════════ */

  function startTimers() {
    state.running = true;
    Storage.saveStartTime(Date.now());

    // Timer principal (20 min total)
    state.mainTimer = setInterval(() => {
      state.totalRemaining--;
      updateMainTimerUI();
      if (state.totalRemaining <= 0) {
        finalizeExam(false);
      }
    }, 1000);

    // Timer por pregunta (1 min)
    startQTimer();
  }

  function startQTimer() {
    clearInterval(state.qTimer);
    state.qRemaining = Q_TIME;
    state.answered   = false;
    updateQTimerUI();

    state.qTimer = setInterval(() => {
      state.qRemaining--;
      updateQTimerUI();
      if (state.qRemaining <= 0) {
        // Tiempo agotado para esta pregunta → siguiente
        clearInterval(state.qTimer);
        advanceQuestion();
      }
    }, 1000);
  }

  function pauseTimers() {
    clearInterval(state.mainTimer);
    clearInterval(state.qTimer);
    state.running = false;
  }

  function resumeTimers() {
    state.running = true;

    state.mainTimer = setInterval(() => {
      state.totalRemaining--;
      updateMainTimerUI();
      if (state.totalRemaining <= 0) finalizeExam(false);
    }, 1000);

    // Reanudar timer de pregunta con el tiempo restante
    state.qTimer = setInterval(() => {
      state.qRemaining--;
      updateQTimerUI();
      if (state.qRemaining <= 0) {
        clearInterval(state.qTimer);
        advanceQuestion();
      }
    }, 1000);
  }

  function updateMainTimerUI() {
    const m   = Math.floor(state.totalRemaining / 60);
    const s   = state.totalRemaining % 60;
    const str = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    const el  = $('main-timer');
    if (el) {
      el.textContent = str;
      el.classList.toggle('urgent', state.totalRemaining <= 120);
    }
  }

  function updateQTimerUI() {
    const el  = $('q-timer-num');
    const fg  = $('q-timer-fg');
    const rem = state.qRemaining;

    if (el) el.textContent = rem;
    if (fg) {
      const circumference = 188.5; // 2π × r(30)
      const offset = circumference * (1 - rem / Q_TIME);
      fg.style.strokeDashoffset = offset;
      fg.classList.toggle('urgent', rem <= 10);
    }
  }

  /* ══════════════════════════════════════════════════════════════
     PREGUNTAS
  ══════════════════════════════════════════════════════════════ */

  function renderQuestion(index) {
    const q   = state.questions[index];
    const el  = $('question-area');
    if (!el || !q) return;

    const letters = ['A', 'B', 'C', 'D'];
    const section = SECTIONS.find(s => s.id === q.section) || SECTIONS[0];

    // Update header info
    const counterEl = $('q-counter');
    if (counterEl) {
      counterEl.innerHTML = `Pregunta <span>${index + 1}</span> de <span>${state.questions.length}</span>`;
    }

    const sectionBadgeEl = $('section-badge-text');
    if (sectionBadgeEl) {
      sectionBadgeEl.textContent = `${section.icon} ${section.name}`;
    }

    const progressBar = $('progress-bar');
    if (progressBar) {
      progressBar.style.width = `${((index) / state.questions.length) * 100}%`;
    }

    // Render question card
    el.innerHTML = `
      <div class="q-timer-wrap">
        <div class="q-timer-ring">
          <svg class="q-timer-svg" viewBox="0 0 80 80">
            <circle class="q-timer-bg" cx="40" cy="40" r="30"/>
            <circle id="q-timer-fg" class="q-timer-fg" cx="40" cy="40" r="30"/>
          </svg>
          <div class="q-timer-num" id="q-timer-num">60</div>
        </div>
      </div>

      <div class="question-card">
        <div class="question-num">Pregunta ${index + 1} · ${section.name}</div>
        <div class="question-text">${q.question}</div>

        <div class="options-grid" id="options-grid">
          ${q.options.map((opt, i) => `
            <button
              class="option-btn"
              id="opt-${i}"
              onclick="ExamEngine.selectOption(${i})"
              data-index="${i}"
            >
              <span class="option-letter">${letters[i]}</span>
              <span>${opt}</span>
            </button>
          `).join('')}
        </div>

        <div class="exam-nav">
          <button class="btn btn-primary" id="next-btn" onclick="ExamEngine.advanceQuestion()" style="display:none">
            ${index + 1 < state.questions.length ? 'Siguiente pregunta →' : 'Finalizar examen'}
          </button>
        </div>
      </div>
    `;

    // Restore previous answer if any
    if (state.answers[index] !== undefined) {
      markOption(state.answers[index], false);
      const nextBtn = $('next-btn');
      if (nextBtn) nextBtn.style.display = 'inline-flex';
    }

    // Start q timer
    startQTimer();
  }

  function selectOption(optionIndex) {
    if (state.answered) return;
    state.answered = true;
    state.answers[state.currentIndex] = optionIndex;
    Storage.saveAnswers(state.answers);
    markOption(optionIndex, true);

    const nextBtn = $('next-btn');
    if (nextBtn) nextBtn.style.display = 'inline-flex';

    // Auto-advance after 1.2s
    setTimeout(() => {
      if (state.answered) advanceQuestion();
    }, 1200);
  }

  function markOption(selectedIndex, showFeedback) {
    const q       = state.questions[state.currentIndex];
    const buttons = document.querySelectorAll('.option-btn');

    buttons.forEach(btn => btn.disabled = true);

    if (!showFeedback) {
      // Solo marcar como seleccionado
      const selBtn = $(`opt-${selectedIndex}`);
      if (selBtn) selBtn.classList.add('selected');
      return;
    }

    // Mostrar correcto/incorrecto
    buttons.forEach((btn, i) => {
      if (i === q.correct) {
        btn.classList.add('correct');
      } else if (i === selectedIndex && selectedIndex !== q.correct) {
        btn.classList.add('wrong');
      }
    });
  }

  function advanceQuestion() {
    clearInterval(state.qTimer);

    if (state.currentIndex + 1 < state.questions.length) {
      state.currentIndex++;
      renderQuestion(state.currentIndex);
    } else {
      finalizeExam(false);
    }
  }

  /* ══════════════════════════════════════════════════════════════
     FINALIZACIÓN
  ══════════════════════════════════════════════════════════════ */

  function finalizeExam(disqualified) {
    pauseTimers();
    state.running = false;
    stopCamera();
    exitFullscreen();

    const result = processAndSaveResult(state.answers, state.questions);
    if (disqualified) {
      result.score = 0;
      result.percentage = 0;
      result.tier = 'none';
    }

    Storage.clearAnswers();

    // Redirect to results
    setTimeout(() => {
      window.location.href = 'result.html';
    }, 400);
  }

  /* ══════════════════════════════════════════════════════════════
     INIT
  ══════════════════════════════════════════════════════════════ */

  async function init() {
    // Verificar que hay un lead registrado
    const lead = Storage.getLead();
    if (!lead || !lead.serverValidated || !lead.accessToken) {
      Storage.clearLead();
      window.location.href = 'index.html';
      return;
    }

    // Cargar preguntas
    state.questions = getExamQuestions();

    // Mostrar pantalla de permisos de cámara
    showScreen('screen-camera');
  }

  function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const el = document.getElementById(screenId);
    if (el) el.classList.add('active');
  }

  async function handleCameraPermission() {
    const previewEl = $('cam-preview-screen');
    const btnEl     = $('camera-ok-btn');
    const errorEl   = $('cam-error');

    const granted = await requestCamera(previewEl);

    if (granted) {
      if (btnEl)   btnEl.disabled = false;
      if (errorEl) errorEl.style.display = 'none';
    } else {
      if (errorEl) errorEl.style.display = 'block';
      if (btnEl)   btnEl.disabled = true;
    }
  }

  function startExam() {
    showScreen('screen-exam');
    requestFullscreen();
    setupAntiCheat();
    startPipCamera();
    renderQuestion(0);
    startTimers();
    updateMainTimerUI();
  }

  /* ── API pública ───────────────────────────────────────────── */
  return {
    init,
    handleCameraPermission,
    startExam,
    selectOption,
    advanceQuestion,
    resumeAfterViolation,
    showScreen
  };

})();
