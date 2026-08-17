const STAGES = {
  exam_pending: { name: 'Evaluación pendiente', note: 'Completa tu examen', index: 0, progress: 0, anchor: '#evaluacion' },
  program_pending: { name: 'Maestría pendiente', note: 'Elige la maestría a la que deseas postular', index: 1, progress: 25, anchor: '#programa' },
  documents_pending: { name: 'Documentos pendientes', note: 'Completa tu expediente digital', index: 2, progress: 40, anchor: '#documentos' },
  documents_review: { name: 'Documentos en revisión', note: 'Estamos validando tu expediente', index: 2, progress: 55, anchor: '#documentos' },
  payment_pending: { name: 'Confirmación pendiente', note: 'Confirma tu plaza con tu asesor', index: 3, progress: 70, anchor: '#siguiente-etapa' },
  admission_review: { name: 'Admisión en revisión', note: 'Validación académica final', index: 4, progress: 85, anchor: '#siguiente-etapa' },
  admitted: { name: 'Admisión aprobada', note: 'Tu proceso fue completado', index: 5, progress: 100, anchor: '#inicio' },
  rejected: { name: 'Proceso finalizado', note: 'Consulta con tu asesor', index: 5, progress: 100, anchor: '#siguiente-etapa' }
};

const AREA_SCENES = {
  salud: 'scene-health-3d.webp',
  tecnologia: 'scene-technology-3d.webp',
  negocios: 'scene-business-3d.webp',
  marketing: 'scene-marketing-3d.webp',
  educacion: 'scene-education-3d.webp',
  arte: 'scene-art-3d.webp'
};

const AREA_LABELS = {
  salud: ['🩺', 'Salud'],
  tecnologia: ['💻', 'Tecnología'],
  negocios: ['📈', 'Negocios'],
  marketing: ['📣', 'Marketing'],
  educacion: ['📚', 'Educación'],
  arte: ['🎨', 'Arte y diseño']
};

const DOC_STATUS = { pending: 'En revisión', approved: 'Aprobado', rejected: 'Observado' };
let portalLead = null;
let portalSession = null;
let currentStage = STAGES.exam_pending;
let activeDocumentType = null;
let programCatalog = [];
let assessmentState = { step: 0, answers: {} };
let recommendedPrograms = [];

const ASSESSMENT_QUESTIONS = [
  {
    key: 'degree',
    eyebrow: 'Tu formación',
    title: '¿Cuál es tu nivel académico actual?',
    helper: 'Esto nos ayuda a mostrarte programas compatibles con sus requisitos de ingreso.',
    options: [
      { value: 'university', icon: '🎓', title: 'Título universitario', copy: 'Licenciatura, bachiller o equivalente' },
      { value: 'technical', icon: '📘', title: 'Título técnico', copy: 'Formación técnica o tecnológica' }
    ]
  },
  {
    key: 'area',
    eyebrow: 'Tu interés principal',
    title: '¿En qué área quieres desarrollarte?',
    helper: 'Elige la que más se acerque a tu siguiente objetivo profesional.',
    options: [
      { value: 'salud', icon: '🩺', title: 'Salud', copy: 'Atención clínica y gestión sanitaria' },
      { value: 'tecnologia', icon: '💻', title: 'Tecnología', copy: 'Datos, ciberseguridad e innovación' },
      { value: 'negocios', icon: '📈', title: 'Negocios', copy: 'Dirección, estrategia y gestión' },
      { value: 'marketing', icon: '📣', title: 'Marketing', copy: 'Marca, comunicación y crecimiento' },
      { value: 'educacion', icon: '📚', title: 'Educación', copy: 'Pedagogía y liderazgo educativo' },
      { value: 'arte', icon: '🎨', title: 'Arte y diseño', copy: 'Creación y práctica artística' }
    ]
  },
  {
    key: 'goal',
    eyebrow: 'Tu objetivo',
    title: '¿Qué quieres lograr con la maestría?',
    helper: 'No hay una respuesta correcta; buscamos entender tu prioridad.',
    options: [
      { value: 'lead', icon: '🧭', title: 'Liderar equipos', copy: 'Asumir cargos de mayor responsabilidad' },
      { value: 'specialize', icon: '🎯', title: 'Especializarme', copy: 'Profundizar en un campo concreto' },
      { value: 'change', icon: '↗️', title: 'Cambiar de rumbo', copy: 'Moverme hacia una nueva área profesional' },
      { value: 'entrepreneur', icon: '🚀', title: 'Emprender', copy: 'Crear o hacer crecer un proyecto propio' }
    ]
  },
  {
    key: 'experience',
    eyebrow: 'Tu experiencia',
    title: '¿Cuánta experiencia profesional tienes?',
    helper: 'La experiencia ayuda a equilibrar programas estratégicos y especializados.',
    options: [
      { value: 'starting', icon: '🌱', title: 'Estoy empezando', copy: 'Menos de 2 años' },
      { value: 'mid', icon: '⚡', title: 'Entre 2 y 4 años', copy: 'Ya tengo experiencia en el campo' },
      { value: 'senior', icon: '🏆', title: '5 años o más', copy: 'Busco dar un salto de liderazgo' }
    ]
  },
  {
    key: 'country',
    eyebrow: 'Tu preferencia',
    title: '¿Qué destino académico prefieres?',
    helper: 'Todos los programas son online; el destino corresponde a la institución que emite el título.',
    options: [
      { value: 'ES', icon: '🇪🇸', title: 'España', copy: 'Programas de instituciones españolas' },
      { value: 'US', icon: '🇺🇸', title: 'Estados Unidos', copy: 'Programas universitarios estadounidenses' },
      { value: 'any', icon: '🌎', title: 'Sin preferencia', copy: 'Quiero ver la mejor compatibilidad' }
    ]
  }
];

