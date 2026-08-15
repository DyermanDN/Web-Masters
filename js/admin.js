const ADMIN_STAGES = {
  account_created: { label: 'Cuenta creada', tone: 'warning' },
  exam_pending: { label: 'Evaluación pendiente', tone: 'warning' },
  program_pending: { label: 'Elegir maestría', tone: 'warning' },
  documents_pending: { label: 'Documentos pendientes', tone: 'warning' },
  documents_review: { label: 'Documentos en revisión', tone: '' },
  payment_pending: { label: 'Confirmación de plaza', tone: '' },
  admission_review: { label: 'Admisión en revisión', tone: '' },
  admitted: { label: 'Admitido', tone: 'success' },
  rejected: { label: 'Proceso finalizado', tone: 'danger' },
  staff: { label: 'Equipo administrativo', tone: '' }
};

let adminData = { stats: {}, users: [] };
let visibleUsers = [];

function text(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = value;
}

function formatDate(value, withTime = false) {
  if (!value || String(value).startsWith('-infinity')) return 'Sin actividad';
  return new Intl.DateTimeFormat('es-PE', withTime
    ? { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { day: '2-digit', month: 'short', year: 'numeric' }
  ).format(new Date(value));
}

function nameOf(user) {
  return `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Usuario sin nombre';
}

function initials(user) {
  return `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase() || 'US';
}

function showToast(message) {
  const toast = document.getElementById('admin-toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { toast.hidden = true; }, 3200);
}

function stageInfo(stage) {
  return ADMIN_STAGES[stage] || { label: stage || 'Sin proceso', tone: '' };
}

function createCell(className = '') {
  const cell = document.createElement('td');
  if (className) cell.className = className;
  return cell;
}

function renderTable() {
  const body = document.getElementById('users-table');
  const empty = document.getElementById('table-empty');
  body.replaceChildren();
  empty.hidden = visibleUsers.length > 0;
  text('result-copy', `${visibleUsers.length} de ${adminData.users.length} usuarios visibles`);

  visibleUsers.forEach(user => {
    const row = document.createElement('tr');
    const userCell = createCell();
    const userWrap = document.createElement('div');
    const avatar = document.createElement('span');
    const userCopy = document.createElement('div');
    const userName = document.createElement('strong');
    const userEmail = document.createElement('span');
    avatar.className = 'user-initial';
    avatar.textContent = initials(user);
    userWrap.className = 'user-cell';
    userName.textContent = nameOf(user);
    userEmail.textContent = user.email;
    userCopy.append(userName, userEmail);
    if (user.role !== 'applicant') {
      const role = document.createElement('small');
      role.className = 'role-chip';
      role.textContent = user.role === 'admin' ? 'Administrador' : 'Asesor';
      userCopy.append(role);
    }
    userWrap.append(avatar, userCopy);
    userCell.append(userWrap);

    const examCell = createCell();
    const score = document.createElement('span');
    score.className = `score-value${user.examCompleted ? '' : ' pending'}`;
    score.textContent = user.disqualified ? 'Descalificado' : user.examCompleted ? `${user.score}/${user.examTotal} · ${user.scholarshipPercentage}%` : 'Pendiente';
    examCell.append(score);

    const programCell = createCell('program-cell');
    const programName = document.createElement('strong');
    const programProvider = document.createElement('span');
    programName.textContent = user.programTitle || (user.orientationCompleted ? 'Por seleccionar' : 'Sin elegir');
    programProvider.textContent = user.programProvider || (user.orientationCompleted ? 'Orientación completada' : 'Orientación pendiente');
    programCell.append(programName, programProvider);

    const stageCell = createCell('stage-cell');
    const stageLine = document.createElement('div');
    const stage = stageInfo(user.stage);
    const badge = document.createElement('span');
    const progress = document.createElement('small');
    const bar = document.createElement('div');
    const fill = document.createElement('i');
    stageLine.className = 'stage-line';
    badge.className = 'stage-badge';
    badge.dataset.tone = stage.tone;
    badge.textContent = stage.label;
    progress.textContent = `${user.progress || 0}%`;
    bar.className = 'mini-progress';
    fill.style.width = `${user.progress || 0}%`;
    bar.append(fill);
    stageLine.append(badge, progress);
    stageCell.append(stageLine, bar);

    const docsCell = createCell('docs-value');
    docsCell.textContent = `${user.requiredDocumentsCount || 0} de 3`;
    const activityCell = createCell('activity');
    activityCell.textContent = formatDate(user.lastActivityAt);
    const actionCell = createCell();
    const detail = document.createElement('button');
    detail.type = 'button';
    detail.className = 'detail-button';
    detail.dataset.userId = user.userId;
    detail.textContent = 'Ver detalle';
    actionCell.append(detail);
    row.append(userCell, examCell, programCell, stageCell, docsCell, activityCell, actionCell);
    body.append(row);
  });
}

function applyFilters() {
  const query = document.getElementById('admin-search').value.trim().toLowerCase();
  const stage = document.getElementById('stage-filter').value;
  visibleUsers = adminData.users.filter(user => {
    const searchable = [nameOf(user), user.email, user.country, user.phone, user.programTitle, user.programProvider].filter(Boolean).join(' ').toLowerCase();
    return (!query || searchable.includes(query)) && (stage === 'all' || user.stage === stage);
  });
  renderTable();
}

function detailRow(label, value) {
  const row = document.createElement('div');
  const name = document.createElement('span');
  const content = document.createElement('strong');
  row.className = 'detail-row';
  name.textContent = label;
  content.textContent = value || 'Por completar';
  row.append(name, content);
  return row;
}

function detailSection(title, rows, wide = false) {
  const section = document.createElement('section');
  const heading = document.createElement('h3');
  const list = document.createElement('div');
  section.className = `detail-section${wide ? ' wide' : ''}`;
  list.className = 'detail-list';
  heading.textContent = title;
  rows.forEach(row => list.append(detailRow(row[0], row[1])));
  section.append(heading, list);
  return section;
}

function openUserDetail(userId) {
  const user = adminData.users.find(item => item.userId === userId);
  if (!user) return;
  const stage = stageInfo(user.stage);
  text('user-dialog-title', nameOf(user));
  text('user-dialog-email', user.email);
  const content = document.getElementById('user-detail');
  content.replaceChildren(
    detailSection('Datos personales', [['Correo', user.email], ['Teléfono / WhatsApp', user.phone], ['País', user.country], ['Tipo de cuenta', user.role === 'admin' ? 'Administrador' : user.role === 'advisor' ? 'Asesor' : 'Postulante'], ['Cuenta creada', formatDate(user.accountCreatedAt, true)]]),
    detailSection('Proceso actual', [['Etapa', stage.label], ['Avance', `${user.progress || 0}%`], ['Registro de postulación', formatDate(user.registeredAt, true)], ['Última actividad', formatDate(user.lastActivityAt, true)], ['Orientación académica', user.orientationCompleted ? 'Completada' : 'Pendiente']]),
    detailSection('Evaluación y beca', [['Estado', user.disqualified ? 'Descalificado' : user.examCompleted ? 'Completada' : 'Pendiente'], ['Puntaje', user.examCompleted ? `${user.score} de ${user.examTotal}` : 'Pendiente'], ['Beca obtenida', user.examCompleted ? `${user.scholarshipPercentage}% · ${user.scholarshipLabel || ''}` : 'Por definir'], ['Incidencias', String(user.violations || 0)], ['Fecha de evaluación', formatDate(user.examCompletedAt, true)]]),
    detailSection('Maestría', [['Programa', user.programTitle], ['Institución', user.programProvider], ['País de la institución', user.programCountry], ['Modalidad', user.programModality], ['Fecha de selección', formatDate(user.programSelectedAt, true)]]),
    detailSection('Expediente documental', [['Documentos requeridos', `${user.requiredDocumentsCount || 0} de 3`], ['Aprobados', String(user.approvedDocumentsCount || 0)], ['En revisión', String(user.pendingDocumentsCount || 0)], ['Observados', String(user.rejectedDocumentsCount || 0)], ['Total de archivos', String(user.documentsCount || 0)]], true)
  );
  document.getElementById('user-dialog').showModal();
}
const ADMIN_DOCUMENT_TYPES = {
  identity: ['ID', 'Documento de identidad', true],
  degree: ['TG', 'T\u00edtulo o grado acad\u00e9mico', true],
  cv: ['CV', 'Hoja de vida', true],
  payment_receipt: ['CP', 'Comprobante de inversi\u00f3n', false],
  other: ['AD', 'Documento adicional', false]
};

function adminElement(tag, className = '', value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (value !== undefined) element.textContent = value;
  return element;
}

function adminFileSize(bytes) {
  const value = Number(bytes || 0);
  if (!value) return 'Tama\u00f1o no disponible';
  return value < 1048576 ? `${Math.max(1, Math.round(value / 1024))} KB` : `${(value / 1048576).toFixed(1)} MB`;
}

function adminDocumentState(status) {
  return { pending: ['En revisi\u00f3n', 'pending'], approved: ['Aprobado', 'approved'], rejected: ['Denegado', 'rejected'] }[status] || ['Sin revisar', 'pending'];
}

function latestAdminDocuments(documents) {
  const latest = new Map();
  documents.forEach(item => { if (!latest.has(item.document_type)) latest.set(item.document_type, item); });
  return latest;
}

function createAdminDocumentCard(type, documentRow) {
  const [iconValue, title, required] = ADMIN_DOCUMENT_TYPES[type] || ADMIN_DOCUMENT_TYPES.other;
  const card = adminElement('article', 'admin-document-card');
  const header = adminElement('div', 'document-card-head');
  const icon = adminElement('span', 'document-type-icon', iconValue);
  const copy = adminElement('div', 'document-card-copy');
  copy.append(adminElement('strong', '', title));
  if (!documentRow) {
    copy.append(adminElement('span', '', required ? 'Requisito pendiente de env\u00edo' : 'Todav\u00eda no enviado'));
    header.append(icon, copy, adminElement('span', 'document-review-badge missing', 'No enviado'));
    card.classList.add('is-missing');
    card.append(header, adminElement('p', 'document-empty-copy', 'El postulante a\u00fan no ha cargado este archivo.'));
    return card;
  }

  card.dataset.documentId = documentRow.id;
  const [stateLabel, stateTone] = adminDocumentState(documentRow.status);
  copy.append(adminElement('span', '', `${documentRow.original_name || 'Archivo sin nombre'} \u00b7 ${adminFileSize(documentRow.size_bytes)}`));
  copy.append(adminElement('small', '', `Enviado ${formatDate(documentRow.uploaded_at, true)}`));
  header.append(icon, copy, adminElement('span', `document-review-badge ${stateTone}`, stateLabel));

  const toolbar = adminElement('div', 'document-toolbar');
  const open = adminElement('button', 'document-open', 'Abrir archivo');
  open.type = 'button';
  open.dataset.openDocument = documentRow.storage_path;
  const statusField = adminElement('label', 'document-status-field');
  statusField.append(adminElement('span', '', 'Decisi\u00f3n'));
  const select = document.createElement('select');
  select.dataset.reviewStatus = '';
  [['pending', 'En revisi\u00f3n'], ['approved', 'Aprobado'], ['rejected', 'Denegado']].forEach(([value, label]) => {
    const option = new Option(label, value, false, documentRow.status === value);
    select.append(option);
  });
  statusField.append(select);
  toolbar.append(open, statusField);

  const reasonField = adminElement('label', 'document-reason-field');
  reasonField.hidden = documentRow.status !== 'rejected';
  reasonField.append(adminElement('span', '', 'Motivo de la denegaci\u00f3n'));
  const reason = document.createElement('textarea');
  reason.dataset.reviewReason = '';
  reason.maxLength = 1000;
  reason.rows = 3;
  reason.placeholder = 'Indica qu\u00e9 debe corregir el postulante para volver a enviarlo.';
  reason.value = documentRow.reviewer_notes || '';
  reasonField.append(reason);

  const footer = adminElement('div', 'document-review-footer');
  footer.append(
    adminElement('small', '', documentRow.reviewed_at ? `\u00daltima revisi\u00f3n: ${formatDate(documentRow.reviewed_at, true)}` : 'Sin una decisi\u00f3n registrada'),
    Object.assign(adminElement('button', 'document-save', 'Guardar revisi\u00f3n'), { type: 'button' })
  );
  footer.lastElementChild.dataset.saveReview = documentRow.id;
  card.append(header, toolbar, reasonField, footer);
  return card;
}

function createDocumentReviewSection(documents) {
  const latest = latestAdminDocuments(documents);
  const required = ['identity', 'degree', 'cv'];
  const section = adminElement('section', 'detail-section wide document-review-section');
  const heading = adminElement('div', 'document-section-heading');
  const intro = adminElement('div');
  intro.append(adminElement('span', 'document-eyebrow', 'CONTROL DOCUMENTAL'), adminElement('h3', '', 'Expediente documental'), adminElement('p', '', 'Abre cada archivo, revisa su contenido y registra una decisi\u00f3n.'));
  const summary = adminElement('div', 'document-summary');
  const count = status => required.filter(type => latest.get(type)?.status === status).length;
  summary.append(adminElement('span', 'approved', `${count('approved')} aprobados`), adminElement('span', 'pending', `${count('pending')} en revisi\u00f3n`), adminElement('span', 'rejected', `${count('rejected')} denegados`));
  heading.append(intro, summary);
  const list = adminElement('div', 'admin-document-list');
  const types = [...required];
  if (latest.has('payment_receipt')) types.push('payment_receipt');
  documents.forEach(item => { if (!types.includes(item.document_type)) types.push(item.document_type); });
  types.forEach(type => list.append(createAdminDocumentCard(type, latest.get(type))));
  section.append(heading, list);
  return section;
}

async function openUserDetail(userId) {
  const user = adminData.users.find(item => item.userId === userId);
  if (!user) return;
  const stage = stageInfo(user.stage);
  text('user-dialog-title', nameOf(user));
  text('user-dialog-email', user.email);
  const content = document.getElementById('user-detail');
  content.dataset.userId = userId;
  const loading = adminElement('section', 'detail-section wide document-review-section loading-documents');
  loading.append(adminElement('h3', '', 'Expediente documental'), adminElement('p', '', 'Cargando archivos del postulante...'));
  content.replaceChildren(
    detailSection('Datos personales', [['Correo', user.email], ['Tel\u00e9fono / WhatsApp', user.phone], ['Pa\u00eds', user.country], ['Tipo de cuenta', user.role === 'admin' ? 'Administrador' : user.role === 'advisor' ? 'Asesor' : 'Postulante'], ['Cuenta creada', formatDate(user.accountCreatedAt, true)]]),
    detailSection('Proceso actual', [['Etapa', stage.label], ['Avance', `${user.progress || 0}%`], ['Registro de postulaci\u00f3n', formatDate(user.registeredAt, true)], ['\u00daltima actividad', formatDate(user.lastActivityAt, true)], ['Orientaci\u00f3n acad\u00e9mica', user.orientationCompleted ? 'Completada' : 'Pendiente']]),
    detailSection('Evaluaci\u00f3n y beca', [['Estado', user.disqualified ? 'Descalificado' : user.examCompleted ? 'Completada' : 'Pendiente'], ['Puntaje', user.examCompleted ? `${user.score} de ${user.examTotal}` : 'Pendiente'], ['Beca obtenida', user.examCompleted ? `${user.scholarshipPercentage}% \u00b7 ${user.scholarshipLabel || ''}` : 'Por definir'], ['Incidencias', String(user.violations || 0)], ['Fecha de evaluaci\u00f3n', formatDate(user.examCompletedAt, true)]]),
    detailSection('Maestr\u00eda', [['Programa', user.programTitle], ['Instituci\u00f3n', user.programProvider], ['Pa\u00eds de la instituci\u00f3n', user.programCountry], ['Modalidad', user.programModality], ['Fecha de selecci\u00f3n', formatDate(user.programSelectedAt, true)]]),
    loading
  );
  const dialog = document.getElementById('user-dialog');
  if (!dialog.open) dialog.showModal();
  if (!user.leadId) { loading.replaceWith(createDocumentReviewSection([])); return; }
  try {
    const documents = await SupabaseAPI.getAdminUserDocuments(user.leadId);
    if (content.dataset.userId === userId) loading.replaceWith(createDocumentReviewSection(documents));
  } catch (error) {
    loading.classList.add('document-load-error');
    loading.replaceChildren(adminElement('h3', '', 'No se pudo cargar el expediente'), adminElement('p', '', error.message));
  }
}


function renderOverview(data) {
  adminData = data || { stats: {}, users: [] };
  const stats = adminData.stats || {};
  text('stat-users', stats.totalUsers || 0);
  text('stat-exams', stats.examCompleted || 0);
  text('stat-programs', stats.programSelected || 0);
  text('stat-admitted', stats.admitted || 0);
  text('hero-active-count', stats.applicants || 0);
  visibleUsers = adminData.users || [];
  applyFilters();
}

async function loadOverview(showFeedback = false) {
  const button = document.getElementById('admin-refresh');
  button.disabled = true;
  button.textContent = 'Actualizando…';
  try {
    renderOverview(await SupabaseAPI.getAdminOverview());
    if (showFeedback) showToast('Información actualizada.');
  } finally {
    button.disabled = false;
    button.textContent = 'Actualizar';
  }
}

function bindAdminUI() {
  document.getElementById('admin-search').addEventListener('input', applyFilters);
  document.getElementById('stage-filter').addEventListener('change', applyFilters);
  document.getElementById('admin-refresh').addEventListener('click', () => loadOverview(true).catch(error => showToast(error.message)));
  document.getElementById('users-table').addEventListener('click', event => {
    const button = event.target.closest('[data-user-id]');
    if (button) openUserDetail(button.dataset.userId);
  });
  const userDetail = document.getElementById('user-detail');
  userDetail.addEventListener('change', event => {
    const select = event.target.closest('[data-review-status]');
    if (!select) return;
    const card = select.closest('.admin-document-card');
    const reasonField = card.querySelector('.document-reason-field');
    reasonField.hidden = select.value !== 'rejected';
    if (select.value === 'rejected') card.querySelector('[data-review-reason]')?.focus();
  });
  userDetail.addEventListener('click', async event => {
    const openButton = event.target.closest('[data-open-document]');
    if (openButton) {
      const preview = window.open('', '_blank');
      if (preview) preview.opener = null;
      openButton.disabled = true;
      try {
        const url = await SupabaseAPI.createDocumentUrl(openButton.dataset.openDocument);
        if (preview) preview.location.href = url;
        else location.href = url;
      } catch (error) {
        preview?.close();
        showToast(error.message || 'No pudimos abrir el documento.');
      } finally {
        openButton.disabled = false;
      }
      return;
    }

    const saveButton = event.target.closest('[data-save-review]');
    if (!saveButton) return;
    const card = saveButton.closest('.admin-document-card');
    const status = card.querySelector('[data-review-status]').value;
    const reason = card.querySelector('[data-review-reason]').value;
    const userId = userDetail.dataset.userId;
    saveButton.disabled = true;
    saveButton.textContent = 'Guardando...';
    try {
      await SupabaseAPI.reviewAdminDocument(saveButton.dataset.saveReview, status, reason);
      showToast(status === 'approved' ? 'Documento aprobado.' : status === 'rejected' ? 'Documento denegado y motivo guardado.' : 'Documento marcado en revisi\u00f3n.');
      await loadOverview();
      await openUserDetail(userId);
    } catch (error) {
      showToast(error.message || 'No pudimos guardar la revisi\u00f3n.');
      saveButton.disabled = false;
      saveButton.textContent = 'Guardar revisi\u00f3n';
    }
  });
  document.getElementById('user-dialog-close').addEventListener('click', () => document.getElementById('user-dialog').close());
  document.getElementById('user-dialog').addEventListener('click', event => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) event.currentTarget.close();
  });
  document.getElementById('admin-logout').addEventListener('click', async () => {
    await SupabaseAPI.signOut();
    location.href = 'login.html';
  });
}

async function initAdmin() {
  bindAdminUI();
  text('admin-date', new Intl.DateTimeFormat('es-PE', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()));
  try {
    const session = await SupabaseAPI.getSession();
    if (!session) {
      location.href = 'login.html';
      return;
    }
    text('admin-email', session.user.email);
    await loadOverview();
    document.getElementById('admin-loading').hidden = true;
    document.getElementById('admin-app').hidden = false;
  } catch (error) {
    document.getElementById('admin-loading').hidden = true;
    if (error?.code === '42501' || String(error?.message).includes('ADMIN_REQUIRED')) {
      document.getElementById('access-denied').hidden = false;
    } else {
      text('admin-error-copy', error?.message || 'Revisa tu conexión e inténtalo nuevamente.');
      document.getElementById('admin-error').hidden = false;
    }
  }
}

initAdmin();