/** Calculo oficial del examen OISO: 30 preguntas y beca automatica maxima de 80 %. */
const SCHOLARSHIP_RANGES = [
  { min:27, max:30, percentage:80, label:'Beca del 80%', color:'#B58A47', tier:'gold' },
  { min:23, max:26, percentage:60, label:'Beca del 60%', color:'#667C87', tier:'silver' },
  { min:18, max:22, percentage:40, label:'Beca del 40%', color:'#A06A3B', tier:'bronze' },
  { min:13, max:17, percentage:20, label:'Beca del 20%', color:'#3D8067', tier:'green' },
  { min:0, max:12, percentage:0, label:'No aplica para beca en esta convocatoria', color:'#A65353', tier:'none' }
];

function calculateScore(answers, questions) {
  let correct = 0;
  const bySection = {};
  SECTIONS.forEach(section => {
    bySection[section.id] = { correct:0, total:0, name:section.name, icon:section.icon, color:section.color };
  });
  questions.forEach((question, index) => {
    const isCorrect = answers[index] !== undefined && answers[index] !== null && answers[index] === question.correct;
    const section = bySection[question.section];
    if (!section) return;
    section.total += 1;
    if (isCorrect) {
      section.correct += 1;
      correct += 1;
    }
  });
  return { score:correct, total:questions.length, correct, bySection };
}

function getScholarshipTier(score) {
  return SCHOLARSHIP_RANGES.find(range => score >= range.min && score <= range.max) || SCHOLARSHIP_RANGES.at(-1);
}

function getMotivationalMessage(tier) {
  const messages = {
    gold:'Muy alto desempe\u00f1o. Demostraste una excelente capacidad para identificar relaciones, interpretar informaci\u00f3n y resolver problemas.',
    silver:'Alto desempe\u00f1o. Presentas buenas habilidades de razonamiento y una adecuada capacidad para analizar y tomar decisiones.',
    bronze:'Desempe\u00f1o medio. Tienes capacidades adecuadas de razonamiento general y oportunidades puntuales de mejora.',
    green:'Desempe\u00f1o medio-bajo. Revisa el detalle por dimensi\u00f3n para reconocer tus fortalezas y \u00e1reas de mejora.',
    none:'En esta convocatoria no alcanzaste el puntaje m\u00ednimo. Revisa tus resultados por dimensi\u00f3n antes de sacar conclusiones.'
  };
  return messages[tier] || '';
}

function processAndSaveResult(answers, questions) {
  const lead = Storage.getLead();
  const { score, total, correct, bySection } = calculateScore(answers, questions);
  const tier = getScholarshipTier(score);
  const resultData = {
    lead, score, total, correct, bySection,
    tier:tier.tier,
    percentage:tier.percentage,
    label:tier.label,
    fullScholarshipCandidate:score === total,
    violations:Storage.getViolations(),
    completedAt:new Date().toISOString()
  };
  const userNumber = Storage.saveResult(resultData);
  return { ...resultData, userNumber };
}