function setText(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = value;
}

function initials(first, last) {
  return `${first?.[0] || ''}${last?.[0] || ''}`.toUpperCase() || 'OI';
}

function formatDate(value) {
  return value
    ? new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value))
    : '';
}

function sceneFor(areaId) {
  return `assets/${AREA_SCENES[areaId] || AREA_SCENES.educacion}`;
}

function showToast(message, type = 'success') {
  const toast = document.getElementById('portal-toast');
  toast.textContent = message;
  toast.dataset.type = type;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { toast.hidden = true; }, 4200);
}

function showUploadMessage(message, type = 'info') {
  const element = document.getElementById('upload-message');
  if (!element) return;
  element.textContent = message;
  element.dataset.type = type;
}

function renderTimeline(current) {
  document.querySelectorAll('.timeline-step').forEach((step, index) => {
    step.classList.toggle('complete', index < current);
    step.classList.toggle('current', index === Math.min(current, 4));
    step.querySelector('.step-dot').textContent = index < current ? '✓' : String(index + 1);
  });
}

function latestDocuments(documents) {
  const sorted = [...(documents || [])].sort((a, b) => new Date(b.uploaded_at) - new Date(a.uploaded_at));
  const byType = new Map();
  sorted.forEach(documentRow => {
    if (!byType.has(documentRow.document_type)) byType.set(documentRow.document_type, documentRow);
  });
  return byType;
}

function renderDocuments(documents, stageIndex) {
  const byType = latestDocuments(documents);
  let requiredPresented = 0;
  document.querySelectorAll('.doc-row').forEach(row => {
    const documentRow = byType.get(row.dataset.doc);
    const locked = Number(row.dataset.minStage || 0) > stageIndex;
    const status = row.querySelector('.doc-status');
    const upload = row.querySelector('.doc-upload');
    const view = row.querySelector('.doc-view');
    let reviewNote = row.querySelector('.doc-review-note');
    if (!reviewNote) {
      reviewNote = document.createElement('p');
      reviewNote.className = 'doc-review-note';
      row.append(reviewNote);
    }
    reviewNote.hidden = true;

    row.classList.remove('uploaded', 'rejected');
    delete row.dataset.path;
    view.hidden = true;
    upload.hidden = false;
    upload.disabled = locked;
    upload.textContent = 'Subir';
    status.textContent = locked ? 'Bloqueado' : 'Pendiente';

    if (!documentRow) return;
    if (['identity', 'degree', 'cv'].includes(documentRow.document_type)) requiredPresented += 1;
    row.classList.add('uploaded');
    if (documentRow.status === 'rejected') row.classList.add('rejected');
    row.dataset.path = documentRow.storage_path;
    status.textContent = DOC_STATUS[documentRow.status] || 'Presentado';
    if (documentRow.status === 'rejected' && documentRow.reviewer_notes) {
      reviewNote.textContent = `Motivo: ${documentRow.reviewer_notes}`;
      reviewNote.hidden = false;
    }
    view.hidden = false;
    upload.textContent = 'Reemplazar';
    upload.disabled = locked || documentRow.status === 'approved';
    upload.hidden = documentRow.status === 'approved';
  });

  setText('docs-count', `${requiredPresented} de 3`);
  setText('docs-badge', `${requiredPresented} de 3 requeridos`);
  const helper = document.getElementById('documents-helper');
  if (helper) {
    helper.textContent = stageIndex < 2
      ? 'Se habilitarán después de elegir tu maestría.'
      : requiredPresented === 3
        ? 'Expediente completo. Tus archivos ya están en revisión.'
        : 'Sube los tres requisitos principales para enviar tu expediente a revisión.';
  }
  applyRejectedDocumentHelper(byType, helper);
}
function applyRejectedDocumentHelper(byType, helper) {
  const rejectedRequired = ['identity', 'degree', 'cv'].filter(type => byType.get(type)?.status === 'rejected');
  if (helper && rejectedRequired.length) {
    helper.textContent = `Tienes ${rejectedRequired.length} documento${rejectedRequired.length === 1 ? '' : 's'} por corregir. Revisa el motivo y vuelve a subirlo.`;
  }
}

