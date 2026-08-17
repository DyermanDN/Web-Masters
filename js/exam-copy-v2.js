(function () {
  function updateExamCopy() {
    const replacements = [
      ['20 preguntas de razonamiento, cultura general y aptitud acad\u00e9mica.', '30 preguntas en cinco dimensiones de razonamiento: l\u00f3gico, num\u00e9rico, verbal, anal\u00edtico y abstracto.'],
      ['evaluaci\u00f3n de 20 minutos', 'evaluaci\u00f3n de 30 minutos'],
      ['Evaluaci\u00f3n guiada de aproximadamente 20 minutos.', 'Evaluaci\u00f3n guiada de aproximadamente 30 minutos.'],
      ['Reserva 20 minutos', 'Reserva 30 minutos'],
      ['Necesitar\u00e1s 20 minutos', 'Necesitar\u00e1s 30 minutos'],
      ['Evaluaci\u00f3n sobre 20 puntos', 'Evaluaci\u00f3n sobre 30 puntos'],
      ['sobre 20', 'sobre 30'],
      ['20 min', '30 min']
    ];
    document.querySelectorAll('p,span,strong,a,div').forEach(element => {
      if (element.children.length) return;
      let value = element.textContent;
      replacements.forEach(([from, to]) => { value = value.replace(from, to); });
      if (value !== element.textContent) element.textContent = value;
    });
  }
  window.addEventListener('DOMContentLoaded', updateExamCopy);
  window.addEventListener('load', updateExamCopy);
  setTimeout(updateExamCopy, 900);
  setTimeout(updateExamCopy, 2500);
})();
