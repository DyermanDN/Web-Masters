(function () {
  window.animateScoreRing = function (score, color) {
    const result = Storage.getLastResult() || {};
    const total = Number(result.total) || 30;
    const fg = document.getElementById('score-ring-fg');
    if (!fg) return;
    const circumference = 502.65;
    fg.style.stroke = color;
    setTimeout(() => { fg.style.strokeDashoffset = circumference * (1 - score / total); }, 300);
  };

  window.showLotteryOverlay = function () {};

  window.shareResult = function () {
    const result = Storage.getLastResult();
    if (!result) return;
    const text = `Obtuve ${result.score}/${result.total} puntos en la evaluaci\u00f3n de becas OISOGlobal. Mi resultado: ${result.label}.`;
    if (navigator.share) {
      navigator.share({ title:'Mi resultado OISOGlobal', text }).catch(() => {});
      return;
    }
    navigator.clipboard.writeText(text).then(() => {
      const button = document.getElementById('share-btn');
      if (!button) return;
      button.textContent = '\u2713 Resultado copiado';
      setTimeout(() => { button.textContent = 'Compartir resultado'; }, 2000);
    });
  };

  window.addEventListener('DOMContentLoaded', () => {
    const result = Storage.getLastResult();
    if (!result) return;

    const denominator = document.querySelector('.score-denom');
    if (denominator) denominator.textContent = `de ${result.total || 30}`;

    const reminder = document.getElementById('lottery-reminder');
    if (reminder) reminder.hidden = true;

    const overlay = document.getElementById('lottery-overlay');
    if (!overlay) return;
    overlay.innerHTML = `
      <div class="lottery-card">
        <span class="lottery-emoji">\u2605</span>
        <div class="lottery-title">PUNTAJE PERFECTO</div>
        <h2 style="font-size:1.4rem;font-weight:800;color:#1A202C;margin-bottom:14px">Puedes postular a la beca completa</h2>
        <p class="text-muted mb-24" style="font-size:1rem">Tu resultado autom\u00e1tico es una beca del <strong>80 %</strong>, el beneficio m\u00e1ximo asignado por esta evaluaci\u00f3n.</p>
        <div style="background:#F5F1E8;border:1px solid #D9C59E;border-radius:16px;padding:20px;margin-bottom:28px;text-align:left">
          <p style="color:#5A4A2E;font-size:.92rem;margin:0">Para solicitar una beca completa deber\u00e1s pasar por una entrevista con un asesor, validar tus requisitos y, si corresponde, completar evaluaciones adicionales. Este resultado no garantiza su otorgamiento.</p>
        </div>
        <button class="btn btn-gold btn-lg" onclick="closeLottery()">Entendido, ver mi resultado</button>
      </div>`;

    if (result.fullScholarshipCandidate || Number(result.score) === Number(result.total)) {
      setTimeout(() => {
        overlay.classList.add('show');
        if (typeof launchConfetti === 'function') launchConfetti(140);
      }, 1500);
    }
  });
})();