function renderSections(attempt) {
  const container = document.getElementById('section-bars');
  container.hidden = true;
  container.replaceChildren();
  if (!attempt?.section_results || typeof attempt.section_results !== 'object') return;
  const entries = Object.values(attempt.section_results);
  if (!entries.length) return;
  container.hidden = false;
  entries.forEach(section => {
    const correct = Number(section.correct) || 0;
    const total = Number(section.total) || 0;
    const row = document.createElement('div');
    const label = document.createElement('span');
    const bar = document.createElement('div');
    const fill = document.createElement('i');
    const value = document.createElement('b');
    row.className = 'bar-row';
    label.textContent = section.name || 'Área evaluada';
    bar.className = 'bar';
    fill.style.width = `${total ? Math.round(correct / total * 100) : 0}%`;
    value.textContent = `${correct}/${total}`;
    bar.append(fill);
    row.append(label, bar, value);
    container.append(row);
  });
}

function configureNextAction(attempt, stage) {
  const nextAction = document.getElementById('next-action');
  const noticeAction = document.getElementById('notice-action');
  const evaluationAction = document.getElementById('evaluation-action');

  evaluationAction.hidden = Boolean(attempt);
  nextAction.dataset.action = 'navigate';
  noticeAction.dataset.action = 'navigate';

  if (!attempt) {
    setText('next-copy', 'Tu cuenta está lista. Completa la evaluación para conocer el porcentaje de beca que te corresponde.');
    nextAction.textContent = 'Comenzar evaluación →';
    nextAction.dataset.action = 'exam';
    setText('notice-title', 'Completa tu evaluación');
    setText('notice-copy', 'Reserva 20 minutos, activa tu cámara y evita interrupciones durante el examen.');
    noticeAction.textContent = 'Comenzar ahora →';
    noticeAction.dataset.action = 'exam';
    return;
  }

  if (stage === STAGES.program_pending) {
    setText('next-copy', 'Tu resultado ya está registrado. Elige la maestría a la que deseas aplicar con tu beca.');
    nextAction.textContent = 'Elegir mi maestría →';
    nextAction.dataset.action = 'program';
    setText('notice-title', 'Elige tu maestría');
    setText('notice-copy', 'Compara los programas disponibles y confirma el que mejor se ajuste a tus objetivos.');
    noticeAction.textContent = 'Ver catálogo →';
    noticeAction.dataset.action = 'program';
    return;
  }

  if (stage === STAGES.documents_pending) {
    setText('next-copy', 'Tu maestría está confirmada. Completa los tres documentos principales para enviar tu expediente.');
    nextAction.textContent = 'Subir documentos →';
    nextAction.href = '#documentos';
    setText('notice-title', 'Completa tu expediente');
    setText('notice-copy', 'Necesitamos tu identidad, grado académico y hoja de vida para iniciar la revisión.');
    noticeAction.textContent = 'Revisar documentos →';
    noticeAction.href = '#documentos';
    return;
  }

  if (stage === STAGES.documents_review) {
    setText('next-copy', 'Tu expediente fue enviado. El equipo de admisiones revisará los documentos y te contactará por correo.');
    nextAction.textContent = 'Ver expediente →';
    nextAction.href = '#documentos';
    setText('notice-title', 'Expediente en revisión');
    setText('notice-copy', 'No necesitas realizar otra acción por ahora. Te avisaremos cuando finalice la validación.');
    noticeAction.textContent = 'Ver documentos →';
    noticeAction.href = '#documentos';
    return;
  }

  setText('next-copy', `${stage.note}. Revisa el detalle de tu proceso y mantén tus datos actualizados.`);
  nextAction.textContent = 'Ver siguiente etapa →';
  nextAction.href = stage.anchor;
  setText('notice-title', stage.name);
  setText('notice-copy', stage.note);
  noticeAction.textContent = 'Ver detalle →';
  noticeAction.href = stage.anchor;
}

