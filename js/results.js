/**
 * Results — OISO Becas
 * Cálculo de puntaje, rangos de beca y lógica de sorteo
 */

const SCHOLARSHIP_RANGES = [
  { min: 19, max: 20, percentage: 100, label: 'Beca Completa',        color: '#FFD700', tier: 'gold'   },
  { min: 17, max: 18, percentage: 80,  label: 'Beca del 80%',         color: '#C0C0C0', tier: 'silver' },
  { min: 15, max: 16, percentage: 60,  label: 'Beca del 60%',         color: '#CD7F32', tier: 'bronze' },
  { min: 13, max: 14, percentage: 40,  label: 'Beca del 40%',         color: '#06D6A0', tier: 'green'  },
  { min: 12, max: 12, percentage: 20,  label: 'Beca del 20%',         color: '#48CAE4', tier: 'blue'   },
  { min: 0,  max: 11, percentage: 0,   label: 'No aplica para becas', color: '#EF476F', tier: 'none'   }
];

/**
 * Calcula el puntaje total del examen
 * @param {Object} answers - { questionId: selectedOptionIndex }
 * @param {Array}  questions - Array de preguntas
 * @returns {{ score, total, bySection, percentage }}
 */
function calculateScore(answers, questions) {
  let correct = 0;
  const bySection = {};

  // Inicializar secciones
  SECTIONS.forEach(s => {
    bySection[s.id] = { correct: 0, total: 0, name: s.name, icon: s.icon, color: s.color };
  });

  questions.forEach((q, idx) => {
    const userAnswer = answers[idx];
    const isCorrect  = userAnswer !== undefined && userAnswer !== null && userAnswer === q.correct;
    const section    = bySection[q.section];

    if (section) {
      section.total++;
      if (isCorrect) {
        section.correct++;
        correct++;
      }
    }
  });

  const total = questions.length; // 20
  // Puntaje sobre 20 (1 punto por pregunta)
  const score = correct;

  return { score, total, correct, bySection };
}

/**
 * Determina el rango de beca según la puntuación
 * @param {number} score - Puntuación de 0 a 20
 * @returns {Object} rango de beca
 */
function getScholarshipTier(score) {
  return SCHOLARSHIP_RANGES.find(r => score >= r.min && score <= r.max) || SCHOLARSHIP_RANGES[SCHOLARSHIP_RANGES.length - 1];
}

/**
 * Genera el mensaje motivacional según el resultado
 */
function getMotivationalMessage(tier) {
  const messages = {
    gold:   '¡Felicitaciones! Tu desempeño es excepcional. Has demostrado estar listo/a para un posgrado de excelencia.',
    silver: '¡Excelente resultado! Tu preparación académica es muy sólida. Estás muy cerca de la beca completa.',
    bronze: '¡Buen trabajo! Has demostrado un nivel académico competente para los programas de posgrado.',
    green:  '¡Lo lograste! Tu esfuerzo es reconocido con una beca parcial para continuar tu formación.',
    blue:   'Aprobaste el mínimo requerido. Te invitamos a seguir preparándote para obtener una beca mayor.',
    none:   'En esta oportunidad no alcanzaste el puntaje mínimo. ¡No te desanimes, puedes volver a intentarlo!'
  };
  return messages[tier] || '';
}

/**
 * Procesa y guarda el resultado final del examen
 */
function processAndSaveResult(answers, questions) {
  const lead        = Storage.getLead();
  const { score, total, correct, bySection } = calculateScore(answers, questions);
  const tier        = getScholarshipTier(score);
  const violations  = Storage.getViolations();

  const resultData = {
    lead,
    score,
    total,
    correct,
    bySection,
    tier: tier.tier,
    percentage: tier.percentage,
    label: tier.label,
    violations,
    completedAt: new Date().toISOString()
  };

  const userNumber = Storage.saveResult(resultData);
  const isLottery  = Storage.isLotteryWinner(userNumber);

  return { ...resultData, userNumber, isLottery };
}