function renderPortal(lead, session) {
  portalLead = lead;
  portalSession = session;
  const attempt = lead.exam_attempts?.[0] || null;
  const application = lead.applications?.[0] || {};
  const stage = STAGES[application.stage] || STAGES.exam_pending;
  const storedProgress = Number(application.progress);
  const progress = Number.isFinite(storedProgress) ? storedProgress : stage.progress;
  const fullName = `${lead.first_name || ''} ${lead.last_name || ''}`.trim() || 'Postulante OISO';
  const hasProgramSelection = Boolean(lead.program_selected_at && lead.program_id);
  const scene = sceneFor(hasProgramSelection ? lead.area_id : 'educacion');

  setText('welcome', `Hola, ${lead.first_name || 'postulante'}. Esta es tu ruta.`);
  setText('hero-stage', stage.name);
  setText('stage', stage.name);
  setText('stage-note', stage.note);
  setText('progress-value', `${progress}%`);
  setText('route-badge', `${progress}% completado`);
  document.getElementById('progress-orb').style.setProperty('--value', progress);
  document.getElementById('hero-scene').src = scene;
  document.getElementById('program-image').src = scene;

  setText('program-kicker', hasProgramSelection ? 'Programa seleccionado' : 'Programa pendiente');
  setText('area-icon', hasProgramSelection ? (lead.area_icon || '🎓') : '🎓');
  setText('program-name', hasProgramSelection ? lead.area_label : 'Aún no has elegido una maestría');
  setText('program-destination', hasProgramSelection
    ? `${lead.destination_flag || ''} ${lead.destination_label || 'Formación internacional'} · Modalidad 100% online`.trim()
    : attempt ? 'Tu evaluación está lista. Elegir tu maestría es el siguiente paso.' : 'Podrás elegirla después de completar tu evaluación.');
  setText('destination-tag', lead.destination_label || 'Por elegir');
  document.getElementById('program-tags').hidden = !hasProgramSelection;

  const programAction = document.getElementById('program-select-action');
  programAction.hidden = !attempt || Boolean(attempt.disqualified);
  programAction.textContent = hasProgramSelection ? 'Cambiar maestría' : 'Elegir maestría →';
  const selectedProgram = programCatalog.find(program => program.id === lead.program_id);
  const officialLink = document.getElementById('program-official');
  officialLink.hidden = !selectedProgram?.official_url;
  if (selectedProgram?.official_url) officialLink.href = selectedProgram.official_url;

  setText('side-user-name', fullName);
  setText('side-user-email', session.user.email || lead.email);
  setText('user-initials', initials(lead.first_name, lead.last_name));
  setText('profile-name', fullName);
  setText('profile-email', lead.email);
  setText('profile-country', lead.country || 'Por completar');
  setText('profile-phone', lead.phone || 'Por completar');
  setText('updated-label', lead.updated_at ? `Actualizado ${formatDate(lead.updated_at)}` : 'Información protegida por tu sesión');

  currentStage = stage;
  renderTimeline(stage.index);
  renderDocuments(lead.documents || [], stage.index);
  renderSections(attempt);
  configureNextAction(attempt, stage);

  if (attempt) {
    setText('score', `${attempt.score}/${attempt.total}`);
    setText('score-large', attempt.score);
    setText('score-total', `sobre ${attempt.total}`);
    setText('scholarship', `${attempt.scholarship_percentage}%`);
    setText('scholarship-note', attempt.scholarship_label || 'Beneficio académico');
    setText('award-value', attempt.scholarship_percentage);
    setText('award-name', attempt.scholarship_label || 'Beneficio académico asignado');
    setText('award-copy', 'Este beneficio corresponde al resultado registrado en tu evaluación de beca.');
    setText('evaluation-badge', 'Completada');
    setText('evaluation-title', attempt.disqualified ? 'Evaluación anulada' : 'Evaluación completada');
    setText('evaluation-copy', attempt.disqualified
      ? 'La evaluación fue anulada por superar el límite de incidencias. Contacta a un asesor.'
      : `Completaste la evaluación con ${attempt.score} respuestas correctas y ${attempt.violations || 0} incidencia${attempt.violations === 1 ? '' : 's'} registrada${attempt.violations === 1 ? '' : 's'}.`);
    setText('evaluation-sub', `Resultado registrado el ${formatDate(attempt.completed_at)}.`);
  }
}

async function prepareExam() {
  if (!portalLead) return;
  try {
    const lead = await SupabaseAPI.getExamContext();
    Storage.clearAnswers();
    Storage.saveLead(lead);
    location.href = 'exam.html';
  } catch (error) {
    if (error?.code === 'EXAM_ALREADY_COMPLETED') {
      const refreshed = await SupabaseAPI.getPortalData();
      renderPortal(refreshed, portalSession);
      showToast('Tu evaluación ya está registrada. Mostramos el resultado más reciente.');
      return;
    }
    showToast(error?.message || 'No pudimos abrir la evaluación. Inténtalo nuevamente.', 'error');
  }
}

async function loadPrograms() {
  if (programCatalog.length) return programCatalog;
  programCatalog = await SupabaseAPI.getPrograms();
  return programCatalog;
}

function scorePrograms(answers) {
  const leadershipIds = ['gestion_salud', 'mba_salud', 'mba_eobs', 'mba_mebs', 'mba_mta', 'digital_business', 'mba_ia', 'educacion_mta'];
  const specialistIds = ['uci', 'urgencias', 'data_science', 'ciberseguridad', 'bellas_artes', 'mkt_mebs', 'mkt_mta'];
  const changeIds = ['mba_eobs', 'mba_mebs', 'digital_business', 'mkt_mebs', 'data_science'];
  const entrepreneurIds = ['mba_eobs', 'mba_mebs', 'mba_mta', 'digital_business', 'mkt_mebs'];

  return programCatalog
    .filter(program => answers.degree !== 'technical' || program.country_code !== 'US')
    .map(program => {
      let score = 54;
      if (program.area_id === answers.area) score += 25;
      if (answers.country === 'any' || program.country_code === answers.country) score += answers.country === 'any' ? 5 : 11;
      if (answers.goal === 'lead' && leadershipIds.includes(program.id)) score += 8;
      if (answers.goal === 'specialize' && specialistIds.includes(program.id)) score += 8;
      if (answers.goal === 'change' && changeIds.includes(program.id)) score += 8;
      if (answers.goal === 'entrepreneur' && entrepreneurIds.includes(program.id)) score += 8;
      if (answers.experience === 'senior' && leadershipIds.includes(program.id)) score += 4;
      if (answers.experience === 'starting' && specialistIds.includes(program.id)) score += 4;
      return { ...program, compatibility: Math.max(78, Math.min(97, score)) };
    })
    .sort((a, b) => b.compatibility - a.compatibility || a.sort_order - b.sort_order)
    .slice(0, 3)
    .map((program, index) => ({ ...program, compatibility: Math.max(80, program.compatibility - index * 2) }));
}

function recommendationReason(program, answers) {
  const area = AREA_LABELS[program.area_id]?.[1] || 'tu área de interés';
  const goal = {
    lead: 'fortalecer tu perfil de liderazgo',
    specialize: 'profundizar tus conocimientos',
    change: 'abrirte una nueva ruta profesional',
    entrepreneur: 'impulsar proyectos propios'
  }[answers.goal] || 'avanzar profesionalmente';
  return program.area_id === answers.area
    ? `Coincide con tu interés en ${area} y tu objetivo de ${goal}.`
    : `Es una alternativa compatible con tu formación y puede ayudarte a ${goal}.`;
}

function renderPrograms(programs = recommendedPrograms, answers = portalLead?.program_assessment?.answers || assessmentState.answers) {
  const grid = document.getElementById('program-catalog-grid');
  const status = document.getElementById('program-catalog-status');
  grid.replaceChildren();
  status.hidden = programs.length > 0;
  if (!programs.length) status.textContent = 'No encontramos recomendaciones disponibles en este momento.';

  programs.forEach(program => {
    const card = document.createElement('article');
    const icon = document.createElement('span');
    const content = document.createElement('div');
    const match = document.createElement('span');
    const meta = document.createElement('small');
    const title = document.createElement('h3');
    const description = document.createElement('p');
    const reason = document.createElement('p');
    const footer = document.createElement('div');
    const modality = document.createElement('span');
    const button = document.createElement('button');

    card.className = 'catalog-card';
    if (program.id === portalLead?.program_id) card.classList.add('selected');
    icon.className = 'catalog-icon';
    icon.textContent = AREA_LABELS[program.area_id]?.[0] || '🎓';
    match.className = 'match-chip';
    match.textContent = `${program.compatibility || 85}% compatible`;
    meta.textContent = `${program.country_flag} ${program.country_label} · ${program.provider}`;
    title.textContent = program.title;
    description.textContent = program.description;
    reason.className = 'catalog-reason';
    reason.textContent = recommendationReason(program, answers);
    footer.className = 'catalog-card-footer';
    modality.textContent = program.modality;
    button.type = 'button';
    button.dataset.programId = program.id;
    button.textContent = program.id === portalLead?.program_id ? 'Seleccionada ✓' : 'Elegir esta maestría';
    button.disabled = program.id === portalLead?.program_id;

    content.append(match, meta, title, description, reason);
    footer.append(modality, button);
    card.append(icon, content, footer);
    grid.append(card);
  });
}

function renderAssessmentQuestion() {
  const question = ASSESSMENT_QUESTIONS[assessmentState.step];
  const stage = document.getElementById('assessment-stage');
  const progress = Math.round(((assessmentState.step + 1) / ASSESSMENT_QUESTIONS.length) * 100);
  setText('assessment-step-label', `Pregunta ${assessmentState.step + 1} de ${ASSESSMENT_QUESTIONS.length}`);
  setText('assessment-percent', `${progress}%`);
  document.getElementById('assessment-progress-fill').style.width = `${progress}%`;
  stage.replaceChildren();

  const copy = document.createElement('div');
  const eyebrow = document.createElement('span');
  const title = document.createElement('h3');
  const helper = document.createElement('p');
  const options = document.createElement('div');
  eyebrow.className = 'assessment-eyebrow';
  eyebrow.textContent = question.eyebrow;
  title.textContent = question.title;
  helper.textContent = question.helper;
  options.className = 'assessment-options';
  copy.className = 'assessment-question-copy';
  copy.append(eyebrow, title, helper);

  question.options.forEach(option => {
    const button = document.createElement('button');
    const icon = document.createElement('span');
    const text = document.createElement('span');
    const strong = document.createElement('strong');
    const small = document.createElement('small');
    const arrow = document.createElement('b');
    button.type = 'button';
    button.className = 'assessment-option';
    button.dataset.assessmentValue = option.value;
    icon.className = 'assessment-option-icon';
    icon.textContent = option.icon;
    strong.textContent = option.title;
    small.textContent = option.copy;
    arrow.textContent = '→';
    text.append(strong, small);
    button.append(icon, text, arrow);
    options.append(button);
  });
  stage.append(copy, options);
  if (assessmentState.step > 0) {
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'assessment-back';
    back.dataset.assessmentBack = 'true';
    back.textContent = '← Volver a la pregunta anterior';
    stage.append(back);
  }
}

function startAssessment() {
  assessmentState = { step: 0, answers: {} };
  recommendedPrograms = [];
  document.getElementById('assessment-shell').hidden = false;
  document.getElementById('assessment-results').hidden = true;
  renderAssessmentQuestion();
}

function showAssessmentResults(assessment = portalLead?.program_assessment) {
  const answers = assessment?.answers || assessmentState.answers;
  const storedIds = assessment?.recommended_program_ids || [];
  const scored = scorePrograms(answers);
  const scoreById = new Map(scored.map(program => [program.id, program]));
  recommendedPrograms = storedIds.length
    ? storedIds.map(id => scoreById.get(id) || programCatalog.find(program => program.id === id)).filter(Boolean)
    : scored;
  recommendedPrograms = recommendedPrograms.map((program, index) => ({
    ...program,
    compatibility: program.compatibility || Math.max(80, 92 - index * 3)
  }));
  document.getElementById('assessment-shell').hidden = true;
  document.getElementById('assessment-results').hidden = false;
  renderPrograms(recommendedPrograms, answers);
}

async function finishAssessment() {
  const stage = document.getElementById('assessment-stage');
  stage.innerHTML = '<div class="assessment-saving"><i></i><strong>Calculando tus mejores opciones…</strong><span>Estamos comparando tu perfil con el catálogo académico.</span></div>';
  recommendedPrograms = scorePrograms(assessmentState.answers);
  if (!recommendedPrograms.length) throw new Error('No encontramos programas disponibles para tu perfil.');
  await SupabaseAPI.saveProgramAssessment(assessmentState.answers, recommendedPrograms.map(program => program.id));
  portalLead = await SupabaseAPI.getPortalData();
  showAssessmentResults(portalLead.program_assessment);
}

async function answerAssessment(value) {
  const question = ASSESSMENT_QUESTIONS[assessmentState.step];
  assessmentState.answers[question.key] = value;
  if (assessmentState.step < ASSESSMENT_QUESTIONS.length - 1) {
    assessmentState.step += 1;
    renderAssessmentQuestion();
    return;
  }
  try {
    await finishAssessment();
  } catch (error) {
    showToast(error.message || 'No pudimos guardar tu orientación.', 'error');
    assessmentState.step = ASSESSMENT_QUESTIONS.length - 1;
    renderAssessmentQuestion();
  }
}

async function openProgramDialog() {
  const attempt = portalLead?.exam_attempts?.[0];
  if (!attempt || attempt.disqualified) {
    showToast('La selección de maestría se habilita después de completar una evaluación válida.', 'error');
    return;
  }
  const dialog = document.getElementById('program-dialog');
  dialog.showModal();
  try {
    await loadPrograms();
    if (portalLead?.program_assessment) showAssessmentResults(portalLead.program_assessment);
    else startAssessment();
  } catch (error) {
    document.getElementById('assessment-shell').hidden = true;
    document.getElementById('assessment-results').hidden = false;
    setText('program-catalog-status', error.message || 'No pudimos cargar los programas.');
    document.getElementById('program-catalog-status').hidden = false;
  }
}

async function selectProgram(programId, button) {
  button.disabled = true;
  const previous = button.textContent;
  button.textContent = 'Guardando…';
  try {
    await SupabaseAPI.selectProgram(programId);
    portalLead = await SupabaseAPI.getPortalData();
    document.getElementById('program-dialog').close();
    renderPortal(portalLead, portalSession);
    showToast('Maestría seleccionada. Ya puedes completar tus documentos.');
    document.getElementById('programa').scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch (error) {
    button.disabled = false;
    button.textContent = previous;
    showToast(error.message || 'No pudimos guardar la maestría.', 'error');
  }
}
function openProfileDialog() {
  document.getElementById('profile-first-name').value = portalLead?.first_name || '';
  document.getElementById('profile-last-name').value = portalLead?.last_name || '';
  document.getElementById('profile-country-input').value = portalLead?.country || '';
  document.getElementById('profile-phone-input').value = portalLead?.phone || '';
  document.getElementById('profile-dialog').showModal();
}

async function saveProfile(event) {
  event.preventDefault();
  const submit = document.getElementById('profile-submit');
  submit.disabled = true;
  submit.textContent = 'Guardando…';
  try {
    await SupabaseAPI.updateProfile({
      firstName: document.getElementById('profile-first-name').value,
      lastName: document.getElementById('profile-last-name').value,
      country: document.getElementById('profile-country-input').value,
      phone: document.getElementById('profile-phone-input').value
    });
    portalLead = await SupabaseAPI.getPortalData();
    document.getElementById('profile-dialog').close();
    renderPortal(portalLead, portalSession);
    showToast('Tus datos personales fueron actualizados.');
  } catch (error) {
    showToast(error.message || 'No pudimos actualizar tus datos.', 'error');
  } finally {
    submit.disabled = false;
    submit.textContent = 'Guardar cambios';
  }
}

function bindUI() {
  document.getElementById('next-action').addEventListener('click', event => {
    const action = event.currentTarget.dataset.action;
    if (action === 'exam') { event.preventDefault(); prepareExam(); }
    if (action === 'program') { event.preventDefault(); openProgramDialog(); }
  });
  document.getElementById('notice-action').addEventListener('click', event => {
    const action = event.currentTarget.dataset.action;
    if (action === 'exam') { event.preventDefault(); prepareExam(); }
    if (action === 'program') { event.preventDefault(); openProgramDialog(); }
  });
  document.getElementById('evaluation-action').addEventListener('click', event => {
    event.preventDefault();
    prepareExam();
  });
  document.getElementById('program-select-action').addEventListener('click', openProgramDialog);
  document.getElementById('program-dialog-close').addEventListener('click', () => document.getElementById('program-dialog').close());
  document.getElementById('profile-edit').addEventListener('click', openProfileDialog);
  document.getElementById('profile-dialog-close').addEventListener('click', () => document.getElementById('profile-dialog').close());
  document.getElementById('profile-form').addEventListener('submit', saveProfile);

  document.getElementById('assessment-stage').addEventListener('click', event => {
    const back = event.target.closest('[data-assessment-back]');
    if (back) {
      assessmentState.step = Math.max(0, assessmentState.step - 1);
      renderAssessmentQuestion();
      return;
    }
    const button = event.target.closest('[data-assessment-value]');
    if (button) answerAssessment(button.dataset.assessmentValue);
  });
  document.getElementById('assessment-retake').addEventListener('click', startAssessment);

  document.getElementById('program-catalog-grid').addEventListener('click', event => {
    const button = event.target.closest('[data-program-id]');
    if (button) selectProgram(button.dataset.programId, button);
  });

  document.querySelectorAll('.portal-dialog').forEach(dialog => {
    dialog.addEventListener('click', event => {
      const rect = dialog.getBoundingClientRect();
      const outside = event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
      if (outside) dialog.close();
    });
  });

  document.querySelector('.doc-list').addEventListener('click', async event => {
    const upload = event.target.closest('.doc-upload');
    const view = event.target.closest('.doc-view');
    const row = event.target.closest('.doc-row');
    if (!row) return;
    if (upload && !upload.disabled) {
      activeDocumentType = row.dataset.doc;
      showUploadMessage('');
      document.getElementById('document-file').click();
      return;
    }
    if (view && row.dataset.path) {
      const preview = window.open('', '_blank');
      if (preview) preview.opener = null;
      view.disabled = true;
      showUploadMessage('Preparando una vista segura…');
      try {
        const url = await SupabaseAPI.createDocumentUrl(row.dataset.path);
        if (preview) preview.location.href = url;
        else location.href = url;
        showUploadMessage('Documento abierto en una pestaña nueva.', 'success');
      } catch (error) {
        preview?.close();
        showUploadMessage(error.message || 'No pudimos abrir el documento.', 'error');
      } finally {
        view.disabled = false;
      }
    }
  });

  document.getElementById('document-file').addEventListener('change', async event => {
    const file = event.target.files?.[0];
    const type = activeDocumentType;
    const row = document.querySelector(`.doc-row[data-doc="${type}"]`);
    const button = row?.querySelector('.doc-upload');
    event.target.value = '';
    if (!file || !type || !portalLead || !button) return;
    button.disabled = true;
    const previous = button.textContent;
    button.textContent = 'Subiendo…';
    showUploadMessage(`Subiendo ${file.name}…`);
    try {
      await SupabaseAPI.uploadDocument(portalLead.id, type, file);
      portalLead = await SupabaseAPI.getPortalData();
      renderPortal(portalLead, portalSession);
      showUploadMessage('Documento enviado correctamente.', 'success');
      showToast('Documento guardado en tu expediente.');
    } catch (error) {
      button.disabled = false;
      button.textContent = previous;
      showUploadMessage(error.message || 'No pudimos subir el documento.', 'error');
    } finally {
      activeDocumentType = null;
    }
  });

  document.getElementById('logout').addEventListener('click', async () => {
    await SupabaseAPI.signOut();
    location.href = 'login.html';
  });
  document.getElementById('menu').addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    document.getElementById('menu').setAttribute('aria-expanded', String(open));
  });
  document.querySelectorAll('.nav-link').forEach(link => link.addEventListener('click', () => {
    document.body.classList.remove('menu-open');
    document.getElementById('menu').setAttribute('aria-expanded', 'false');
    document.querySelectorAll('.nav-link').forEach(item => item.classList.toggle('active', item === link));
  }));
}

async function init() {
  try {
    const session = await SupabaseAPI.getSession();
    if (!session) {
      location.href = 'login.html';
      return;
    }
    portalSession = session;
    const [lead, programs] = await Promise.all([
      SupabaseAPI.getPortalData(),
      SupabaseAPI.getPrograms().catch(() => [])
    ]);

    const appStage = lead?.applications?.[0]?.stage;
    if (!appStage || appStage === 'exam_pending') {
      location.replace('exam.html');
      return;
    }

    programCatalog = programs;
    document.getElementById('loading').remove();
    document.getElementById('app').hidden = false;
    if (!lead) {
      document.getElementById('content').classList.add('hidden');
      document.getElementById('empty').classList.remove('hidden');
      return;
    }
    renderPortal(lead, session);
  } catch (error) {
    document.getElementById('loading')?.remove();
    document.getElementById('app').hidden = false;
    document.getElementById('content').classList.add('hidden');
    document.getElementById('error').classList.remove('hidden');
    setText('error-message', 'No pudimos consultar tu postulación. Revisa tu conexión e inténtalo nuevamente.');
  }
}

document.getElementById('today').textContent = new Intl.DateTimeFormat('es-PE', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
bindUI();
init();
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });