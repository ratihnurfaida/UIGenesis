// Mengatur alur dashboard, editor, dan penyimpanan desain.
/* =========================================================
   UIGenesis — Dashboard controller
   ========================================================= */
(function () {
  const user = window.UIGENESIS_USER;
  if (!user) return;

  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const quotaEl = $('#mockupQuota');
  // The creation method is the welcome screen, before the numbered workflow.
  $('#view-generator').insertBefore($('#methodSection'), $('#flowSteps'));
  const endpoints = window.UIGENESIS_ENDPOINTS || {};
  const pendingAiKeys = new Map();
  function newAiRequestId() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64; bytes[8] = (bytes[8] & 63) | 128;
    const hex = [...bytes].map(n => n.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  // Mengirim permintaan AI dengan pencegahan duplikasi.
  async function aiFetch(url, options) {
    const fingerprint = url + '\0' + options.body;
    let entry = pendingAiKeys.get(fingerprint);
    if (!entry || Date.now() - entry.created > 7200000) {
      entry = { id: newAiRequestId(), created: Date.now() };
      pendingAiKeys.set(fingerprint, entry);
    }
    const response = await fetch(url, { ...options, headers: { ...options.headers, 'X-AI-Request-ID': entry.id } });
    // Keep the key if the connection or streamed body is lost, so a retry cannot charge twice.
    if (response.status !== 409) {
      response.clone().arrayBuffer().then(() => {
        if (pendingAiKeys.get(fingerprint) === entry) pendingAiKeys.delete(fingerprint);
      }).catch(() => {});
    }
    return response;
  }
  const currentPlan = () => quotaEl.dataset.plan === 'pro' ? 'pro' : 'free';
  const planPolicy = () => window.UIGENESIS_PLAN_POLICIES?.[currentPlan()] || {};
  const maxAiPages = () => Number(planPolicy().max_pages) || 1;
  const pageSelectionLimit = () => generatorMode === 'template' ? 12 : maxAiPages();
  function featureHint(operation) {
    const limit = planPolicy().daily?.[operation];
    return Number(limit) > 0 ? 'Maksimal ' + limit + ' kali/hari. Reset pukul 00.00 WIB.' : 'Penggunaan fitur ini terpisah dari kuota mockup.';
  }
  function installAiCreditHints() {
    const add = (selector, message) => {
      const button = $(selector);
      if (!button) return;
      const hint = document.createElement('small');
      hint.className = 'tw:text-xs tw:text-[var(--text-secondary)]';
      hint.textContent = message;
      button.insertAdjacentElement('afterend', hint);
      return hint;
    };
    const paletteHint = add('#recommendBtn', featureHint('palette'));
    if (paletteHint) paletteHint.id = 'aiPaletteLimitHint';
    const mockupHint = add('#buildAppBtn', 'Menggunakan 1 kuota mockup jika berhasil.');
    if (mockupHint) { mockupHint.id = 'aiMockupCreditEstimate'; mockupHint.hidden = true; }
  }
  installAiCreditHints();
  const csrfToken = () => document.querySelector('meta[name="csrf-token"]')?.content || '';
  // Mengunggah gambar milik pengguna.
  async function uploadUserImage(file, filename = file.name || 'image.webp') {
    if (!endpoints.imageUpload) throw new Error('Endpoint penyimpanan gambar belum tersedia.');
    const body = new FormData();
    body.append('image', file, filename);
    const response = await fetch(endpoints.imageUpload, {
      method: 'POST',
      headers: { 'Accept': 'application/json', 'X-CSRF-TOKEN': csrfToken() },
      body,
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.url) throw new Error(result.message || 'Gambar gagal disimpan. Coba lagi.');
    return result.url;
  }

  function updateMockupQuota(used, limit, plan = null) {
    quotaEl.dataset.used = used;
    quotaEl.dataset.limit = limit ?? '';
    if (plan === 'pro' || plan === 'free') quotaEl.dataset.plan = plan;
    else if (Number(limit) === Number(window.UIGENESIS_PLAN_POLICIES?.pro?.generations)) quotaEl.dataset.plan = 'pro';
    else if (Number(limit) === Number(window.UIGENESIS_PLAN_POLICIES?.free?.generations)) quotaEl.dataset.plan = 'free';
    const remaining = Math.max(0, Number(limit) - Number(used));
    quotaEl.textContent = 'Kuota AI ' + remaining + '/' + limit;
    const sidebarQuota = $('#sidebarQuotaText'), progress = $('#sidebarQuotaProgress');
    if (sidebarQuota) sidebarQuota.textContent = 'Kuota AI tersisa ' + remaining + ' dari ' + limit;
    if (progress) { progress.max = Number(limit); progress.value = remaining; }
    renderExportPolicy();
    updatePagePolicy();
    const paletteHint = $('#aiPaletteLimitHint');
    if (paletteHint) paletteHint.textContent = featureHint('palette');
    $('#setPlanBadge').textContent = currentPlan() === 'pro' ? 'Pro' : 'Gratis';
    $('#setPlanHint').textContent = quotaEl.textContent;
    $$('[data-plan-detail]').forEach(detail => { detail.hidden = detail.dataset.planDetail !== currentPlan(); });
  }
  let lastPlanRefresh = 0;
  // Memperbarui informasi kuota dari server.
  async function refreshPlanUsage() {
    if (!endpoints.planUsage || Date.now() - lastPlanRefresh < 10000) return;
    lastPlanRefresh = Date.now();
    try {
      const response = await fetch(endpoints.planUsage, { headers: { Accept: 'application/json' } });
      if (!response.ok) return;
      const usage = await response.json();
      if (Number.isFinite(usage.used) && Number.isFinite(usage.limit)) updateMockupQuota(usage.used, usage.limit, usage.plan);
    } catch (_) { /* Keep the last known plan while offline. */ }
  }
  window.addEventListener('focus', refreshPlanUsage);

  /* ---------- 01. DATA DRAFT & STATE ---------- */
  const defaultState = () => ({
    projectId: null, brand: 'Nusantara', logo: null, type: 'velora', font: 'Inter', radius: 'rounded',
    mode: 'light', harmony: 'analogous', colors: { ...PRESETS[0].colors }, locks: {}, templateReady: false
  });
  // Map legacy generic types to available bundles when opening old projects.
  const legacyTemplateTypes = {
    landing: 'smacendikia', ecommerce: 'velora', saas: 'hollr',
    portfolio: 'maribertemu', blog: 'lantera', cafe: 'pendoporasa',
    restaurant: 'pendoporasa', beauty: 'velora', course: 'discover',
    academy: 'smacendikia', classroom: 'kindergarten', library: 'discover',
    architecture: 'maribertemu', wellness: 'fitness'
  };
  function validTemplateType(type) {
    if (Object.hasOwn(TEMPLATES, type)) return type;
    const mapped = legacyTemplateTypes[type];
    return mapped && Object.hasOwn(TEMPLATES, mapped) ? mapped : 'velora';
  }
  let state = defaultState();
  let activeDraft = null;
  let activeDraftId = null;
  let activeRecord = null;
  let draftEntries = Array.isArray(window.UIGENESIS_DRAFTS) ? window.UIGENESIS_DRAFTS : [];
  let lastDraftFingerprint = null;
  let openedProjectFingerprint = null;
  let suppressDraftCapture = false;
  let savedFlowStep = null;
  let paletteChoices = [], aiPaletteChoices = [], selectedPalette = null, selectedPaletteSource = 'recommendation';
  let communityPaletteOverrides = {};
  state.locks = state.locks || {};
  state.logo = state.logo || null;
  let editingId = null;
  const savedDefaultDevice = Store.get('uig_default_device', 'desktop');
  let device = ['desktop', 'tablet', 'mobile'].includes(savedDefaultDevice) ? savedDefaultDevice : 'desktop';
  let codeFmt = 'css';
  const { DraftSync, DraftError, canonical, clone, uuid, sameRecovery, copyPayload } = UIGDraftSync;
  const editorHistory = new UIGEditorHistory.EditorHistory();
  let editorHistorySuspended = false, editorHistoryGroup = null, editorGroupSequence = 0;
  let editorViewportRestore = 0, pendingEditorViewport = null;
  let targetPicker = null;
  let workspaceZoom = 'fit';
  let previewPageKey = '';
  let aiElementRequest = null, aiElementProposal = null, aiElementGeneration = 0;
  // Mencatat posisi tampilan editor.
  function captureEditorViewport() {
    const frame = mockEl.querySelector('iframe[data-bundled-template]');
    const root = frame?.contentDocument?.body || mockEl;
    const ancestors = [];
    for (let el = mockEl.parentElement; el && el !== document.documentElement; el = el.parentElement) {
      // Include the preview even when it is currently at its scroll limit.
      if (el.matches('.device-screen') || el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) {
        ancestors.push({ el, top: el.scrollTop, left: el.scrollLeft });
      }
    }
    let selection = null;
    if (selectedCanvasElement && root.contains(selectedCanvasElement)) {
      const path = [];
      for (let node = selectedCanvasElement; node && node !== root; node = node.parentElement) {
        path.unshift([...node.parentElement.children].indexOf(node));
      }
      selection = { id: selectedCanvasElement.getAttribute('data-uig-editor-id'), tag: selectedCanvasElement.tagName, path };
    }
    return { x: window.scrollX, y: window.scrollY, ancestors,
      frameX: frame?.contentWindow?.scrollX || 0, frameY: frame?.contentWindow?.scrollY || 0, selection };
  }
  function rememberEditorViewport() {
    if (!state.templateReady || isAiGeneratedProject() || !$('#generatorFlow').classList.contains('stage-edit')) return null;
    const viewport = pendingEditorViewport?.page === state.currentPage
      ? pendingEditorViewport.viewport : captureEditorViewport();
    return viewport;
  }
  // Mengembalikan posisi tampilan editor.
  function restoreEditorViewport(viewport, page) {
    const sequence = ++editorViewportRestore;
    if (!viewport) return;
    pendingEditorViewport = { viewport, page };
    const deadline = performance.now() + 5000;
    const restore = () => {
      if (sequence !== editorViewportRestore) return;
      if (state.currentPage !== page || !$('#generatorFlow').classList.contains('stage-edit')) {
        pendingEditorViewport = null; releasePreviewHold(); return;
      }
      const frame = mockEl.querySelector('iframe[data-bundled-template]');
      const root = frame?.contentDocument?.body || mockEl;
      if ((frame && !root.__uigenesisCanvasEditor) || (!frame && !mockEl.__uigenesisCanvasEditor)) {
        if (performance.now() < deadline) requestAnimationFrame(restore);
        else { pendingEditorViewport = null; releasePreviewHold(); }
        return;
      }
      // Wait for the frame height before restoring scroll once.
      if (performance.now() < deadline && !restore.settled) {
        restore.settled = true;
        requestAnimationFrame(() => requestAnimationFrame(restore));
      } else if (sequence === editorViewportRestore) {
        releasePreviewHold();
        restoreScrollOnly(viewport);
        pendingEditorViewport = null;
      }
    };
    requestAnimationFrame(restore);
  }
  function restoreScrollOnly(viewport) {
    if (!viewport) return;
    const frame = mockEl.querySelector('iframe[data-bundled-template]');
    if (frame?.contentWindow && (frame.contentWindow.scrollX !== viewport.frameX || frame.contentWindow.scrollY !== viewport.frameY)) {
      frame.contentWindow.scrollTo({ left: viewport.frameX, top: viewport.frameY, behavior: 'instant' });
    }
    for (const { el, top, left } of viewport.ancestors) {
      if (el.isConnected && (el.scrollTop !== top || el.scrollLeft !== left)) el.scrollTo({ top, left, behavior: 'instant' });
    }
    if (window.scrollX !== viewport.x || window.scrollY !== viewport.y) {
      window.scrollTo({ left: viewport.x, top: viewport.y, behavior: 'instant' });
    }
  }
  function restoreHistoryOnCurrentPage(viewport) {
    const frame = mockEl.querySelector('iframe[data-bundled-template]');
    const root = frame?.contentDocument?.body || mockEl;
    const saved = state.customPages?.[state.currentPage];
    const prefix = bundledCanvasEditPrefix;
    const markup = typeof saved === 'string' && saved.startsWith(prefix) ? saved.slice(prefix.length)
      : !frame && typeof saved === 'string' ? saved : canvasBaselines.get(root);
    if (typeof markup !== 'string') return false;
    // Keep the iframe and scroll containers mounted. Replacing the iframe
    // resets its scroll before its asynchronous load and height calculation.
    const scrollNodes = [...viewport.ancestors.map(item => item.el), document.documentElement];
    if (frame) scrollNodes.push(frame.contentDocument.documentElement);
    const anchors = scrollNodes.map(el => [el, el.style.overflowAnchor]);
    scrollNodes.forEach(el => { el.style.overflowAnchor = 'none'; });
    try {
      selectCanvasElement(null, root);
      if (cleanCanvasMarkup(root) !== markup) root.innerHTML = markup;
      prepareCanvasEditing(root);
      const selection = viewport.selection;
      if (selection) {
        let element = selection.id ? [...root.querySelectorAll('[data-uig-editor-id]')]
          .find(el => el.getAttribute('data-uig-editor-id') === selection.id) : null;
        if (!element) {
          element = selection.path.reduce((node, index) => node?.children[index], root);
          if (element?.tagName !== selection.tag) element = null;
        }
        // Update the inspector without focusing or scrolling to the element.
        if (element) selectCanvasElement(element, root);
      }
      syncControls(); syncSwatches(); applyColors();
      renderPageSwitcher();
      restoreScrollOnly(viewport);
    } finally {
      anchors.forEach(([el, value]) => { el.style.overflowAnchor = value; });
    }
    return true;
  }
  function cancelPendingEditorViewport() {
    if (pendingEditorViewport) { editorViewportRestore++; pendingEditorViewport = null; releasePreviewHold(); }
  }
  function releasePreviewHold() {
    screenEl.classList.remove('history-render-hold');
    screenEl.style.removeProperty('--history-preview-height');
  }
  document.addEventListener('wheel', cancelPendingEditorViewport, { passive: true, capture: true });
  document.addEventListener('touchstart', cancelPendingEditorViewport, { passive: true, capture: true });
  function editorDesign() {
    const { customPages, customHtml, colors, font, radius, mode, harmony, brand, logo } = state;
    return { customPages: customPages || {}, customHtml: customHtml || '', colors, font, radius, mode, harmony, brand, logo,
      templatePages: state.templatePages, application: state.application || null };
  }
  function updateEditorHistoryControls() {
    const controls = $('#editorHistoryControls');
    if (!controls) return;
    const visible = $('#generatorFlow').classList.contains('stage-edit') && (state.templateReady || isAiGeneratedProject());
    controls.hidden = !visible;
    $('#editorUndoBtn').disabled = !editorHistory.undoStack.length;
    $('#editorRedoBtn').disabled = !editorHistory.redoStack.length;
  }
  function resetEditorHistory() {
    editorHistory.reset(); editorHistoryGroup = null; editorViewportRestore++; pendingEditorViewport = null;
    releasePreviewHold();
    updateEditorHistoryControls();
  }
  // Mencatat perubahan untuk undo dan redo.
  function recordEditorHistory() {
    if (editorHistorySuspended || !editorHistory.current || !(state.templateReady || isAiGeneratedProject())
        || !$('#generatorFlow').classList.contains('stage-edit')) return;
    editorHistory.record(editorDesign(), state.currentPage, editorHistoryGroup);
    updateEditorHistoryControls();
  }
  function groupEditorInput(key) {
    const sequence = ++editorGroupSequence;
    editorHistoryGroup = key;
    queueMicrotask(() => { if (sequence === editorGroupSequence) editorHistoryGroup = null; });
  }
  function ensureEditorIdentity(element) {
    if (!element || !state.templateReady || isAiGeneratedProject()) return null;
    if (element.hasAttribute('data-uig-editor-id')) return element.getAttribute('data-uig-editor-id') || null;
    const root = element.ownerDocument === document ? mockEl : element.ownerDocument.body;
    return UIGEditorTargets.identify(element, root, state.type + '_' + (state.currentPage || 'Home'));
  }
  // Memulihkan desain dari riwayat editor.
  function moveEditorHistory(direction) {
    if (!$('#generatorFlow').classList.contains('stage-edit') || !(state.templateReady || isAiGeneratedProject())) return;
    const previousPage = state.currentPage;
    const previousPages = JSON.stringify(currentPrototypePages());
    const currentViewport = rememberEditorViewport();
    const snapshot = editorHistory[direction]();
    if (!snapshot) return;
    editorHistorySuspended = true;
    try {
      Object.assign(state, snapshot.design);
      if (snapshot.page) state.currentPage = snapshot.page;
      if (isAiGeneratedProject()) {
        resetAiElementReview(); renderMockup(true); saveDraft(); return;
      }
      if (state.currentPage !== previousPage || previousPages !== JSON.stringify(currentPrototypePages()) || !restoreHistoryOnCurrentPage(currentViewport)) {
        selectCanvasElement(null, mockEl);
        screenEl.style.setProperty('--history-preview-height', mockEl.offsetHeight + 'px');
        screenEl.classList.add('history-render-hold');
        syncControls(); syncSwatches(); renderMockup(true);
        restoreEditorViewport(currentViewport, state.currentPage);
      }
      // The snapshot already contains serialized pages. Save it through the
      // canvas persistence path without reading the previous iframe.
      persistCanvasPage(true, true);
    } finally { editorHistorySuspended = false; updateEditorHistoryControls(); }
  }
  function editorHistoryShortcut(event, inCanvas = false) {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || !$('#generatorFlow').classList.contains('stage-edit')
        || !(state.templateReady || isAiGeneratedProject())) return;
    const target = event.target;
    if (!inCanvas && target.closest?.('input,textarea,select,[contenteditable=true]')) return;
    if (inCanvas && target.closest?.('input,textarea,select')) return;
    const key = event.key.toLowerCase();
    const direction = key === 'z' ? (event.shiftKey ? 'redo' : 'undo') : key === 'y' && !event.shiftKey ? 'redo' : null;
    if (!direction || !editorHistory[direction + 'Stack'].length) return;
    event.preventDefault(); event.stopPropagation(); moveEditorHistory(direction);
  }
  document.addEventListener('keydown', event => editorHistoryShortcut(event));
  document.addEventListener('input', event => {
    const id = event.target.id;
    if (['canvasTextInput', 'canvasCssInput', 'canvasImageSourceInput', 'canvasTextColorInput', 'canvasFillColorInput',
      'canvasColorInput', 'canvasBackgroundInput'].includes(id)) {
      groupEditorInput(id + ':' + (selectedCanvasElement?.getAttribute('data-uig-editor-id') || state.currentPage));
    }
  }, true);
  $('#editorUndoBtn').addEventListener('click', () => moveEditorHistory('undo'));
  $('#editorRedoBtn').addEventListener('click', () => moveEditorHistory('redo'));
  const draftBase = endpoints.draftBase;
  const draftStorage = {
    get length() { return localStorage.length; },
    key: i => localStorage.key(i), getItem: key => localStorage.getItem(key),
    setItem: (key, value) => localStorage.setItem(key, value), removeItem: key => localStorage.removeItem(key)
  };
  // Mengirim perubahan draft dengan batas waktu.
  async function draftRequest(method, path, body, base = draftBase) {
    const controller = new AbortController();

    // Batas waktu penyimpanan draft selama 45 detik.
    const timer = setTimeout(() => controller.abort(), 45000);
    try {
      const response = await fetch(base + path, {
        method, credentials: 'same-origin', signal: controller.signal,
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrfToken() },
        ...(body === undefined ? {} : { body: JSON.stringify(body) })
      });
      if (response.redirected || response.status === 401 || response.status === 419 ||
          !response.headers.get('content-type')?.includes('application/json')) {
        throw new DraftError('session', 'Sesi berakhir. Masuk kembali untuk menyinkronkan draft.');
      }
      const data = await response.json();
      if (response.status === 409) {
        const type = /request_id/i.test(data.message || '') ? 'request' :
          /proyek sudah memiliki/i.test(data.message || '') ? 'linked' : 'revision';
        throw new DraftError('conflict', data.message || 'Konflik penyimpanan.', { ...data, type });
      }
      if (!response.ok) throw new DraftError('http', data.message || 'Penyimpanan gagal.', { status: response.status });
      return data;
    } catch (error) {
      if (error instanceof DraftError) throw error;
      throw new DraftError('network', 'Koneksi gagal atau permintaan melewati batas waktu.');
    } finally { clearTimeout(timer); }
  }
  function setDraftSaveStatus(message, stateName = 'saved') {
    const workspaceStatus = $('#workspaceSaveStatus');
    if (workspaceStatus) workspaceStatus.textContent = message || 'Perubahan tersimpan';
    const previewStatus = $('#previewSaveStatus');
    if (previewStatus) {
      previewStatus.textContent = message || 'Perubahan tersimpan';
      previewStatus.dataset.state = stateName;
      $('#previewReview').hidden = stateName !== 'conflict';
    }
    const status = $('#draftSaveStatus');
    if (!status) return;
    status.hidden = !message;
    status.textContent = message;
    status.dataset.state = stateName;
    const review = $('#draftReviewBtn');
    if (review) review.hidden = stateName !== 'conflict';
  }
  function updateDraftEntry(record) {
    if (record.closed) return;
    if (record.waitingForContent || record.copyVerified) {
      draftEntries = draftEntries.filter(item => item._localId !== record.localId);
      if (record.copyVerified && record.draftId) {
        // A local recovery may have replaced the server card in the workspace.
        void draftRequest('GET', '/' + record.draftId).then(({ draft }) => {
          if (!draftEntries.some(item => String(item.draft_id) === String(draft.draft_id))) {
            draftEntries.unshift({ ...draft.payload, draft_id: draft.draft_id, project_id: draft.project_id,
              revision: draft.revision, created_at: draft.created_at, updated_at: draft.updated_at });
            renderDraftCard();
          }
        }).catch(() => { /* The original journal remains available. */ });
      }
      renderDraftCard();
      return;
    }
    const id = (!record.recoveryOnly && record.draftId) || ('local:' + record.localId);
    const entry = { ...clone(record.payload || {}), draft_id: id, project_id: record.projectId,
      revision: record.revision, _localId: record.localId, local_recovery: Boolean(record.dirty || record.manual || record.conflict),
      updated_at: new Date().toISOString() };
    draftEntries = draftEntries.filter(item => String(item.draft_id) !== String(id) && item._localId !== record.localId);
    if (record.draftId || entry.local_recovery) draftEntries.unshift(entry);
    if (activeRecord === record) activeDraftId = record.draftId;
    renderDraftCard();
  }
  const draftSync = new DraftSync({
    account: String(window.UIGENESIS_USER_ID), storage: draftStorage, locks: navigator.locks,
    request: draftRequest, online: () => navigator.onLine,
    onStatus(record, status, error) {
      if (record && record !== activeRecord) return;
      const messages = { saving: 'Menyimpan perubahan...', saved: 'Draft tersimpan otomatis',
        offline: 'Offline — tersimpan di perangkat', error: 'Gagal menyimpan',
        'storage-error': 'Gagal menyimpan di perangkat. Periksa kapasitas atau izin penyimpanan.',
        conflict: 'Konflik penyimpanan — perlu ditinjau' };
      setDraftSaveStatus(messages[status] || '', status);
      if (status === 'error' && error?.kind === 'session') setDraftSaveStatus(error.message, 'error');
      if (record?.storageFailed && status !== 'saved') setDraftSaveStatus(messages['storage-error'], 'error');
    },
    onChange: updateDraftEntry
  });
  // Mengambil keadaan desain untuk disimpan sebagai draft.
  function captureDraft() {
    const flowStep = $('#generatorFlow')?.className.match(/stage-([a-z]+)/)?.[1] || savedFlowStep || 'form';
    return clone({
      state, editingId,
      flowStep,
      ...(['palette', 'design'].includes(flowStep) ? { paletteUi: {
        version: 2,
        choices: paletteChoices, aiChoices: aiPaletteChoices, selected: selectedPalette,
        source: selectedPaletteSource, overrides: communityPaletteOverrides
      } } : {}),
      appBrief: {
        name: $('#appNameInput')?.value.trim() || '', category: $('#appCategory')?.value || '',
        style: $('#appStyle')?.value || '', site_structure: $('#siteStructure')?.value || 'multi_page',
        generationMode: generatorMode, templateKey: state.selectedTemplateKey || null,
        pages: $$('#pageOptions input:checked').map(item => item.value),
        features: $$('#featureOptions input:checked').map(item => item.value)
      }
    });
  }
  function designFingerprint(payload) {
    const { flowStep, paletteUi, ...design } = payload;
    return canonical(design);
  }
  function markDraftBaseline() {
    const payload = captureDraft();
    lastDraftFingerprint = canonical(payload);
    openedProjectFingerprint = editingId ? designFingerprint(payload) : null;
  }
  function openProjectControls(callback) {
    if (activeRecord || !editingId) { callback(); return; }
    suppressDraftCapture = true;
    try { callback(); } finally { suppressDraftCapture = false; markDraftBaseline(); }
  }
  let creationBaseline = null;
  function requirementFingerprint(brief) {
    const { category, style, site_structure, pages, features } = brief;
    return canonical({ category, style, site_structure, pages, features });
  }
  function configureSelection(callback) {
    if ((activeRecord && !activeRecord.waitingForContent) || editingId) { callback(); return; }
    const previous = suppressDraftCapture;
    suppressDraftCapture = true;
    try { callback(); } finally {
      creationBaseline = requirementFingerprint(captureDraft().appBrief);
      suppressDraftCapture = previous;
    }
  }
  // Menjadwalkan penyimpanan draft.
  function saveDraft(paletteChanged = false) {
    if (suppressDraftCapture) return;
    recordEditorHistory();
    const payload = captureDraft();
    const step = payload.flowStep;
    const hasContent = Boolean(payload.appBrief.name ||
      (creationBaseline && requirementFingerprint(payload.appBrief) !== creationBaseline) ||
      paletteChanged === true || state.templateReady || state.customHtml ||
      Object.keys(state.customPages || {}).length || state.application?.aiMockup);
    if (activeRecord && !activeRecord.draftId && !activeRecord.create && !activeRecord.running) {
      activeRecord.waitingForContent = !hasContent;
      if (activeRecord.waitingForContent) {
        draftSync.change(activeRecord, payload, null);
        draftSync.persist(activeRecord);
        clearTimeout(activeRecord.timer);
        setDraftSaveStatus('');
        return;
      }
      if (activeRecord.dirty) draftSync.schedule(activeRecord);
    }
    if (step === 'export' || (!activeRecord && !hasContent)) return;
    if (paletteChanged !== true && !activeRecord && editingId && openedProjectFingerprint === designFingerprint(payload)) return;
    const fingerprint = canonical(payload);
    if (fingerprint === lastDraftFingerprint) return;
    lastDraftFingerprint = fingerprint;
    if (!activeRecord) activeRecord = draftSync.attach(null);
    activeDraft = payload;
    draftSync.change(activeRecord, payload, state.projectId || editingId || null);
  }
  // Mengirim antrean perubahan draft secara berurutan.
  async function flushDraftSave() {
    if (!activeRecord) return null;
    const record = activeRecord;
    await draftSync.flush(record);
    if (record !== activeRecord) throw new Error('Draft aktif telah berubah.');
    return record;
  }
  let reviewedDraft = null;
  $('#draftReviewBtn').addEventListener('click', () => {
    void (async () => {
      const record = activeRecord;
      if (!record?.conflict) return;
      reviewedDraft = { record, remote: null };
      const conflict = record.conflict;
      const id = conflict.draft_id || record.draftId;
      if (id) {
        try { reviewedDraft.remote = (await draftRequest('GET', '/' + id)).draft; }
        catch (error) { toast(error.message, 'error'); }
      }
      if (record !== activeRecord) return;
      const labels = { revision: 'Revision draft berbeda dari versi yang akan disimpan.', local: 'Ada pemulihan lokal lain untuk draft ini.',
        legacy: 'Pemulihan lama belum memiliki referensi server yang dapat diverifikasi.',
        recovery: 'Versi lokal dan server memiliki isi berbeda.', unverified: 'Versi lokal dan server belum dapat dibandingkan.',
        linked: 'Proyek sudah memiliki draft perubahan.', request: 'ID permintaan telah digunakan untuk isi lain.', missing: 'Draft tidak ditemukan di server.' };
      $('#draftConflictDescription').textContent = (labels[conflict.type] || 'Penyimpanan memerlukan peninjauan.') +
        ' Tinjau versi server atau simpan perubahan ini sebagai draft terpisah.';
      const summarize = payload => {
        if (!payload) return 'Belum tersedia';
        const brief = payload.appBrief || {};
        return ['Nama: ' + (brief.name || payload.state?.brand || 'Tanpa nama'),
          'Metode: ' + (brief.generationMode || '—'), 'Halaman: ' + ((brief.pages || []).join(', ') || '—'),
          'Tahap: ' + (payload.flowStep || '—')].join('\n');
      };
      $('#draftConflictPreview').textContent = 'Versi server\n' + summarize(reviewedDraft.remote?.payload)
        + '\n\nPerubahan lokal\n' + summarize(record.payload);
      $('#draftConflictDetails').textContent = reviewedDraft.remote ? JSON.stringify(reviewedDraft.remote.payload, null, 2).slice(0, 16000) : '';
      $('#draftUseServer').disabled = !reviewedDraft.remote;
      $('#draftConflictDialog').showModal();
    })();
  });
  $('#draftConflictClose').addEventListener('click', () => $('#draftConflictDialog').close());
  $('#draftUseServer').addEventListener('click', () => {
    const review = reviewedDraft;
    if (!review?.remote || review.record !== activeRecord || !confirm('Gunakan versi server? Pemulihan lokal tetap disimpan untuk ditinjau.')) return;
    const recovery = review.record;
    const wasRecoveryOnly = recovery.recoveryOnly;
    recovery.recoveryOnly = true;
    if (!draftSync.persist(recovery)) {
      recovery.recoveryOnly = wasRecoveryOnly;
      toast('Pemulihan lokal gagal disimpan.', 'error'); return;
    }
    $('#draftConflictDialog').close();
    const remote = review.remote;
    updateDraftEntry(recovery);
    if (!draftEntries.some(item => String(item.draft_id) === String(remote.draft_id))) {
      draftEntries.unshift({ ...remote.payload, draft_id: remote.draft_id, project_id: remote.project_id,
        revision: remote.revision, created_at: remote.created_at, updated_at: remote.updated_at });
    }
    void resumeWorkspaceDraft({ ...remote.payload, draft_id: remote.draft_id, project_id: remote.project_id, revision: remote.revision }, 'continue');
  });
  $('#draftKeepCopy').addEventListener('click', () => {
    const old = reviewedDraft?.record;
    if (!old || old !== activeRecord) return;
    const payload = copyPayload(old.payload);
    // Keep the original recovery until the copy can be verified on the server.
    const wasRecoveryOnly = old.recoveryOnly;
    old.recoveryOnly = true;
    if (!draftSync.persist(old)) {
      old.recoveryOnly = wasRecoveryOnly;
      toast('Pemulihan lokal gagal disimpan.', 'error'); return;
    }
    const copy = draftSync.keepCopy(old);
    draftSync.change(copy, payload, null);
    if (copy.storageFailed) { draftSync.retire(copy); toast('Salinan lokal gagal disimpan.', 'error'); return; }
    activeRecord = copy; activeDraftId = null; activeDraft = payload;
    editingId = null; state.projectId = null;
    $('#appNameInput').value = payload.appBrief.name;
    lastDraftFingerprint = canonical(captureDraft());
    $('#draftConflictDialog').close();
    setDraftSaveStatus('Menyimpan perubahan...', 'saving');
  });
  function resetDraftContext() {
    resetEditorHistory();
    activeRecord = null; activeDraft = null; activeDraftId = null; lastDraftFingerprint = null; openedProjectFingerprint = null;
    setDraftSaveStatus('');
  }
  void draftSync.restore().then(async values => {
    for (const value of values) {
      if (!draftSync.owned.has(value.localId) && navigator.locks) continue;
      const id = (!value.recoveryOnly && value.draftId) || ('local:' + value.localId);
      const entry = { ...value.payload, draft_id: id, project_id: value.projectId, revision: value.revision,
        _localId: value.localId, local_recovery: true, updated_at: new Date().toISOString() };
      draftEntries = draftEntries.filter(item => String(item.draft_id) !== String(id));
      draftEntries.unshift(entry);
    }
    // Keep the original legacy recovery. Record its digest only after import
    // or a verified match so it cannot be imported repeatedly.
    const legacyKey = 'uig_draft_' + window.UIGENESIS_USER_ID;
    const legacy = Store.get(legacyKey, null);
    if (legacy && typeof legacy === 'object') {
      try {
        const bytes = new TextEncoder().encode(JSON.stringify(legacy));
        const digest = await crypto.subtle.digest('SHA-256', bytes);
        const token = [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
        const marker = legacyKey + ':imported-v1';
        if (localStorage.getItem(marker) !== token) {
          const { draft_id, local_recovery, project_id, revision, created_at, updated_at, _localId, ...payload } = legacy;
          const server = (window.UIGENESIS_DRAFTS || []).find(d => Number(d.draft_id) > 0 && Number(d.draft_id) === Number(draft_id));
          let remote = null;
          if (server && navigator.onLine) {
            try { remote = (await draftRequest('GET', '/' + server.draft_id)).draft; } catch (_) { /* Preserve for review. */ }
          }
          const localProject = project_id || payload.state?.projectId || payload.editingId || null;
          if (sameRecovery({ payload, projectId: localProject }, remote)) {
            localStorage.setItem(marker, token);
          } else {
            const already = [...draftSync.records.values()].find(r => r.recoveryOnly && canonical(r.payload) === canonical(payload));
            const record = already || draftSync.attach(null);
            if (!already) {
              record.draftId = Number(draft_id) > 0 ? Number(draft_id) : null;
              record.projectId = localProject;
              record.revision = revision || server?.revision || null;
              record.payload = clone(payload); record.seq = 1; record.dirty = true; record.recoveryOnly = true;
              record.conflict = { type: remote ? 'recovery' : server ? 'unverified' : 'legacy',
                draft_id: record.draftId, revision: record.revision };
            }
            if (draftSync.persist(record)) {
              updateDraftEntry(record); localStorage.setItem(marker, token);
            }
          }
        }
      } catch (error) {
        // Leave the original untouched if storage or the digest is unavailable.
        console.warn('Pemulihan lama belum dapat diperiksa.', error.name);
      }
    }
    renderDraftCard();
  });
  window.addEventListener('online', () => draftSync.reconnect());
  window.addEventListener('offline', () => {
    if (activeRecord?.dirty) setDraftSaveStatus(activeRecord.storageFailed ? 'Gagal menyimpan di perangkat.' : 'Offline — tersimpan di perangkat', activeRecord.storageFailed ? 'error' : 'offline');
  });
  window.addEventListener('beforeunload', event => {
    if ([...draftSync.records.values()].some(record => record.dirty && record.storageFailed)) {
      event.preventDefault(); event.returnValue = '';
    }
  });
  // Palette sent from landing page
  const pending = Store.get('uig_pending_palette', null);
  if (pending && pending.colors) {
    state.colors = { ...pending.colors };
    state.mode = Color.isDark(pending.colors.background) ? 'dark' : 'light';
    editingId = null;
    Store.remove('uig_pending_palette');
    if (!location.hash) location.hash = '#generator';
  }
  let preservePendingPalette = Boolean(pending && pending.colors);

  /* ---------- 02. PROFIL PENGGUNA & SESSION UI ---------- */
  function renderUser() {
    const u = user;
    $('#userName').textContent = u.name;
    $('#userEmail').textContent = u.email;
    $('#userAvatar').textContent = (u.name || 'U').trim().charAt(0).toUpperCase();
    $('#welcomeText').textContent = `Selamat datang, ${u.name}.`;
  }
  renderUser();

  /* ---------- 03. ROUTER HALAMAN DASHBOARD ---------- */
  const VIEWS = {
    overview: ['Ringkasan', 'Pantau aktivitas desain Anda.'],
    generator: ['Buat desain', 'Pilih template siap pakai atau mulai dengan AI.'],
    projects: ['Proyek Saya', 'Kelola seluruh proyek dan draft desain Anda.'],
    settings: ['Pengaturan', 'Kelola profil dan data akun demo.']
  };
  const GENERATOR_STEP_COPY = {
    form: 'Tentukan kategori, gaya, halaman, dan fitur yang dibutuhkan aplikasi Anda.',
    palette: 'Pilih rekomendasi palet AI atau warna dari galeri UIGenesis.',
    design: 'Periksa ringkasan kebutuhan dan palet sebelum mockup dibuat.',
    mockup: 'AI menyusun konten dan tampilan halaman dari pilihan Anda.',
    edit: 'Sesuaikan teks, warna, dan elemen prototype secara langsung.',
    finished: 'Simpan desain ini sebagai proyek.',
  };
  let openRequestedProject = false;
  let openDraftSaveAfterRoute = false;
  let openExportAfterSave = false;
  let projectExportTarget = null;
  let resumeDraftAfterRoute = false;
  let resumeRequestSequence = 0;
  function route() {
    resumeRequestSequence++;
    const requestedView = (location.hash || '#overview').slice(1);
    if (requestedView === 'prototype') { location.hash = '#generator'; return; }
    const v = requestedView;
    const view = VIEWS[v] ? v : 'overview';
    if (view !== 'generator' && editorHistory.current) resetEditorHistory();
    // Keep the sidebar control available throughout the generator flow. The
    // sidebar can remain collapsed after leaving a mockup preview.
    $('#menuBtn').hidden = false;
    $$('.view').forEach(el => el.classList.toggle('active', el.id === 'view-' + view));
    $('.main').classList.toggle('generator-theme', view === 'generator');
    $$('#sideNav a').forEach(a => a.classList.toggle('active', a.dataset.view === view));
    updateCount();
    $('#viewTitle').textContent = VIEWS[view][0];
    $('#viewSub').textContent = VIEWS[view][1];
    document.title = `${VIEWS[view][0]} — UIGenesis`;
    closeSidebar();
    if (view === 'overview') renderOverview();
    if (view === 'projects') renderProjects();
    if (view === 'generator') {
      const openingWorkspace = resumeDraftAfterRoute || openRequestedProject;
      if (!resumeDraftAfterRoute && !openRequestedProject && !preservePendingPalette) startNewDesign();
      preservePendingPalette = false;
      let requestedStep = ['form', 'palette', 'framework', 'design', 'mockup', 'edit', 'finished', 'export'].includes(savedFlowStep) ? savedFlowStep : 'form';
      if (requestedStep === 'framework') requestedStep = 'design';
      if (requestedStep === 'export') requestedStep = 'finished';
      if (generatorMode === 'template' && ['palette', 'design'].includes(requestedStep)) {
        requestedStep = state.templateReady ? 'mockup' : 'form';
        if (!state.templateReady) state.templatePending = Boolean(state.selectedTemplateKey || state.type);
      }
      const aiPages = state.application?.aiMockup?.pages || [];
      const hasGeneratedPage = aiPages.some(page =>
        (typeof page?.html === 'string' && page.html.trim() && typeof page?.css === 'string' && page.css.trim())
        || (typeof page?.title === 'string' && Array.isArray(page?.sections))
      );
      const hasCustomPage = typeof state.customHtml === 'string' && state.customHtml.trim().length > 20
        || Object.values(state.customPages || {}).some(page => typeof page === 'string' && page.trim().length > 20);
      const hasPrototype = hasGeneratedPage || hasCustomPage || Boolean(state.templateReady);
      const resumeStep = resumeDraftAfterRoute
        ? (['mockup', 'edit', 'finished', 'export'].includes(requestedStep) && !hasPrototype ? 'form' : requestedStep)
        : 'form';
      suppressDraftCapture = openingWorkspace;
      setFlowStep(openRequestedProject ? 'edit' : resumeStep);
      const hasIncompleteAiDraft = Boolean(state.application?.generationMode === 'ai'
        && state.application?.aiMockup?.generationComplete === false
        && state.application?.aiMockup?.pages?.length);
      $('#mockupRetryBtn').hidden = !hasIncompleteAiDraft;
      savedFlowStep = null;
      openRequestedProject = false;
      resumeDraftAfterRoute = false;
      renderMockup(true);
      suppressDraftCapture = false;
      if (openingWorkspace) markDraftBaseline();
      if (openDraftSaveAfterRoute) {
        openDraftSaveAfterRoute = false;
        $('#saveBtn').click();
      }
    }
    if (view === 'settings') renderSettings();
    window.scrollTo({ top: 0 });
  }
  window.addEventListener('hashchange', route);
  document.querySelectorAll('a[href="#generator"]').forEach(link => {
    link.addEventListener('click', event => {
      if (location.hash === '#generator' && $('#view-generator').classList.contains('active')) {
        closeSidebar();
        return;
      }
      event.preventDefault();
      const targetUrl = new URL(location.href);
      targetUrl.hash = 'generator';
      history.replaceState(history.state, '', targetUrl);
      route();
    });
  });

  /* ---------- 04. NAVIGASI SIDEBAR MOBILE ---------- */
  const sidebar = $('#sidebar'), overlay = $('#overlay'), appShell = $('.app'), menuButton = $('#menuBtn');
  function closeSidebar() {
    const wasOpen = sidebar.classList.contains('open');
    sidebar.classList.remove('open'); overlay.classList.remove('open');
    sidebar.inert = window.innerWidth <= 960 || appShell.classList.contains('sidebar-collapsed');
    if (wasOpen) menuButton.focus();
    const expanded = window.innerWidth <= 960 ? false : !appShell.classList.contains('sidebar-collapsed');
    menuButton.setAttribute('aria-expanded', String(expanded));
    menuButton.setAttribute('aria-label', window.innerWidth <= 960 ? 'Buka menu' : expanded ? 'Sembunyikan sidebar' : 'Tampilkan sidebar');
  }
  function setSidebarCollapsed(collapsed) {
    if (window.innerWidth <= 960) { if (collapsed) closeSidebar(); return; }
    appShell.classList.toggle('sidebar-collapsed', collapsed);
    sidebar.inert = collapsed;
    menuButton.setAttribute('aria-expanded', String(!collapsed));
    menuButton.setAttribute('aria-label', collapsed ? 'Tampilkan sidebar' : 'Sembunyikan sidebar');
  }
  menuButton.addEventListener('click', () => {
    if (window.innerWidth <= 960) {
      const opening = !sidebar.classList.contains('open');
      sidebar.classList.toggle('open', opening); overlay.classList.toggle('open', opening);
      sidebar.inert = !opening;
      if (opening) $('#closeDrawer').focus();
      else menuButton.focus();
      menuButton.setAttribute('aria-expanded', String(opening));
      menuButton.setAttribute('aria-label', opening ? 'Tutup menu' : 'Buka menu');
    } else setSidebarCollapsed(!appShell.classList.contains('sidebar-collapsed'));
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 960) closeSidebar();
    else {
      appShell.classList.remove('sidebar-collapsed');
      closeSidebar();
      menuButton.setAttribute('aria-label', 'Buka menu');
      menuButton.setAttribute('aria-expanded', 'false');
    }
  });
  overlay.addEventListener('click', closeSidebar);
  $('#closeDrawer').addEventListener('click', closeSidebar);
  document.addEventListener('keydown', event => {
    if (!sidebar.classList.contains('open')) return;
    if (event.key === 'Escape') { event.preventDefault(); closeSidebar(); return; }
    if (event.key !== 'Tab') return;
    const items = [...sidebar.querySelectorAll('a[href], button:not([disabled]), summary')]
      .filter(el => el.getClientRects().length && !el.closest('[hidden]'));
    if (!items.length) return;
    if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items.at(-1).focus(); }
    else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0].focus(); }
  });

  /* ---------- 05. MODAL & SHORTCUT GLOBAL ---------- */
  let subscriptionReturnFocus = null;
  function openModal(id) {
    if (id === '#exportModal' || id === '#upgradeModal') refreshPlanUsage();
    if (id === '#upgradeModal') {
      subscriptionReturnFocus = document.activeElement === document.body ? $('#viewTitle') : document.activeElement;
      $('#upgradeModal .subscription-panel').scrollTop = 0;
    }
    $(id).classList.add('open');
    if (id === '#upgradeModal') {
      $('#upgradeModal .subscription-panel').scrollTop = 0;
      $('#upgradeModal [data-close]').focus({ preventScroll: true });
    }
  }
  function closeModals() {
    const subscriptionWasOpen = $('#upgradeModal').classList.contains('open');
    $$('.modal-backdrop').forEach(m => m.classList.remove('open'));
    if (subscriptionWasOpen) {
      (subscriptionReturnFocus?.isConnected && subscriptionReturnFocus.getClientRects().length ? subscriptionReturnFocus : $('#viewTitle'))?.focus({ preventScroll: true });
      subscriptionReturnFocus = null;
    }
  }
  $('#subscriptionPlansBtn')?.addEventListener('click', () => openModal('#upgradeModal'));
  $('#sidebarUpgradeBtn')?.addEventListener('click', () => openModal('#upgradeModal'));
  $('#upgradeModal').addEventListener('click', e => {
    if (e.target.closest('[data-subscription-checkout]')) closeModals();
  });
  $('#upgradeModal').addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const items = [...$('#upgradeModal').querySelectorAll('button:not([disabled]), a[href]')];
    if (!items.length) return;
    if (e.shiftKey && document.activeElement === items[0]) { e.preventDefault(); items.at(-1).focus(); }
    else if (!e.shiftKey && document.activeElement === items.at(-1)) { e.preventDefault(); items[0].focus(); }
  });
  $$('.modal-backdrop').forEach(m => {
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) closeModals(); });
  });
  const logoutIcon = $('#logoutIcon');
  const logoutConfirmModal = $('#logoutConfirmModal');
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const logoutWasOpen = logoutConfirmModal.classList.contains('open');
    closeModals();
    if (logoutWasOpen) logoutIcon.focus();
  });
  logoutIcon.addEventListener('click', () => {
    openModal('#logoutConfirmModal');
    $('#cancelLogoutBtn').focus();
  });
  $('#settingsLogoutBtn')?.addEventListener('click', () => {
    openModal('#logoutConfirmModal');
    $('#cancelLogoutBtn').focus();
  });
  logoutConfirmModal.addEventListener('click', e => {
    if (e.target === logoutConfirmModal || e.target.closest('[data-close]')) logoutIcon.focus();
  });

  /* =========================================================
     06. GENERATOR: TEMPLATE & KONTROL DASAR
     ========================================================= */
  const mockEl = $('#mockup');
  const styleTag = document.createElement('style');
  styleTag.textContent = MOCKUP_CSS;
  document.head.appendChild(styleTag);

  // Type buttons
  $('#typeGrid').innerHTML = Object.entries(TEMPLATES).map(([k, t]) =>
    `<button class="type-btn tw:flex tw:flex-col tw:items-center tw:gap-2 tw:cursor-pointer tw:rounded-xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-1.5 tw:py-2.5 tw:text-xs tw:font-bold tw:text-[var(--ink-2)] tw:[&_svg]:size-[22px] tw:[&_svg]:text-[var(--muted)]" data-type="${k}">${icon(t.icon)}${t.label}</button>`).join('');
  $('#typeGrid').addEventListener('click', async e => {
    const b = e.target.closest('[data-type]');
    if (!b) return;
    state.type = b.dataset.type;
    Stats.bump('mockups');
    syncControls(); renderMockup(true); saveDraft();
  });

  // Swatches
  $('#swatches').innerHTML = COLOR_ROLES.map(({ key, label }) => `
    <div class="swatch-row tw:grid tw:grid-cols-[42px_minmax(0,1fr)_auto] tw:items-center tw:gap-2.5" data-role="${key}">
      <label class="swatch-color tw:relative tw:size-[42px] tw:cursor-pointer tw:overflow-hidden tw:rounded-xl tw:border tw:border-solid tw:border-black/10"><input class="tw:absolute tw:-inset-2 tw:size-[60px] tw:cursor-pointer tw:border-0 tw:p-0 tw:opacity-0" type="color" aria-label="Pilih warna ${label}"></label>
      <div class="swatch-meta tw:min-w-0"><span class="tw:block tw:text-xs tw:font-semibold tw:text-[var(--muted)]">${label}</span><input class="tw:w-full tw:border-0 tw:bg-transparent tw:p-0 tw:font-mono tw:text-sm tw:font-semibold tw:uppercase tw:outline-none" type="text" maxlength="7" spellcheck="false" aria-label="Kode hex ${label}"></div>
      <button class="lock-btn tw:grid tw:size-8 tw:cursor-pointer tw:place-items-center tw:rounded-[9px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:text-[var(--muted)] tw:[&_svg]:size-[15px]" title="Kunci warna saat generate" aria-label="Kunci ${label}"></button>
    </div>`).join('');

  $$('.swatch-row').forEach(row => {
    const key = row.dataset.role;
    const picker = row.querySelector('input[type=color]');
    const hex = row.querySelector('input[type=text]');
    const lock = row.querySelector('.lock-btn');
    picker.addEventListener('input', () => setColor(key, picker.value, 'picker'));
    hex.addEventListener('input', () => {
      const v = Color.normalize(hex.value);
      if (v) setColor(key, v, 'hex');
    });
    hex.addEventListener('blur', () => { hex.value = state.colors[key].toUpperCase(); });
    lock.addEventListener('click', () => {
      state.locks[key] = !state.locks[key];
      syncSwatches(); saveDraft();
    });
  });

  function setColor(key, value, from) {
    state.colors[key] = value;
    syncSwatches(from === 'hex' ? key : null);
    applyColors();
    saveDraft();
  }

  function syncSwatches(skipHexFor) {
    $$('.swatch-row').forEach(row => {
      const key = row.dataset.role, c = state.colors[key];
      row.querySelector('.swatch-color').style.background = c;
      row.querySelector('input[type=color]').value = c;
      if (skipHexFor !== key) row.querySelector('input[type=text]').value = c.toUpperCase();
      const lock = row.querySelector('.lock-btn');
      const locked = !!state.locks[key];
      lock.classList.toggle('locked', locked);
      lock.innerHTML = icon(locked ? 'lock' : 'unlock');
      lock.setAttribute('aria-pressed', locked);
    });
  }

  // Harmony
  $('#harmonySelect').innerHTML = Object.entries(HARMONIES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  $('#harmonySelect').addEventListener('change', e => {
    state.harmony = e.target.value;
    state.colors = generatePalette(state.colors.primary, state.harmony, state.mode, state.colors, { ...state.locks, primary: true });
    Stats.bump('palettes');
    syncSwatches(); applyColors(); saveDraft();
  });

  // Mode
  $('#modeSeg').addEventListener('click', e => {
    const b = e.target.closest('[data-mode]');
    if (!b || b.dataset.mode === state.mode) return;
    state.mode = b.dataset.mode;
    // Regenerate only background & text (respecting locks), adjust brand colors for readability
    const keep = { ...state.locks, primary: true, secondary: true, accent: true };
    state.colors = generatePalette(state.colors.primary, state.harmony, state.mode, state.colors, keep);
    syncControls(); syncSwatches(); applyColors(); saveDraft();
  });

  // Generate
  function doGenerate() {
    const base = state.locks.primary ? state.colors.primary : randomBase();
    state.colors = generatePalette(base, state.harmony, state.mode, state.colors, state.locks);
    Stats.bump('palettes');
    syncSwatches(); applyColors(); saveDraft();
  }
  $('#generateBtn').addEventListener('click', doGenerate);
  document.addEventListener('keydown', e => {
    if (e.code !== 'Space' || location.hash !== '#generator') return;
    if (e.target.isContentEditable || e.target.closest('[contenteditable="true"]')) return;
    if (e.target.closest('input, textarea, select, button') || $('.modal-backdrop.open')) return;
    e.preventDefault();
    doGenerate();
  });

  // Presets
  const presetHtml = PRESETS.map((p, i) => `
    <button class="preset tw:cursor-pointer tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:p-1 tw:transition hover:tw:-translate-y-0.5 hover:tw:border-[var(--primary)]" data-preset="${i}" title="${p.name}">
      <div class="tw:flex tw:h-[26px] tw:overflow-hidden tw:rounded-[7px] tw:[&_i]:flex-1">${COLOR_ROLES.map(r => `<i style="background:${p.colors[r.key]}"></i>`).join('')}</div><span class="tw:mt-[3px] tw:block tw:overflow-hidden tw:text-ellipsis tw:whitespace-nowrap tw:text-center tw:text-[10px] tw:font-bold tw:text-[var(--muted)]">${p.name}</span>
    </button>`).join('');
  $('#presetList').innerHTML = presetHtml;
  $('#quickPresets').innerHTML = PRESETS.map((p, i) => `
    <button type="button" class="workspace-palette" data-preset="${i}" title="Gunakan palet ${escapeHtml(p.name)}">
      <span class="workspace-palette-colors">${COLOR_ROLES.map(r => `<i style="background:${p.colors[r.key]}"></i>`).join('')}</span>
      <span>${escapeHtml(p.name)}</span>
    </button>`).join('');
  function applyPreset(i) {
    const p = PRESETS[i];
    state.colors = { ...p.colors };
    state.mode = Color.isDark(p.colors.background) ? 'dark' : 'light';
    Stats.bump('palettes');
    syncControls(); syncSwatches(); applyColors(); saveDraft();
  }
  $('#presetList').addEventListener('click', e => {
    const b = e.target.closest('[data-preset]');
    if (b) { applyPreset(+b.dataset.preset); toast(`Preset "${PRESETS[b.dataset.preset].name}" diterapkan`); }
  });
  $('#quickPresets').addEventListener('click', e => {
    const b = e.target.closest('[data-preset]');
    if (!b) return;
    startNewDesign();
    applyPreset(+b.dataset.preset);
    preservePendingPalette = true;
    const url = new URL(location.href);
    url.hash = 'generator';
    history.replaceState(history.state, '', url);
    route();
  });

  /* ---------- 07. FORMULIR KEBUTUHAN & ALUR GENERATE ----------
     Rekomendasi palet saat ini memakai aturan lokal; integrasi AI bisa
     mengganti fungsi rekomendasi tanpa mengubah struktur formulir.
  */
  const CATEGORY_FIELDS = {
    commerce: {
      pages: ['Home', 'Product', 'Detail', 'Cart', 'Checkout', 'Profile', 'Dashboard'],
      features: ['Search', 'Filter & kategori', 'Cart & wishlist', 'Pembayaran', 'Login & registrasi', 'Review & rating', 'Promo & kupon', 'Notifikasi']
    },
    productivity: {
      pages: ['Home', 'Workspace', 'Project', 'Task Board', 'Calendar', 'Reports', 'Team', 'Profile', 'Dashboard'],
      features: ['Manajemen tugas', 'Kanban board', 'Kalender', 'Kolaborasi tim', 'Komentar & diskusi', 'Notifikasi', 'Berbagi file', 'Statistik proyek']
    },
    education: {
      pages: ['Home', 'Course Catalog', 'Course Detail', 'Learning', 'Quiz', 'Progress', 'Profile', 'Dashboard'],
      features: ['Pendaftaran kelas', 'Video pembelajaran', 'Kuis & ujian', 'Progres belajar', 'Forum diskusi', 'Sertifikat', 'Notifikasi', 'Pembayaran kelas']
    },
    wellness: {
      pages: ['Home', 'Classes', 'Class Detail', 'Trainers', 'Trainer Profile', 'Membership', 'Free Trial', 'Contact'],
      features: ['Jadwal kelas', 'Pemesanan kelas', 'Profil pelatih', 'Paket keanggotaan', 'Pendaftaran trial', 'Form kontak']
    },
    food: {
      pages: ['Home', 'Menu', 'Detail Menu', 'Cart', 'Checkout', 'Order Tracking', 'Profile', 'Dashboard'],
      features: ['Search menu', 'Filter kategori', 'Keranjang pesanan', 'Pembayaran', 'Pelacakan pesanan', 'Promo & voucher', 'Rating restoran', 'Chat kurir']
    },
    portfolio: {
      pages: ['Home', 'Portfolio', 'Project Detail', 'About', 'Services', 'Contact', 'Blog'],
      features: ['Galeri proyek', 'Filter karya', 'Studi kasus', 'Form kontak', 'Booking konsultasi', 'Unduh CV', 'Tautan sosial', 'Artikel blog']
    },
    content: {
      pages: ['Home', 'Feed', 'Post Detail', 'Explore', 'Create Post', 'Messages', 'Notifications', 'Profile', 'Dashboard'],
      features: ['Buat postingan', 'Like & komentar', 'Follow pengguna', 'Search konten', 'Pesan langsung', 'Notifikasi', 'Upload media', 'Moderasi konten']
    }
  };
  // Fitur hanya ditawarkan ketika salah satu halaman pendukungnya dipilih.
  const FEATURE_PAGES = {
    commerce: {
      'Search': ['Product'], 'Filter & kategori': ['Product'], 'Cart & wishlist': ['Product', 'Detail', 'Cart'],
      'Pembayaran': ['Checkout'], 'Login & registrasi': ['Profile'], 'Review & rating': ['Detail'],
      'Promo & kupon': ['Home', 'Product', 'Checkout'], 'Notifikasi': ['Dashboard', 'Profile']
    },
    productivity: {
      'Manajemen tugas': ['Task Board', 'Project'], 'Kanban board': ['Task Board'], 'Kalender': ['Calendar'],
      'Kolaborasi tim': ['Team', 'Project'], 'Komentar & diskusi': ['Project', 'Task Board', 'Team'],
      'Notifikasi': ['Dashboard', 'Calendar'], 'Berbagi file': ['Project', 'Task Board'],
      'Statistik proyek': ['Reports', 'Dashboard']
    },
    education: {
      'Pendaftaran kelas': ['Course Catalog', 'Course Detail'], 'Video pembelajaran': ['Learning'],
      'Kuis & ujian': ['Quiz'], 'Progres belajar': ['Progress', 'Dashboard'], 'Forum diskusi': ['Course Detail', 'Learning'],
      'Sertifikat': ['Progress', 'Profile'], 'Notifikasi': ['Dashboard', 'Profile'], 'Pembayaran kelas': ['Course Detail']
    },
    wellness: {
      'Jadwal kelas': ['Classes'], 'Pemesanan kelas': ['Classes', 'Class Detail'],
      'Profil pelatih': ['Trainers', 'Trainer Profile'], 'Paket keanggotaan': ['Membership'],
      'Pendaftaran trial': ['Free Trial'], 'Form kontak': ['Contact']
    },
    food: {
      'Search menu': ['Menu'], 'Filter kategori': ['Menu'], 'Keranjang pesanan': ['Cart'], 'Pembayaran': ['Checkout'],
      'Pelacakan pesanan': ['Order Tracking'], 'Promo & voucher': ['Home', 'Menu', 'Checkout'],
      'Rating restoran': ['Detail Menu', 'Profile'], 'Chat kurir': ['Order Tracking']
    },
    portfolio: {
      'Galeri proyek': ['Portfolio'], 'Filter karya': ['Portfolio'], 'Studi kasus': ['Project Detail'],
      'Form kontak': ['Contact'], 'Booking konsultasi': ['Services', 'Contact'], 'Unduh CV': ['About'],
      'Tautan sosial': ['Home', 'About', 'Contact'], 'Artikel blog': ['Blog']
    },
    content: {
      'Buat postingan': ['Create Post'], 'Like & komentar': ['Post Detail', 'Feed'], 'Follow pengguna': ['Profile', 'Post Detail'],
      'Search konten': ['Explore'], 'Pesan langsung': ['Messages'], 'Notifikasi': ['Notifications', 'Dashboard'],
      'Upload media': ['Create Post'], 'Moderasi konten': ['Dashboard']
    }
  };
  let generatorMode = null;
  let customPageChoices = [];
  const defaultRecommendMarkup = $('#recommendBtn').innerHTML;
  function featuresForPages(category, pages) {
    const config = CATEGORY_FIELDS[category] || CATEGORY_FIELDS.commerce;
    const mapping = FEATURE_PAGES[category] || {};
    if (pages.some(page => !config.pages.includes(page))) return config.features;
    return config.features.filter(feature => {
      const supportedPages = mapping[feature];
      return !supportedPages || supportedPages.some(page => pages.includes(page));
    });
  }
  function renderCategoryOptions(category, selectedPages = [], selectedFeatures = []) {
    updatePagePolicy();
    if (!category || !CATEGORY_FIELDS[category]) {
      $('#pageOptions').innerHTML = '';
      $('#featureOptions').innerHTML = '';
      $('#pageOptionsPrompt').hidden = false;
      $('#featureOptionsPrompt').hidden = false;
      $('#customPageBuilder').hidden = true;
      return;
    }
    const config = CATEGORY_FIELDS[category];
    $('#pageOptionsPrompt').hidden = true;
    $('#customPageBuilder').hidden = false;
    const selectedCustomPages = selectedPages.filter(page => !config.pages.includes(page));
    customPageChoices = [...new Map([...customPageChoices, ...selectedCustomPages].map(page => [page.toLocaleLowerCase(), page])).values()];
    const pages = selectedPages;
    const availableFeatures = featuresForPages(category, pages);
    const presetOptions = config.pages.map(page => `<label><input type="checkbox" value="${escapeHtml(page)}" ${pages.includes(page) ? 'checked' : ''}> ${escapeHtml(page)}</label>`).join('');
    const customOptions = customPageChoices.map(page => `<div class="custom-page-option"><label><input type="checkbox" value="${escapeHtml(page)}" ${pages.includes(page) ? 'checked' : ''}> ${escapeHtml(page)}</label><button class="custom-page-remove" type="button" data-remove-custom-page="${escapeHtml(page)}" aria-label="Hapus halaman ${escapeHtml(page)}" title="Hapus halaman">×</button></div>`).join('');
    $('#pageOptions').innerHTML = presetOptions + customOptions;
    $('#featureOptions').innerHTML = availableFeatures.map(feature => `<label><input type="checkbox" value="${escapeHtml(feature)}" ${selectedFeatures.includes(feature) ? 'checked' : ''}> ${escapeHtml(feature)}</label>`).join('');
    $('#featureOptionsPrompt').hidden = availableFeatures.length > 0;
    $('#customPageMessage').textContent = '';
  }
  let appBrief = {};
  $('#appNameInput').value = '';
  $('#appCategory').value = appBrief.category || '';
  $('#appStyle').value = appBrief.style || '';
  $('#siteStructure').value = appBrief.site_structure || 'multi_page';
  function updatePagePolicy() {
    const hint = $('#pagePolicyHint');
    if (hint) {
      hint.hidden = generatorMode === 'template';
      hint.textContent = 'Paket aktif mendukung maksimal ' + maxAiPages() + ' halaman atau bagian per generate.';
    }
    if ($('#customPagePolicyHint')) $('#customPagePolicyHint').hidden = generatorMode === 'template';
  }
  updatePagePolicy();
  function updateStructureLabels() {
    $('#pageOptionsLegend').textContent = $('#siteStructure').value === 'single_page' ? 'Bagian yang dibutuhkan' : 'Halaman yang dibutuhkan';
  }
  updateStructureLabels();
  $('#siteStructure').addEventListener('change', () => {
    updateStructureLabels();
    $('#siteStructureHint').textContent = $('#siteStructure').value === 'single_page'
      ? 'Semua bagian tampil memanjang; navigasi menggulir ke bagian yang dipilih.'
      : 'Setiap halaman dibuka terpisah melalui navigasi.';
    saveDraft();
  });
  renderCategoryOptions($('#appCategory').value, appBrief.pages || [], appBrief.features || []);
  const templateDescriptions = {
    landing: 'Landing page bisnis dengan hero foto, bukti sosial, fitur, dan paket harga.',
    ecommerce: 'Toko online dengan kampanye koleksi, kategori, katalog, dan promo.',
    portfolio: 'Portofolio visual untuk menampilkan karya, layanan, dan profil.',
    blog: 'Majalah digital dengan artikel utama, kategori, dan newsletter.',
    saas: 'Dashboard aplikasi dengan metrik, grafik, dan tabel aktivitas.',
    cafe: 'Situs kafe dengan foto suasana, menu unggulan, dan ajakan reservasi.',
    course: 'Katalog kursus dengan kelas unggulan, mentor, dan informasi belajar.',
    academy: 'Situs akademi bergaya editorial dengan hero foto, program, dan kisah alumni.',
    classroom: 'Situs kelas interaktif dengan foto ruang belajar, pilihan kelas, dan testimoni.',
    library: 'Situs perpustakaan digital dengan cerita editorial dan koleksi pilihan.',
    travel: 'Situs perjalanan dengan foto destinasi, paket wisata, dan inspirasi liburan.',
    beauty: 'Etalase skincare dengan rutinitas perawatan, pilihan produk, dan panduan kulit.',
    architecture: 'Portofolio studio arsitektur dengan proyek, layanan desain, dan profil studio.',
    restaurant: 'Situs restoran dengan menu, cerita dapur, reservasi, dan informasi lokasi.',
    wellness: 'Studio wellness dengan katalog kelas, jadwal, instruktur, dan paket keanggotaan.',
    event: 'Situs acara dengan agenda, pembicara, tiket, dan informasi kunjungan.',
    hotel: 'Situs penginapan dengan pilihan kamar, fasilitas, penawaran, dan reservasi.',
    kindergarten: 'Situs TK ceria dengan program belajar, kegiatan, guru, dan info pendaftaran.',
    fitness: 'Template gym lengkap dengan jadwal kelas, profil pelatih, membership, dan pendaftaran trial.',
    saltbox: 'Template blog resep dengan indeks resep, meal planner, kelas memasak, dan ilustrasi kuliner.',
    aurelia_finch: 'Situs penulis dengan profil, katalog buku, acara, dan informasi kontak.',
    discover: 'Situs bisnis dan kursus online dengan katalog pembelajaran, kontak, dan kebijakan privasi.',
    lexa: 'Situs layanan penerjemahan dan lokalisasi dengan bahasa, industri, layanan, serta formulir penawaran.',
    mend: 'Situs klinik fisioterapi dengan peta area tubuh, informasi kondisi, latihan, tim terapis, harga, dan pemesanan.',
    pendoporasa: 'Situs restoran Nusantara dengan menu, pemesanan daring, reservasi, tim koki, dan ulasan.',
    hollr: 'Situs studio kreatif untuk menampilkan layanan, karya, program, dan jurnal.',
    velora: 'Toko online pilihan untuk pakaian, aksesori kulit, jam tangan, dan perlengkapan rumah.',
    sehatprima: 'Situs klinik dan pusat medis terpadu dengan layanan, spesialis, dokter, serta janji temu.',
    lantera: 'Situs berita lokal bergaya koran editorial dengan liputan wilayah, pemerintahan, dan berita terbaru.',
    maribertemu: 'Portofolio arsitektur dan desain ruang dengan galeri karya, studi proyek, profil studio, dan kontak.',
    smacendikia: 'Situs sekolah menengah atas dengan informasi program, berita, agenda, galeri, dan pendaftaran.'
  };
  const templateCategories = {
    landing: 'Bisnis', ecommerce: 'Toko online', portfolio: 'Portofolio', blog: 'Konten', saas: 'Aplikasi',
    cafe: 'Makanan & minuman', restaurant: 'Makanan & minuman', beauty: 'Toko online', hotel: 'Penginapan',
    course: 'Pendidikan', academy: 'Pendidikan', classroom: 'Pendidikan', library: 'Pendidikan',
    travel: 'Travel', architecture: 'Portofolio', maribertemu: 'Portofolio', smacendikia: 'Pendidikan', wellness: 'Kesehatan', fitness: 'Kesehatan', mend: 'Kesehatan', sehatprima: 'Kesehatan', lantera: 'Konten', pendoporasa: 'Makanan & minuman', hollr: 'Portofolio', velora: 'Toko online', saltbox: 'Makanan & minuman', aurelia_finch: 'Konten', discover: 'Pendidikan', lexa: 'Bisnis', event: 'Acara', kindergarten: 'Pendidikan'
  };
  const templateFilterOptions = ['Semua', ...new Set(Object.values(templateCategories))];
  $('#templateFilterList').innerHTML = templateFilterOptions.map((category, index) => `<button class="template-filter${index === 0 ? ' is-active' : ''}" type="button" data-template-filter="${escapeHtml(category)}" aria-pressed="${index === 0}">${escapeHtml(category)}</button>`).join('');
  const templateBriefDefaults = {
    landing: ['productivity', 'modern'], ecommerce: ['commerce', 'modern'], blog: ['content', 'elegant'],
    portfolio: ['portfolio', 'minimal'], saas: ['productivity', 'modern'], cafe: ['food', 'natural'],
    course: ['education', 'modern'], academy: ['education', 'elegant'], classroom: ['education', 'playful'],
    library: ['education', 'elegant'], travel: ['content', 'natural'], beauty: ['commerce', 'elegant'],
    architecture: ['portfolio', 'minimal'], restaurant: ['food', 'natural'], wellness: ['education', 'natural'],
    event: ['content', 'playful'], hotel: ['commerce', 'elegant'], kindergarten: ['education', 'playful'],
    fitness: ['wellness', 'modern'], mend: ['wellness', 'natural'], sehatprima: ['wellness', 'modern'], lantera: ['content', 'elegant'], maribertemu: ['portfolio', 'minimal'], smacendikia: ['education', 'modern'], hollr: ['portfolio', 'elegant'], velora: ['commerce', 'modern'], saltbox: ['food', 'natural'], aurelia_finch: ['content', 'elegant'], discover: ['education', 'modern'], lexa: ['content', 'modern'], pendoporasa: ['food', 'natural']
  };
  const templateGoodFor = {
    landing: 'Usaha kecil, layanan profesional, dan bisnis yang ingin memperkenalkan produk.',
    ecommerce: 'Toko online yang menampilkan katalog, promosi, dan produk unggulan.',
    portfolio: 'Desainer, fotografer, dan profesional yang ingin memamerkan karya.',
    blog: 'Penulis dan penerbit yang rutin membagikan artikel atau cerita.',
    saas: 'Produk digital dan tim yang membutuhkan tampilan aplikasi.',
    cafe: 'Kafe dan kedai yang ingin menampilkan menu serta suasana tempat.',
    course: 'Pengajar dan penyedia kursus yang menawarkan kelas daring.',
    academy: 'Lembaga pendidikan yang ingin memperkenalkan program dan pengajarnya.',
    classroom: 'Pengelola kelas belajar yang membutuhkan informasi kelas dan jadwal.',
    library: 'Perpustakaan atau komunitas yang ingin menampilkan koleksi dan program.',
    travel: 'Penyedia wisata yang menawarkan destinasi dan paket perjalanan.',
    beauty: 'Merek perawatan diri yang menampilkan produk dan panduan penggunaan.',
    architecture: 'Studio arsitektur dan desainer interior yang memamerkan proyek.',
    restaurant: 'Restoran yang ingin menampilkan menu, lokasi, dan informasi reservasi.',
    wellness: 'Studio kebugaran dan kesehatan yang menawarkan kelas serta keanggotaan.',
    event: 'Penyelenggara acara yang membagikan agenda, pembicara, dan tiket.',
    hotel: 'Hotel dan penginapan yang menampilkan kamar, fasilitas, serta reservasi.',
    kindergarten: 'Taman kanak-kanak yang memperkenalkan program, kegiatan, dan guru.',
    fitness: 'Tempat kebugaran yang menawarkan kelas, pelatih, dan paket keanggotaan.',
    saltbox: 'Penulis resep, kelas memasak, dan usaha kuliner rumahan.',
    aurelia_finch: 'Penulis, novelis, dan kreator yang ingin menampilkan buku serta acara.',
    discover: 'Penyedia kursus yang ingin menampilkan program dan informasi pendaftaran.',
    lexa: 'Biro penerjemahan dan penyedia jasa bahasa untuk bisnis atau organisasi.',
    mend: 'Orang yang mengalami nyeri atau cedera, atlet, serta pasien yang membutuhkan fisioterapi dan pemulihan gerak.',
    pendoporasa: 'Restoran dan usaha kuliner Nusantara yang ingin menampilkan hidangan, layanan, dan reservasi.',
    hollr: 'Studio kreatif, konsultan merek, dan agensi desain yang ingin menampilkan karya serta layanan.',
    velora: 'Toko fesyen, aksesori, jam tangan, dan perlengkapan rumah yang ingin menampilkan produk pilihan.',
    sehatprima: 'Klinik, rumah sakit, dan pusat medis yang ingin menampilkan spesialis, layanan, dan fasilitas.',
    lantera: 'Media lokal yang ingin menyajikan berita kota, aktivitas pemerintahan, wilayah, dan kiriman warga.',
    maribertemu: 'Studio arsitektur, arsitek, dan desainer ruang yang ingin menampilkan portofolio serta studi proyek.',
    smacendikia: 'SMA dan lembaga pendidikan yang ingin memperkenalkan program belajar, guru, kegiatan, dan penerimaan siswa.'
  };
  $('#templateChoiceGrid').innerHTML = Object.entries(TEMPLATES).map(([key, template], index) => `
    <article class="template-choice-card" data-template-key="${escapeHtml(key)}" data-template-category="${escapeHtml(templateCategories[key] || 'Bisnis')}">
      <div class="template-choice-preview" aria-label="Pratinjau situs ${escapeHtml(templateCatalogName(key))}"><div class="template-browser-bar"><i></i><i></i><i></i><span>${escapeHtml((template.url || 'contoh').split('/')[0])}.id</span></div><div class="template-preview-viewport" inert></div><div class="template-preview-actions"><button type="button" data-view-template="${escapeHtml(key)}">Lihat</button><button type="button" data-use-template="${escapeHtml(key)}" data-template-preset="${index % PRESETS.length}">Gunakan</button></div><div class="template-info-inline" id="template-detail-${escapeHtml(key)}" data-template-info-panel hidden><strong>Cocok untuk</strong><p>${escapeHtml(templateGoodFor[key] || 'Usaha atau organisasi yang membutuhkan situs web yang mudah disesuaikan.')}</p><strong>Deskripsi</strong><p>${escapeHtml(templateDescriptions[key] || 'Tampilan situs yang siap disesuaikan dengan kebutuhan Anda.')}</p></div></div>
      <div class="template-choice-copy"><div class="template-choice-title"><strong>${escapeHtml(templateCatalogName(key))}</strong><span>${escapeHtml(templateCategories[key] || 'Bisnis')}</span></div><button type="button" class="template-info-button" data-info-template="${escapeHtml(key)}" aria-controls="template-detail-${escapeHtml(key)}" aria-expanded="false">Lihat Detail</button></div>
    </article>`).join('');
  const renderTemplateChoicePreview = (card, index) => {
    if (card.dataset.previewRendered === 'true') return;
    card.dataset.previewRendered = 'true';
    const key = card.dataset.templateKey;
    const template = TEMPLATES[key];
    const previewState = defaultState();
    previewState.brand = template.label;
    previewState.colors = { ...(template.colors || PRESETS[index % PRESETS.length].colors) };
    const preview = card.querySelector('.template-preview-viewport');
    // Thumbnail frames must not navigate to a fragment. Native fragment navigation
    // can scroll the containing dashboard to the frame as it finishes loading.
    const thumbnail = document.createElement('template');
    thumbnail.innerHTML = `<div class="mk mk-template-flat template-preview-page" style="${mockupVars(previewState)}">${template.render(template.label, previewState)}</div>`;
    thumbnail.content.querySelectorAll('iframe').forEach(frame => {
      const url = new URL(frame.getAttribute('src'), location.href);
      url.hash = '';
      frame.setAttribute('src', url.href);
      frame.tabIndex = -1;
    });
    preview.replaceChildren(thumbnail.content);
    const updatePreviewScroll = () => {
      const page = preview.querySelector('.template-preview-page');
      if (!page || !preview.clientHeight) return;
      const previewScale = Math.min(.6, Math.max(.2, (preview.clientWidth - 20) / 1200));
      const visibleHeight = preview.clientHeight / previewScale;
      page.style.setProperty('--preview-scroll-end', `-${Math.max(0, page.scrollHeight - visibleHeight)}px`);
      page.style.setProperty('--preview-scale', previewScale);
    };
    const previewFrame = preview.querySelector('iframe[data-bundled-template]');
    if (previewFrame) {
      previewFrame.loading = previewFrame.dataset.bundledTemplate === 'pendoporasa-preview' ? 'eager' : 'lazy';
      previewFrame.addEventListener('load', () => {
        const doc = previewFrame.contentDocument;
        if (!doc) return;
        requestAnimationFrame(() => requestAnimationFrame(() => {
          const height = Math.max(doc.documentElement?.scrollHeight || 0, doc.body?.scrollHeight || 0);
          if (height) previewFrame.style.height = `${height}px`;
          updatePreviewScroll();
        }));
      }, { once: true });
    }
    new ResizeObserver(updatePreviewScroll).observe(preview);
    requestAnimationFrame(updatePreviewScroll);
  };
  const templatePreviewObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const card = entry.target.closest('.template-choice-card');
        const index = [...$('#templateChoiceGrid').children].indexOf(card);
        if (card && index >= 0) renderTemplateChoicePreview(card, index);
        templatePreviewObserver.unobserve(entry.target);
      }), { rootMargin: '500px 0px' })
    : null;
  $$('#templateChoiceGrid .template-choice-card').forEach((card, index) => {
    const preview = card.querySelector('.template-preview-viewport');
    if (templatePreviewObserver) templatePreviewObserver.observe(preview);
    else renderTemplateChoicePreview(card, index);
  });
  let activeTemplateFilter = 'Semua';
  const filterTemplates = () => {
    const query = $('#templateSearchInput').value.trim().toLocaleLowerCase('id');
    let visibleCount = 0;
    $$('#templateChoiceGrid .template-choice-card').forEach(card => {
      const searchable = `${card.textContent} ${card.dataset.templateKey} ${TEMPLATES[card.dataset.templateKey]?.label || ''}`.toLocaleLowerCase('id');
      const visible = (activeTemplateFilter === 'Semua' || card.dataset.templateCategory === activeTemplateFilter) && searchable.includes(query);
      card.hidden = !visible;
      if (visible) visibleCount++;
    });
    $('#templateResultCount').textContent = `${visibleCount} pilihan`;
  };
  $('#templateFilterList').addEventListener('click', event => {
    const button = event.target.closest('[data-template-filter]');
    if (!button) return;
    activeTemplateFilter = button.dataset.templateFilter;
    $$('#templateFilterList .template-filter').forEach(item => {
      const selected = item === button;
      item.classList.toggle('is-active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    filterTemplates();
  });
  $('#templateSearchInput').addEventListener('input', filterTemplates);
  filterTemplates();
  $('#appNameInput').addEventListener('input', saveDraft);
  $('#appStyle').addEventListener('change', saveDraft);
  // Only used at explicit entry points. Editing, autosave and history keep their own scroll.
  let releaseTemplateEntryGuard = null;
  function resetTemplateEntryScroll(preview = null) {
    releaseTemplateEntryGuard?.();
    const top = { top: 0, left: 0, behavior: 'instant' };
    const panel = $('.gen-panel');
    const frame = preview?.querySelector('iframe');
    if (frame) {
      const nodes = [document.documentElement, panel].filter(Boolean);
      const anchors = nodes.map(node => [node, node.style.overflowAnchor]);
      nodes.forEach(node => { node.style.overflowAnchor = 'none'; });
      let interacted = false, timer;
      const cancelReset = () => { interacted = true; };
      const events = ['pointerdown', 'wheel', 'touchstart', 'keydown'];
      events.forEach(type => window.addEventListener(type, cancelReset, { passive: true, capture: true }));
      const release = () => {
        clearTimeout(timer);
        frame.removeEventListener('load', finish);
        events.forEach(type => window.removeEventListener(type, cancelReset, true));
        anchors.forEach(([node, value]) => { node.style.overflowAnchor = value; });
        if (releaseTemplateEntryGuard === release) releaseTemplateEntryGuard = null;
      };
      const finish = () => requestAnimationFrame(() => requestAnimationFrame(() => {
        if (releaseTemplateEntryGuard !== release) return;
        if (!interacted && frame.isConnected && document.activeElement !== frame) {
          frame.contentWindow?.scrollTo(top);
          panel?.scrollTo(top);
          window.scrollTo(top);
        }
        release();
      }));
      releaseTemplateEntryGuard = release;
      frame.addEventListener('load', finish, { once: true });
      timer = setTimeout(release, 10000);
      if (frame.contentDocument?.readyState === 'complete' && frame.contentDocument.URL !== 'about:blank') finish();
    }
    panel?.scrollTo(top);
    window.scrollTo(top);
    if (preview) resetNewPreviewFrame(preview);
  }
  function resetNewPreviewFrame(container) {
    const frame = container.querySelector('iframe');
    if (!frame) return;
    let interacted = false;
    const events = ['pointerdown', 'wheel', 'keydown'];
    const cancel = () => { interacted = true; };
    events.forEach(type => container.addEventListener(type, cancel, { passive: true }));
    const cleanup = () => events.forEach(type => container.removeEventListener(type, cancel));
    const reset = () => {
      if (interacted || !frame.isConnected || document.activeElement === frame) return;
      try { frame.contentWindow?.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch {}
    };
    frame.addEventListener('load', () => { reset(); cleanup(); }, { once: true });
    // A cached frame may already have finished loading.
    if (frame.contentDocument?.readyState === 'complete') reset();
  }
  $('#methodSection').addEventListener('click', event => {
    const choice = event.target.closest('[data-generation-mode]');
    if (!choice) return;
    generatorMode = choice.dataset.generationMode;
    state.templatePending = false;
    configureSelection(() => setFlowStep('form'));
    if (generatorMode === 'template') resetTemplateEntryScroll();
    saveDraft();
  });
  const pendingGenerationMode = Store.get('uig_pending_generation_mode', null);
  if (location.hash === '#generator' && ['template', 'ai'].includes(pendingGenerationMode)) {
    Store.remove('uig_pending_generation_mode');
  }
  $('#backToMethodBtn').addEventListener('click', () => { generatorMode = null; setFlowStep('form'); });
  $('#backToMethodFromBriefBtn').addEventListener('click', () => {
    if (state.templatePending) {
      state.templatePending = false;
      generatorMode = 'template';
      setFlowStep('form');
      resetTemplateEntryScroll();
      saveDraft();
      return;
    }
    generatorMode = null;
    setFlowStep('form');
  });
  $('#chooseAnotherTemplateBtn').addEventListener('click', () => {
    if (!state.templateReady) return;
    generatorMode = 'template';
    openProjectControls(() => setFlowStep('form'));
    resetTemplateEntryScroll();
  });
  $('#editTemplateSettingsBtn').addEventListener('click', () => {
    if (!state.templateReady) return;
    generatorMode = 'template';
    state.templatePending = true;
    $('#appNameInput').value = state.brand || '';
    const application = state.application || {};
    appBrief = { ...application, name: state.brand, generationMode: 'template', templateKey: state.selectedTemplateKey || state.type };
    renderCategoryOptions(application.category || $('#appCategory').value, state.templatePages || application.pages || [], application.features || []);
    openProjectControls(() => { setFlowStep('form'); saveDraft(); });
  });
  $('#templateChoiceGrid').addEventListener('click', event => {
    const infoButton = event.target.closest('[data-info-template]');
    if (infoButton) {
      const card = infoButton.closest('.template-choice-card');
      const panel = card?.querySelector('[data-template-info-panel]');
      const willOpen = Boolean(panel?.hidden);
      $$('#templateChoiceGrid .template-choice-card').forEach(item => {
        const info = item.querySelector('[data-info-template]');
        const details = item.querySelector('[data-template-info-panel]');
        if (details) details.hidden = true;
        if (info) { info.setAttribute('aria-expanded', 'false'); info.textContent = 'Lihat Detail'; }
      });
      if (willOpen && panel) {
        panel.hidden = false;
        infoButton.setAttribute('aria-expanded', 'true');
        infoButton.textContent = 'Sembunyikan Detail';
      }
      return;
    }
    const viewButton = event.target.closest('[data-view-template]');
    if (viewButton) {
      openTemplatePreview(viewButton.dataset.viewTemplate);
      return;
    }
    const button = event.target.closest('[data-use-template]');
    if (!button) return;
    const type = button.dataset.useTemplate;
    if (!TEMPLATES[type]) return;
    if (state.templateReady && type === (state.selectedTemplateKey || state.type)) {
      $('#editTemplateSettingsBtn').click();
      return;
    }
    // Keep the previous design and its draft when starting a different template.
    if (state.templateReady || editingId) {
      resetDraftContext();
    }
    state = defaultState();
    state.type = type;
    state.selectedTemplateKey = type;
    state.colors = { ...(TEMPLATES[type].colors || PRESETS[Number(button.dataset.templatePreset) || 0].colors) };
    // The project name is entered in the next step.
    state.brand = '';
    state.templateReady = false;
    state.templatePending = true;
    state.templatePages = [...(TEMPLATES[type].pages || ['Home'])];
    state.currentPage = state.templatePages[0];
    state.customPages = {};
    state.customHtml = null;
    editingId = null;
    generatorMode = 'template';
    const [category, style] = templateBriefDefaults[type] || ['commerce', 'modern'];
    $('#appNameInput').value = state.brand;
    $('#appCategory').value = category;
    $('#appStyle').value = style;
    customPageChoices = [];
    renderCategoryOptions(category, state.templatePages, []);
    appBrief = { name: state.brand, category, style, generationMode: 'template', templateKey: type, pages: [...state.templatePages], features: [] };
    syncLogoPreview(); syncControls(); syncSwatches();
    configureSelection(() => setFlowStep('form'));
    resetTemplateEntryScroll();
    saveDraft();
    toast(`${templateCatalogName(type)} dipilih. Beri nama proyek untuk melanjutkan.`);
  });

  function openTemplatePreview(key) {
    const template = TEMPLATES[key];
    if (!template) return;
    document.querySelector('.template-dialog-backdrop')?.remove();
    const dialog = document.createElement('div');
    dialog.className = 'modal-backdrop open template-dialog-backdrop is-preview';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', `Pratinjau ${templateCatalogName(key)}`);
    const body = template.bundle
      ? `<iframe class="template-full-frame" title="Pratinjau ${escapeHtml(templateCatalogName(key))}" src="${escapeHtml(bundledTemplateUrl(template, template.pages?.[0] || 'Home'))}"></iframe>`
      : `<div class="template-full-canvas"><div class="mk mk-template-flat" style="${mockupVars({ ...defaultState(), brand: template.label, colors: { ...(template.colors || PRESETS[0].colors) } })}">${template.render(template.label, { ...defaultState(), brand: template.label, colors: { ...(template.colors || PRESETS[0].colors) } })}</div></div>`;
    dialog.innerHTML = `<section class="template-dialog-panel"><header class="template-dialog-head"><strong>Pratinjau ${escapeHtml(templateCatalogName(key))}</strong><button type="button" data-template-dialog-close aria-label="Tutup">×</button></header>${body}</section>`;
    document.body.append(dialog);
    resetNewPreviewFrame(dialog);
    dialog.addEventListener('click', event => {
      if (event.target === dialog || event.target.closest('[data-template-dialog-close]')) dialog.remove();
    });
    dialog.addEventListener('keydown', event => {
      if (event.key === 'Escape') dialog.remove();
    });
    dialog.querySelector('[data-template-dialog-close]').focus({ preventScroll: true });
  }
  $('#appCategory').addEventListener('change', e => { customPageChoices = []; renderCategoryOptions(e.target.value); saveDraft(); });
  $('#addCustomPageBtn').addEventListener('click', () => {
    const input = $('#customPageInput');
    const message = $('#customPageMessage');
    const name = input.value.trim();
    if (!name) { message.textContent = 'Tulis nama halaman terlebih dahulu.'; input.focus(); return; }
    const category = $('#appCategory').value;
    if (!category || !CATEGORY_FIELDS[category]) { message.textContent = 'Pilih kategori aplikasi terlebih dahulu.'; return; }
    const key = name.toLocaleLowerCase();
    const existing = [...CATEGORY_FIELDS[category].pages, ...customPageChoices].find(page => page.toLocaleLowerCase() === key);
    const selectedPages = $$('#pageOptions input:checked').map(item => item.value);
    if (existing) {
      if (!selectedPages.includes(existing) && selectedPages.length >= pageSelectionLimit()) { message.textContent = 'Maksimal ' + pageSelectionLimit() + ' halaman untuk paket aktif. Hapus pilihan lain untuk menambah halaman.'; return; }
      if (!selectedPages.includes(existing)) selectedPages.push(existing);
      renderCategoryOptions(category, selectedPages, $$('#featureOptions input:checked').map(item => item.value));
      saveDraft();
      input.value = '';
      return;
    }
    if (selectedPages.length >= pageSelectionLimit()) { message.textContent = 'Maksimal ' + pageSelectionLimit() + ' halaman untuk paket aktif. Hapus pilihan lain untuk menambah halaman.'; return; }
    customPageChoices.push(name);
    selectedPages.push(name);
    renderCategoryOptions(category, selectedPages, $$('#featureOptions input:checked').map(item => item.value));
    input.value = '';
    input.focus();
    saveDraft();
  });
  $('#customPageInput').addEventListener('keydown', event => {
    if (event.key === 'Enter') { event.preventDefault(); $('#addCustomPageBtn').click(); }
  });
  $('#pageOptions').addEventListener('click', event => {
    const removeButton = event.target.closest('[data-remove-custom-page]');
    if (!removeButton) return;
    const category = $('#appCategory').value;
    const removedPage = removeButton.dataset.removeCustomPage;
    customPageChoices = customPageChoices.filter(page => page !== removedPage);
    const pages = $$('#pageOptions input:checked').map(input => input.value).filter(page => page !== removedPage);
    const features = $$('#featureOptions input:checked').map(input => input.value);
    renderCategoryOptions(category, pages, features);
    saveDraft();
  });
  $('#pageOptions').addEventListener('change', event => {
    const category = $('#appCategory').value;
    let pages = $$('#pageOptions input:checked').map(input => input.value);
    const exceededPageLimit = pages.length > pageSelectionLimit();
    if (exceededPageLimit) {
      const changedInput = event.target;
      if (changedInput.matches('input[type="checkbox"]')) changedInput.checked = false;
      pages = $$('#pageOptions input:checked').map(input => input.value);
    }
    const selectedFeatures = $$('#featureOptions input:checked').map(input => input.value);
    renderCategoryOptions(category, pages, selectedFeatures);
    if (exceededPageLimit) $('#customPageMessage').textContent = 'Maksimal ' + pageSelectionLimit() + ' halaman untuk paket aktif.';
    saveDraft();
  });
  $('#featureOptions').addEventListener('change', saveDraft);
  const isAiGeneratedProject = () => !state.templateReady
    && state.application?.generationMode !== 'template'
    && Boolean(state.application?.generationMode === 'ai' || state.application?.aiMockup);
  function setFlowStep(step) {
    const mockupEstimate = $('#aiMockupCreditEstimate');
    if (mockupEstimate) {
      mockupEstimate.hidden = generatorMode !== 'ai';
      if (!mockupEstimate.hidden) {
        mockupEstimate.textContent = 'Menggunakan 1 kuota mockup jika berhasil.';
      }
    }
    targetPicker?.reset();
    const wasEditing = $('#generatorFlow').classList.contains('stage-edit');
    resetAiElementReview();
    $('#generatorFlow').className = `gen stage-${step}`;
    const aiMockup = state.application?.aiMockup;
    const finalPreview = step === 'finished' || (step === 'mockup' && (state.templateReady ||
      (isAiGeneratedProject() && aiMockup?.pages?.length && aiMockup.generationComplete !== false && !aiMockup.isGenerating)));
    $('#generatorFlow').classList.toggle('is-final-preview', Boolean(finalPreview));
    if (step === 'edit' && (state.templateReady || isAiGeneratedProject()) && !editorHistory.current) {
      editorHistory.start(editorDesign(), state.currentPage);
    }
    updateEditorHistoryControls();
    renderPageSwitcher();
    const panel = $('.gen-panel');
    if (panel) panel.scrollTop = 0;
    const formStep = step === 'form';
    const templateConfigStep = formStep && generatorMode === 'template' && Boolean(state.templatePending);
    $('#viewSub').textContent = generatorMode === 'template'
      ? (step === 'form' ? (templateConfigStep ? 'Beri nama proyek, lalu lanjutkan ke pratinjau.' : 'Sesuaikan nama dan kebutuhan dasar. Tata letak mengikuti template pilihan Anda.') : ['mockup', 'edit', 'finished'].includes(step) ? 'Template siap disesuaikan langsung di pratinjau.' : 'Pilih warna dan tinjau template sebelum digunakan.')
      : GENERATOR_STEP_COPY[step] || VIEWS.generator[1];
    const previewStep = ['mockup', 'edit', 'finished'].includes(step);
    $('#targetPicker').hidden = true;
    $('.editor-workspace-heading').hidden = step !== 'edit';
    $('#workspaceProjectName').textContent = state.brand || 'Proyek';
    $('#workspaceSaveStatus').textContent = activeRecord?.dirty ? 'Menyimpan perubahan…' : 'Perubahan tersimpan';
    $('#menuBtn').hidden = false;
    if (previewStep) setSidebarCollapsed(true);
    const choosingMethod = formStep && !generatorMode;
    $('.main').classList.toggle('generator-intro', choosingMethod);
    $('#flowSteps').hidden = choosingMethod || Boolean(finalPreview);
    quotaEl.hidden = choosingMethod || generatorMode === 'template' || state.templateReady || state.templatePending;
    $('#methodSection').hidden = !choosingMethod;
    $('#templateSection').hidden = !formStep || generatorMode !== 'template' || templateConfigStep;
    $('#briefSection').hidden = !formStep || (generatorMode !== 'ai' && !templateConfigStep);
    $('#briefTitle').textContent = templateConfigStep ? 'Beri nama proyek' : 'Formulir Kebutuhan Aplikasi';
    $('#appNameInput').closest('label').querySelector('span').textContent = templateConfigStep ? 'Nama proyek' : 'Nama aplikasi';
    $('#backToMethodFromBriefBtn').textContent = templateConfigStep ? '← Kembali ke pilihan template' : '← Kembali ke pilihan desain';
    $('#recommendBtn').innerHTML = templateConfigStep ? 'Lihat Pratinjau' : defaultRecommendMarkup;
    [...$('#briefSection').children].forEach(child => {
      const keep = child.id === 'briefTitle' || child.id === 'backToMethodFromBriefBtn' || child.id === 'recommendBtn'
        || Boolean(child.querySelector?.('#appNameInput'));
      if (templateConfigStep) child.hidden = !keep;
      else if (child.dataset.templateNameOnly === 'hidden') { child.hidden = false; delete child.dataset.templateNameOnly; }
      if (templateConfigStep && !keep) child.dataset.templateNameOnly = 'hidden';
    });
    $('#buildAppBtn').textContent = generatorMode === 'template' ? 'Terapkan Template' : 'Buat desain';
    $('#recommendationSection').hidden = step !== 'palette';
    $('#designSection').hidden = step !== 'design';
    $('#editControls').hidden = true;
    $('#mockupSection').hidden = !['mockup', 'edit', 'finished'].includes(step);
    $('#chooseAnotherTemplateBtn').hidden = !['mockup', 'edit'].includes(step) || !state.templateReady;
    $('#editTemplateSettingsBtn').hidden = !['mockup', 'edit', 'finished'].includes(step) || !state.templateReady;
    const hasCurrentAiPage = isAiGeneratedProject()
      && (aiMockup?.pages || []).some(page => page.name === state.currentPage);
    $('#regenerateAiPageBtn').hidden = !['mockup', 'finished'].includes(step)
      || !hasCurrentAiPage || Boolean(aiMockup?.isGenerating || aiMockup?.isRegenerating);
    $('#editMockupBtn').hidden = !['mockup', 'edit', 'finished'].includes(step);
    $('#editMockupBtn').textContent = step === 'edit' ? 'Selesai Edit' : isAiGeneratedProject() ? 'Edit dengan AI' : step === 'finished' ? 'Edit Lagi' : 'Edit di Mockup';
    $('#editMockupBtn').className = `tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:rounded-[10px] tw:px-3 tw:py-[7px] tw:text-[13px] ${step === 'edit' ? 'tw:border-transparent tw:bg-[var(--brand)] tw:text-[var(--text-primary)] tw:shadow-sm hover:tw:bg-[var(--primary-hover)] finish-edit-cta' : 'tw:border-[var(--border)] tw:bg-[var(--primary-soft)] tw:text-[var(--text-primary)] hover:tw:border-[var(--primary)] hover:tw:bg-[var(--primary-soft)]'}`;
    $('#canvasColorTool').hidden = step !== 'edit' || isAiGeneratedProject();
    $('#canvasBackgroundTool').hidden = step !== 'edit' || isAiGeneratedProject();
    $('#canvasEditHint').hidden = step !== 'edit';
    $('#canvasEditHint').textContent = step === 'edit'
      ? 'Pilih elemen untuk mengedit. Tarik elemen yang dapat dipindahkan untuk mengatur posisinya.' : '';
    $('#canvasInspector').hidden = isAiGeneratedProject() || !['edit', 'mockup'].includes(step);
    $('#aiElementPanel').hidden = step !== 'edit' || !isAiGeneratedProject();
    $('#canvasInspector').classList.toggle('is-preview-only', step === 'mockup');
    $('#codeBtn').hidden = step !== 'edit' || isAiGeneratedProject();
    $('#exportBtn').hidden = step !== 'finished';
    $('#openBtn').hidden = true;
    $('#saveBtn').hidden = step !== 'finished';
    updateFinalPreview();
    if (step === 'edit') {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      if (isAiGeneratedProject()) targetPicker?.enable();
      else { updateCanvasInspector(selectedCanvasElement); beginCanvasEdit(); }
    } else if (wasEditing) finishCanvasEdit();
    workspaceZoom = 'fit'; fitPreview();
    const templateFlow = generatorMode === 'template';
    const steps = templateFlow
      ? [['template', 'Pilih Template'], ['name', 'Nama Proyek'], ['mockup', 'Pratinjau'], ['edit', 'Edit Desain'], ['finished', 'Simpan']]
      : [['form', 'Kebutuhan'], ['palette', 'Pilih Palet'], ['design', 'Ringkasan'], ['mockup', 'Mockup'], ['edit', 'Edit'], ['finished', 'Simpan']];
    const currentKey = templateFlow && formStep ? (templateConfigStep ? 'name' : 'template') : step;
    const current = steps.findIndex(([key]) => key === currentKey);
    const nodes = [...$('#flowSteps').querySelectorAll(':scope > span')];
    nodes.forEach((el, i) => {
      const item = steps[i];
      el.hidden = !item;
      const separator = el.nextElementSibling;
      if (separator?.tagName === 'I') separator.hidden = i >= steps.length - 1;
      if (!item) return;
      el.dataset.flow = item[0];
      const number = el.querySelector('b');
      number.textContent = String(i + 1);
      el.replaceChildren(number, document.createTextNode(' ' + item[1]));
      const active = i === current, done = current >= 0 && i < current;
      el.classList.toggle('active', active);
      el.classList.toggle('done', done);
      if (active) el.setAttribute('aria-current', 'step'); else el.removeAttribute('aria-current');
    });
    if (!(isAiGeneratedProject() && (step === 'edit' || wasEditing))) saveDraft();
  }
  const briefValues = () => {
    const pages = $$('#pageOptions input:checked').map(o => o.value);
    return {
      name: $('#appNameInput').value.trim(),
      category: $('#appCategory').value,
      style: $('#appStyle').value,
      site_structure: $('#siteStructure').value,
      pages,
      features: $$('#featureOptions input:checked').map(o => o.value),
    };
  };
  const logoInput = $('#appLogoInput');
  const logoPreview = $('#appLogoPreview');
  function syncLogoPreview() {
    logoPreview.hidden = !state.logo;
    $('#appLogoPreviewImage').src = state.logo || '';
  }
  logoInput.addEventListener('change', () => {
    const file = logoInput.files?.[0];
    logoInput.value = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      toast('Pilih logo berformat PNG, JPG, atau WebP.', 'error');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      toast('Ukuran logo maksimal 4 MB.', 'error');
      return;
    }
    const imageUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = async () => {
      URL.revokeObjectURL(imageUrl);
      const scale = Math.min(1, 512 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(async blob => {
        if (!blob) { toast('Logo gagal diproses.', 'error'); return; }
        try {
          state.logo = await uploadUserImage(blob, 'logo.webp');
          syncLogoPreview();
          saveDraft();
          if (!$('#mockupSection').hidden) renderMockup(true);
          toast('Logo berhasil ditambahkan');
        } catch (error) { toast(error.message, 'error'); }
      }, 'image/webp', 0.82);
    };
    image.onerror = () => {
      URL.revokeObjectURL(imageUrl);
      toast('Logo tidak dapat dibaca. Coba pilih file gambar lain.', 'error');
    };
    image.src = imageUrl;
  });
  $('#removeAppLogoBtn').addEventListener('click', () => {
    state.logo = null;
    syncLogoPreview();
    saveDraft();
    if (!$('#mockupSection').hidden) renderMockup(true);
    toast('Logo dihapus');
  });
  syncLogoPreview();
  function updateFinalPreview() {
    const flow = $('#generatorFlow'), isPreview = flow.classList.contains('is-final-preview');
    $('.final-preview-header').hidden = !isPreview;
    $('.final-preview-toolbar').hidden = !isPreview;
    if (!isPreview) { $('#previewMore').open = false; return; }
    const ai = isAiGeneratedProject();
    $('#previewProjectName').textContent = state.brand || appBrief.name || 'Proyek';
    $('#previewMethod').textContent = ai ? 'Generate AI' : 'Template';
    const status = $('#previewSaveStatus'), draftStatus = $('#draftSaveStatus');
    if (activeRecord?.conflict) {
      status.textContent = 'Konflik penyimpanan — perlu ditinjau'; status.dataset.state = 'conflict';
    } else if (activeRecord?.dirty) {
      status.textContent = draftStatus.textContent || 'Menyimpan perubahan…'; status.dataset.state = draftStatus.dataset.state || 'saving';
    } else {
      status.textContent = editingId && !activeRecord ? 'Proyek tersimpan' : 'Draft tersimpan'; status.dataset.state = 'saved';
    }
    $('#previewReview').hidden = !activeRecord?.conflict;
    $('#previewEdit span').textContent = ai ? 'Edit dengan AI' : 'Edit Desain';
    $('#previewRegenerate').hidden = !ai || $('#regenerateAiPageBtn').hidden;
    $('#previewRegenerate').disabled = $('#regenerateAiPageBtn').disabled;
    $('#previewRename').hidden = ai || !state.templateReady;
    $('#previewTemplate').hidden = ai || !state.templateReady;
    $('#previewContrast').hidden = !ai || $('#mockupContrastPanel').hidden;
    $('#previewMore').hidden = ![...$('#previewMore').querySelectorAll('.preview-more-menu button')].some(button => !button.hidden);
    $$('#deviceSeg [data-device]').forEach(button => {
      const previewButton = $(`[data-preview-device="${button.dataset.device}"]`);
      previewButton.setAttribute('aria-pressed', String(button.dataset.device === device));
    });
    const pages = currentPrototypePages();
    const key = JSON.stringify([pages, state.currentPage]);
    if (key !== previewPageKey) {
      previewPageKey = key;
      $('#previewPageNav').innerHTML = pages.map(page => `<button type="button" data-preview-page="${escapeHtml(page)}" ${page === state.currentPage ? 'aria-current="page"' : ''}>${escapeHtml(prototypePageLabel(page))}</button>`).join('');
    }
    $('#previewPageNav').hidden = !pages.length;
  }
  function renderPageSwitcher() {
    const bar = $('#prototypePages');
    if (!bar) return;
    if (isAiGeneratedProject() && $('#generatorFlow').classList.contains('stage-edit')) {
      const pages = (state.application?.aiMockup?.pages || []).map(page => page.name);
      bar.hidden = !pages.length;
      bar.innerHTML = '<strong class="prototype-pages-heading">Halaman</strong>' + pages.map(page =>
        `<span class="editor-page-item"><button type="button" data-prototype-page="${escapeHtml(page)}" class="${page === state.currentPage ? 'active' : ''}" aria-pressed="${page === state.currentPage}">${escapeHtml(prototypePageLabel(page))}</button>${prototypeRenameMenu(page)}</span>`).join('');
      return;
    }
    const templatePages = state.templateReady ? (state.templatePages?.length ? state.templatePages : TEMPLATES[state.type]?.pages || []) : [];
    const allPages = state.application?.pages || templatePages;
    const generatedNames = new Set((state.application?.aiMockup?.pages || []).map(page => page.name));
    const pages = state.application?.aiMockup?.isGenerating ? allPages.filter(page => generatedNames.has(page)) : allPages;
    bar.hidden = !state.templateReady || isAiGeneratedProject() || !$('#generatorFlow').classList.contains('stage-edit') || !pages.length;
    if (bar.hidden) return;
    bar.innerHTML = `<strong class="prototype-pages-heading">Halaman</strong>${pages.map(page => `<span class="editor-page-item"><button type="button" data-prototype-page="${escapeHtml(page)}" class="${page === state.currentPage ? 'active' : ''}" aria-pressed="${page === state.currentPage}">${escapeHtml(prototypePageLabel(page))}</button>${prototypeRenameMenu(page, UIGEditorDeletion.canDeletePage(pages, page))}</span>`).join('')}`;
  }
  // Page keys remain unchanged when the user changes the displayed name.
  function prototypePageLabel(page) { return state.application?.prototypePageLabels?.[page] || page; }
  function prototypeRenameMenu(page, canDelete = false) {
    return `<details class="editor-page-menu"><summary aria-label="Menu halaman ${escapeHtml(prototypePageLabel(page))}">⋯</summary><button type="button" data-rename-page="${escapeHtml(page)}">Ubah nama halaman</button>${canDelete ? `<button type="button" data-delete-page="${escapeHtml(page)}">Hapus halaman</button>` : ''}</details>`;
  }
  function currentPrototypePages() {
    const templatePages = state.templateReady ? (state.templatePages?.length ? state.templatePages : TEMPLATES[state.type]?.pages || []) : [];
    return state.application?.pages || templatePages;
  }
  let selectedCanvasElement = null, selectedCanvasTextElement = null, selectedCanvasRoot = null;
  const canvasLayouts = new WeakMap();
  const canvasSelectionObservers = new WeakMap();
  let canvasSelectionLocator = null;
  function selectionLocator(element, root) {
    if (!element || !root?.contains(element)) return null;
    const path = [];
    for (let node = element; node && node !== root; node = node.parentElement) {
      if (!node.parentElement) return null;
      path.unshift([...node.parentElement.children].indexOf(node));
    }
    return { id: element.getAttribute('data-uig-editor-id'), tag: element.tagName, path,
      classes: [...element.classList].filter(name => name !== 'canvas-selected-element').sort().join(' ') };
  }
  function observeCanvasSelection(root) {
    if (canvasSelectionObservers.has(root)) return;
    const observer = new MutationObserver(() => {
      if (selectedCanvasRoot !== root || !selectedCanvasElement || !root.isConnected) return;
      if (!root.contains(selectedCanvasElement)) {
        const locator = canvasSelectionLocator;
        const byId = locator?.id && [...root.querySelectorAll('[data-uig-editor-id]')]
          .find(el => el.getAttribute('data-uig-editor-id') === locator.id);
        const byPath = locator?.path.reduce((node, index) => node?.children[index], root);
        const candidate = byId || (locator && byPath && byPath.tagName === locator.tag
          && [...byPath.classList].filter(name => name !== 'canvas-selected-element').sort().join(' ') === locator.classes ? byPath : null);
        selectCanvasElement(candidate || null, root);
      } else if (!selectedCanvasElement.classList.contains('canvas-selected-element')) {
        selectedCanvasElement.classList.add('canvas-selected-element');
        canvasLayouts.get(root)?.refresh();
      }
    });
    observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    canvasSelectionObservers.set(root, observer);
  }
  const bundledCanvasEditPrefix = '<!-- UIGenesis bundled template edit v1 -->';
  const canvasCardSelector = '.mk-card,.mk-prod,.mk-post,.mk-work,article,[data-card],[class~="card"],[class*="-card"],[class*="Card"],.ug-grid-2>*,.ug-grid-3>*,.mk-g2>*,.mk-g3>*';
  const canvasMovableSelector = 'h1,h2,h3,h4,h5,h6,p,a,button,img,.mk-img,[class*="image"],[class*="Image"],[class*="photo"],[class*="Photo"],[class*="visual"],[class*="Visual"],[class*="media"],[class*="Media"],span,strong,b,li';
  const canvasTextSelector = 'h1,h2,h3,h4,h5,h6,p,a,button,span,strong,b,li';
  const canvasPhotoBackgrounds = new WeakMap();
  function isCanvasPhotoBlock(element) {
    if (!element || element.tagName === 'IMG') return false;
    if (canvasPhotoBackgrounds.has(element)) return true;
    const background = element.ownerDocument.defaultView.getComputedStyle(element).backgroundImage;
    if (element.classList?.contains('mk-img') || background.includes('url(')) {
      canvasPhotoBackgrounds.set(element, background);
      return true;
    }
    return false;
  }
  function canvasPhotoAt(target, root) {
    // Text over a photograph remains independently selectable.
    if (target.closest('img,h1,h2,h3,h4,h5,h6,p,a,button,input,textarea,select')) return null;
    for (let node = target; node && node !== root; node = node.parentElement) {
      if (isCanvasPhotoBlock(node)) return node;
    }
    return null;
  }
  function canvasImageAt(target, root, x, y) {
    const direct = target.closest('img');
    if (direct && root.contains(direct)) return direct;
    const containsPoint = node => {
      const r = node.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    };
    const text = target.closest('h1,h2,h3,h4,h5,h6,p,button,input,textarea,select,span,strong,b,li,a');
    if (text && containsPoint(text)) return null;
    const doc = target.ownerDocument;
    // A stretched link or a scrim can cover an image. Resolve the photograph
    // under the pointer while keeping text and controls independently selectable.
    const stackImage = doc.elementsFromPoint(x, y).find(node => node.tagName === 'IMG' && root.contains(node));
    if (stackImage) return stackImage;
    for (let node = target, depth = 0; node && node !== root && depth < 5; node = node.parentElement, depth++) {
      const image = [...node.querySelectorAll('img')].find(img =>
        doc.defaultView.getComputedStyle(img).pointerEvents === 'none' && containsPoint(img));
      if (image) return image;
      const background = [...node.children].find(child => {
        const style = doc.defaultView.getComputedStyle(child);
        return style.pointerEvents === 'none' && style.backgroundImage.includes('url(') && containsPoint(child);
      });
      if (background) return background;
    }
    return null;
  }
  function setCanvasImageSource(element, source) {
    if (!element) return false;
    const view = element.ownerDocument.defaultView;
    const computed = view.getComputedStyle(element);
    if (element.tagName === 'IMG') {
      // Images with an intrinsic aspect ratio can resize their cards when src
      // changes. Preserve this element's current frame while leaving CSS sizing
      // and explicit user changes available.
      const width = parseFloat(computed.width), height = parseFloat(computed.height);
      if (width > 0 && height > 0 && computed.aspectRatio.startsWith('auto')) {
        element.style.aspectRatio = `${width} / ${height}`;
      }
      if (computed.objectFit === 'fill') element.style.objectFit = 'cover';
      element.removeAttribute('srcset');
      if (element.parentElement?.tagName === 'PICTURE') {
        element.parentElement.querySelectorAll('source').forEach(node => node.removeAttribute('srcset'));
      }
      element.src = source;
      return true;
    }
    if (!isCanvasPhotoBlock(element)) return false;
    const background = computed.backgroundImage;
    const urlPattern = /url\((?:"[^"]*"|'[^']*'|[^)]*)\)/;
    const safeSource = String(source || '').replace(/["\\\r\n]/g, '');
    const template = urlPattern.test(background) ? background : canvasPhotoBackgrounds.get(element);
    const imageLayer = source ? `url("${safeSource}")` : 'none';
    element.style.backgroundImage = template && urlPattern.test(template)
      ? template.replace(urlPattern, imageLayer)
      : imageLayer;
    const sizes = computed.backgroundSize.split(',').map(value => value.trim());
    if (source && ['auto', 'auto auto', '100% 100%'].includes(sizes[0])) {
      sizes[0] = 'cover';
      element.style.backgroundSize = sizes.join(', ');
    }
    return true;
  }
  // Pendopo is rendered by React. Detach its mount node before canvas changes
  // so subsequent React renders cannot overwrite the edited DOM.
  function detachPendopoCanvas(doc) {
    const mount = doc?.getElementById('root');
    if (!mount?.children.length) return false;
    if (!mount.dataset.uigenesisCanvas) {
      const copy = mount.cloneNode(true);
      copy.dataset.uigenesisCanvas = 'true';
      mount.replaceWith(copy);
    }
    return true;
  }
  function whenPendopoMounted(frame, callback) {
    const doc = frame?.contentDocument;
    if (!doc || doc.URL === 'about:blank') {
      frame?.addEventListener('load', () => {
        if (frame.isConnected) whenPendopoMounted(frame, callback);
      }, { once: true });
      return;
    }
    if (detachPendopoCanvas(doc)) { callback(doc); return; }
    const observer = new MutationObserver(() => {
      if (!frame.isConnected) { observer.disconnect(); return; }
      if (detachPendopoCanvas(doc)) { observer.disconnect(); callback(doc); }
    });
    observer.observe(doc, { childList: true, subtree: true });
  }
  function bindPendopoNavigation(doc) {
    if (doc.__uigenesisPendopoNavigation) return;
    doc.__uigenesisPendopoNavigation = true;
    doc.addEventListener('click', event => {
      if (doc.__uigDeletedPageNavigation) return;
      if ($('#generatorFlow').classList.contains('stage-edit')) return;
      const link = event.target.closest('a[href]');
      const href = link?.getAttribute('href');
      if (!href || !href.startsWith('/') || href.startsWith('//')) return;
      const files = TEMPLATES.pendoporasa.pageFiles;
      const target = Object.entries(files).find(([, file]) =>
        (new URLSearchParams(file.split('?')[1] || '').get('route') || '/') === href
      )?.[0];
      if (!target || !state.templatePages.includes(target)) return;
      event.preventDefault();
      event.stopPropagation();
      persistCanvasNavigation();
      state.currentPage = target;
      saveDraft();
      renderMockup(true);
    }, true);
  }
  function preservePendopoMenuPhotoFrames(doc) {
    if (doc.getElementById('uigenesisPendopoPhotoFrames')) return;
    const style = doc.createElement('style');
    style.id = 'uigenesisPendopoPhotoFrames';
    // Keep the photo out of the aspect-ratio box's intrinsic sizing.
    // The existing image classes retain object-cover and the original crop.
    style.textContent = 'article > div[class~="aspect-[4/3]"] > div:has(> img){position:absolute;inset:0;width:100%;height:100%}';
    doc.head.appendChild(style);
  }
  // Interaction settings are stored on the selected design node. For AI
  // designs, edit the original page source only after verifying the node path.
  let interactionElement = null, interactionDestinations = [];
  function interactionNode(element) {
    if (!element) return null;
    for (let node = element; node && node !== node.ownerDocument.body; node = node.parentElement) {
      if (UIGPrototypeInteractions.eligible(node)) return node;
      if (node === mockEl) break;
    }
    return null;
  }
  function interactionRoot(element) {
    if (!element) return null;
    if (element.ownerDocument !== document) {
      if (isAiGeneratedProject() && state.application?.site_structure === 'single_page') {
        return element.closest('[data-generated-page]');
      }
      return element.ownerDocument.body;
    }
    return mockEl;
  }
  function syncPrototypeInteractionPanel(element) {
    const panel = $('#prototypeInteractionPanel');
    const host = isAiGeneratedProject() ? $('#aiElementPanel') : $('#canvasInspector');
    if (panel.parentElement !== host) {
      if (isAiGeneratedProject()) host.append(panel);
      else host.prepend(panel);
    }
    interactionElement = interactionNode(element);
    const editing = $('#generatorFlow').classList.contains('stage-edit');
    panel.hidden = !editing || !interactionElement;
    if (panel.hidden) return;
    const rule = UIGPrototypeInteractions.read(interactionElement);
    $('#prototypeInteractionAction').value = rule?.action || 'none';
    $('#prototypeInteractionHint').textContent = rule
      ? (rule.action === 'none' ? 'Interaksi bawaan dinonaktifkan untuk bagian ini.' : 'Interaksi pilihan Anda digunakan saat bagian ini diklik.')
      : 'Interaksi bawaan tetap digunakan sampai Anda mengaturnya.';
    $('#prototypeInteractionStatus').textContent = '';
    $('#prototypeInteractionRemove').hidden = !rule;
    renderInteractionTargets(rule?.target);
  }
  function renderInteractionTargets(preselected) {
    const action = $('#prototypeInteractionAction').value;
    const select = $('#prototypeInteractionTarget');
    const needsTarget = ['page', 'scroll', 'modal'].includes(action);
    $('#prototypeInteractionTargetLabel').hidden = !needsTarget;
    select.replaceChildren();
    interactionDestinations = [];
    if (needsTarget) {
      const placeholder = new Option('Pilih tujuan', '');
      select.add(placeholder);
      if (action === 'page') {
        currentPrototypePages().forEach(page => select.add(new Option(prototypePageLabel(page), page)));
        if (currentPrototypePages().includes(preselected)) select.value = preselected;
      } else {
        interactionDestinations = UIGPrototypeInteractions.destinations(interactionRoot(interactionElement), action);
        interactionDestinations.forEach((item, index) => {
          select.add(new Option(item.label, String(index)));
          if (item.element.getAttribute(UIGPrototypeInteractions.ID) === preselected && preselected) select.value = String(index);
        });
      }
      if (preselected && select.value === '') {
        const missing = new Option('Tujuan tidak tersedia', '__missing', true, true);
        missing.disabled = true; select.add(missing);
      }
    }
    $('#prototypeInteractionApply').disabled = needsTarget && (!select.value || select.value === '__missing');
  }
  // AI source is modified by replacing only the verified element's opening
  // attributes, preserving the rest of the original page.
  function writeAiInteraction(changes, root) {
    const page = state.application?.aiMockup?.pages?.find(item => item.name === state.currentPage);
    if (!page || !root) throw Error('Halaman belum tersedia.');
    const operations = changes.map(({ element, apply }) => {
      const path = UIGAiElement.locate(element, root);
      if (!path) throw Error('Bagian desain telah berubah.');
      return { path, tag: element.tagName, apply };
    });
    let html = page.html;
    for (const op of operations) {
      const parsed = UIGAiElement.parse(html), node = UIGAiElement.atPath(parsed, op.path);
      if (!node || node.tagName !== op.tag) throw Error('Bagian desain telah berubah.');
      const [start, end] = UIGAiElement.sourceRange(html, op.path, node);
      op.apply(node);
      html = html.slice(0, start) + node.outerHTML + html.slice(end);
    }
    page.html = html;
  }
  function applyPrototypeInteraction(remove = false) {
    if (!interactionElement?.isConnected || !$('#generatorFlow').classList.contains('stage-edit')) return;
    const action = remove ? 'none' : $('#prototypeInteractionAction').value;
    const select = $('#prototypeInteractionTarget');
    if (['page', 'scroll', 'modal'].includes(action) && (!select.value || select.value === '__missing')) return;
    const destination = ['scroll', 'modal'].includes(action) ? interactionDestinations[Number(select.value)]?.element : null;
    if (['scroll', 'modal'].includes(action) && !destination?.isConnected) return;
    if (action === 'page' && !currentPrototypePages().includes(select.value)) return;
    try {
      // Allocate an ID without mutating the live document before validation.
      const targetId = destination?.getAttribute(UIGPrototypeInteractions.ID) || (destination ? 'uig-' + crypto.randomUUID() : null);
      const rule = { action, target: action === 'page' ? select.value : targetId };
      const changes = [];
      if (destination) changes.push({ element: destination, apply: node => node.setAttribute(UIGPrototypeInteractions.ID, targetId) });
      changes.push({ element: interactionElement, apply: node => UIGPrototypeInteractions.write(node, remove ? null : rule) });
      if (isAiGeneratedProject()) {
        writeAiInteraction(changes, interactionRoot(interactionElement));
        saveDraft(); renderMockup(true);
      } else {
        changes.forEach(change => change.apply(change.element));
        persistCanvasPage();
      }
      if (!isAiGeneratedProject()) syncPrototypeInteractionPanel(interactionElement);
      $('#prototypeInteractionStatus').textContent = remove ? 'Interaksi dihapus.' : 'Interaksi tersimpan di desain.';
    } catch (error) { $('#prototypeInteractionStatus').textContent = error.message || 'Interaksi gagal disimpan.'; }
  }
  $('#prototypeInteractionAction').addEventListener('change', () => renderInteractionTargets());
  $('#prototypeInteractionTarget').addEventListener('change', () => {
    $('#prototypeInteractionApply').disabled = !$('#prototypeInteractionTarget').value || $('#prototypeInteractionTarget').value === '__missing';
  });
  $('#prototypeInteractionApply').addEventListener('click', () => applyPrototypeInteraction());
  $('#prototypeInteractionRemove').addEventListener('click', () => applyPrototypeInteraction(true));
  const canvasTextInput = $('#canvasTextInput'), canvasCssInput = $('#canvasCssInput'), canvasHtmlInput = $('#canvasHtmlInput');
  function canvasColorHex(value, fallback) {
    const match = String(value || '').match(/rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (match) return `#${match.slice(1, 4).map(channel => Number(channel).toString(16).padStart(2, '0')).join('')}`;
    return /^#[\da-f]{6}$/i.test(value) ? value : fallback;
  }
  function updateCanvasInspector(element) {
    updateDeleteActions(element);
    const parentActions = $('#canvasParentActions');
    if (parentActions) {
      const root = selectedCanvasRoot || mockEl;
      let available = false;
      parentActions.querySelectorAll('[data-select-parent]').forEach(button => {
        const parent = UIGEditorDeletion.targetFor(element, root, button.dataset.selectParent);
        button.hidden = !parent || parent === element || !manualDeletionAvailable();
        available ||= !button.hidden;
      });
      parentActions.hidden = !available;
    }
    const isPageCanvas = !!element && element === element.ownerDocument.body;
    $('#canvasSelectedLabel').textContent = element ? `<${element.tagName.toLowerCase()}${element.classList?.length ? '.' + [...element.classList].slice(0, 2).join('.') : ''}>` : 'Pilih teks atau kartu';
    selectedCanvasTextElement = element === element?.ownerDocument?.body ? null : element && element.matches('h1,h2,h3,h4,h5,h6,p')
      ? element
      : element && !element.children.length && element.matches(canvasTextSelector)
        ? element
        : element?.querySelector('h1,h2,h3,h4,h5,h6,p,a,button,span,strong,b,li');
    canvasTextInput.disabled = !selectedCanvasTextElement;
    canvasTextInput.value = selectedCanvasTextElement?.textContent.trim() || '';
    canvasCssInput.disabled = !element || isPageCanvas;
    canvasCssInput.value = element?.style?.cssText || '';
    canvasHtmlInput.disabled = !element || isPageCanvas;
    $('#canvasTextColorInput').disabled = isPageCanvas;
    canvasHtmlInput.value = element?.outerHTML || '';
    const imageField = $('#canvasImageSourceField');
    const isImageElement = element?.tagName === 'IMG';
    const isPhotoBlock = isCanvasPhotoBlock(element);
    imageField.hidden = !isImageElement && !isPhotoBlock;
    if (isImageElement) $('#canvasImageSourceInput').value = element.getAttribute('src') || '';
    else if (isPhotoBlock) $('#canvasImageSourceInput').value = element.ownerDocument.defaultView.getComputedStyle(element).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1] || '';
    else $('#canvasImageSourceInput').value = '';
    if (element) {
      const computed = element.ownerDocument.defaultView.getComputedStyle(element);
      $('#canvasTextColorInput').value = canvasColorHex(computed.color, '#20202a');
      $('#canvasFillColorInput').value = canvasColorHex(computed.backgroundColor, '#ffffff');
    }
    const inspector = $('#canvasInspector');
    const workspace = $('#generatorFlow').classList.contains('stage-edit') && !isAiGeneratedProject();
    inspector.classList.toggle('workspace-no-selection', workspace && !element);
    $('#canvasEmptyState').hidden = !workspace || Boolean(element);
    const textGroup = canvasTextInput.closest('section');
    if (workspace) {
      textGroup.hidden = !selectedCanvasTextElement;
      $('#canvasTypographyGroup').hidden = !selectedCanvasTextElement;
      $('#canvasLayoutGroup').hidden = !element;
      $('#canvasBorderGroup').hidden = !element;
      inspector.querySelectorAll('[data-manual-style]').forEach(input => {
        if (!element) return;
        const value = element.ownerDocument.defaultView.getComputedStyle(element)[input.dataset.manualStyle];
        input.value = input.dataset.unit ? (parseFloat(value) || 0) : value;
      });
    } else {
      textGroup.hidden = false;
      ['#canvasTypographyGroup', '#canvasLayoutGroup', '#canvasBorderGroup'].forEach(id => { $(id).hidden = true; });
    }
  }
  function cleanCanvasMarkup(container) {
    const clone = container.cloneNode(true);
    clone.querySelectorAll('[data-uig-target-selected]').forEach(el => {
      el.removeAttribute('data-uig-target-selected'); el.removeAttribute('data-uig-target-kind');
    });
    clone.querySelectorAll('[data-uig-editor-ui],#uigenesisAlignmentGuides').forEach(el => el.remove());
    clone.querySelectorAll('[contenteditable], [draggable], [data-canvas-draggable], [data-canvas-dragging], [data-canvas-drop-before]').forEach(el => {
      ['contenteditable', 'draggable', 'data-canvas-draggable', 'data-canvas-dragging', 'data-canvas-drop-before'].forEach(attr => el.removeAttribute(attr));
    });
    clone.querySelectorAll('.canvas-selected-element').forEach(el => {
      el.classList.remove('canvas-selected-element');
      if (!el.getAttribute('class')) el.removeAttribute('class');
    });
    return clone.innerHTML;
  }
  function selectCanvasElement(element, root) {
    if (selectedCanvasRoot && selectedCanvasRoot !== root) canvasLayouts.get(selectedCanvasRoot)?.select(null);
    if (selectedCanvasElement) selectedCanvasElement.classList.remove('canvas-selected-element');
    selectedCanvasElement = element || null;
    selectedCanvasRoot = root || element?.ownerDocument || mockEl;
    if (element) {
      if (element !== element.ownerDocument.body) ensureEditorIdentity(element);
      element.classList.add('canvas-selected-element');
    }
    canvasSelectionLocator = selectionLocator(element, selectedCanvasRoot);
    updateCanvasInspector(element);
    if (!isAiGeneratedProject()) syncPrototypeInteractionPanel(element);
    canvasLayouts.get(selectedCanvasRoot)?.select(element);
  }
  function safeCanvasElement(markup, targetDocument) {
    const parsed = new DOMParser().parseFromString(markup, 'text/html');
    parsed.body.querySelectorAll('SCRIPT,STYLE,IFRAME,OBJECT,EMBED,LINK,META,BASE,FORM').forEach(node => node.remove());
    parsed.body.querySelectorAll('*').forEach(node => [...node.attributes].forEach(attribute => {
      const name = attribute.name.toLowerCase(), value = attribute.value.trim();
      if (name.startsWith('on') || ['srcdoc', 'contenteditable', 'draggable'].includes(name)) node.removeAttribute(attribute.name);
      if (['href', 'src', 'xlink:href'].includes(name) && /^(javascript:|vbscript:|data:text\/html)/i.test(value)) node.removeAttribute(attribute.name);
      if (name === 'style' && /(expression\s*\(|javascript:|behavior\s*:)/i.test(value)) node.removeAttribute(attribute.name);
    }));
    return parsed.body.firstElementChild ? targetDocument.importNode(parsed.body.firstElementChild, true) : null;
  }
  const canvasBaselines = new WeakMap();
  const deleteDialog = $('#editorDeleteDialog');
  let deleteDialogRequest = null;
  function captureDeleteDialogViewport() {
    const frame = mockEl.querySelector('iframe[data-bundled-template]');
    const elements = new Set([document.scrollingElement, frame?.contentDocument?.scrollingElement]);
    for (let el = mockEl; el; el = el.parentElement) elements.add(el);
    return [...elements].filter(Boolean).map(el => ({ el, x: el.scrollLeft, y: el.scrollTop }));
  }
  function finishDeleteDialog(accepted) {
    const request = deleteDialogRequest;
    if (!request) return;
    deleteDialogRequest = null;
    $('#editorDeleteConfirmBtn').disabled = true;
    if (deleteDialog.open) deleteDialog.close();
    if (request.opener?.isConnected && request.opener.getClientRects().length) {
      request.opener.focus({ preventScroll: true });
    }
    for (const { el, x, y } of request.viewport) {
      if (el.isConnected && (el.scrollLeft !== x || el.scrollTop !== y)) {
        el.scrollTo({ left: x, top: y, behavior: 'instant' });
      }
    }
    request.resolve(accepted);
  }
  function showDeleteDialog({ title, description = '', objectType = '', target = '', note = '', action = 'Hapus', notice = false, returnFocus = document.activeElement }) {
    if (!deleteDialog || deleteDialog.open || deleteDialogRequest) return Promise.resolve(false);
    $('#editorDeleteTitle').textContent = title;
    const descriptionEl = $('#editorDeleteDescription');
    descriptionEl.replaceChildren();
    if (objectType) {
      if (target) {
        const name = document.createElement('strong');
        name.textContent = target;
        descriptionEl.append(document.createTextNode(objectType + ' “'), name, document.createTextNode('”'));
      } else descriptionEl.append(document.createTextNode(objectType + ' ini'));
      descriptionEl.append(document.createTextNode(description));
    } else descriptionEl.textContent = description;
    const noteEl = $('#editorDeleteNote');
    noteEl.textContent = note;
    noteEl.hidden = !note;
    deleteDialog.setAttribute('aria-describedby', note ? 'editorDeleteDescription editorDeleteNote' : 'editorDeleteDescription');
    deleteDialog.querySelector('.editor-dialog-warning-icon').toggleAttribute('hidden', !notice);
    deleteDialog.querySelector('.editor-delete-dialog-icon > svg:not(.editor-dialog-warning-icon)')?.toggleAttribute('hidden', notice);
    $('#editorDeleteCancelBtn').hidden = notice;
    const confirm = $('#editorDeleteConfirmBtn');
    confirm.textContent = notice ? 'Tutup' : action;
    confirm.classList.toggle('is-notice', notice);
    confirm.disabled = false;
    deleteDialog.classList.toggle('is-notice', notice);
    return new Promise(resolve => {
      deleteDialogRequest = { resolve, opener: returnFocus, viewport: captureDeleteDialogViewport() };
      deleteDialog.showModal();
      (notice ? confirm : $('#editorDeleteCancelBtn')).focus({ preventScroll: true });
    });
  }
  $('#editorDeleteCancelBtn')?.addEventListener('click', () => finishDeleteDialog(false));
  $('#editorDeleteConfirmBtn')?.addEventListener('click', () => finishDeleteDialog(true));
  deleteDialog?.addEventListener('cancel', event => {
    event.preventDefault();
    finishDeleteDialog(false);
  });
  deleteDialog?.addEventListener('close', () => {
    if (!deleteDialog.open && deleteDialogRequest) finishDeleteDialog(false);
  });
  function manualDeletionAvailable() {
    return state.templateReady && !isAiGeneratedProject() && $('#generatorFlow').classList.contains('stage-edit');
  }
  function updateDeleteActions(element) {
    const actions = $('#canvasDeleteActions');
    if (!actions) return;
    const root = selectedCanvasRoot || mockEl;
    const enabled = manualDeletionAvailable() && element && UIGEditorDeletion.kind(element, root);
    actions.hidden = !enabled;
    if (!enabled) return;
    actions.querySelector('[data-delete-target="element"]').hidden = ['card', 'section'].includes(enabled);
    for (const type of ['card', 'section']) {
      actions.querySelector('[data-delete-target="' + type + '"]').hidden = !UIGEditorDeletion.targetFor(element, root, type);
    }
  }
  function deletionFitsHistory() {
    // Two snapshots must fit the session history budget. Refuse very large
    // designs before changing the DOM so deletion always remains undoable.
    const frame = mockEl.querySelector('iframe[data-bundled-template]');
    const root = frame?.contentDocument?.body || mockEl;
    const pendingPages = { ...(state.customPages || {}), [state.currentPage]: cleanCanvasMarkup(root) };
    if (JSON.stringify({ ...editorDesign(), customPages: pendingPages }).length <= 2500000) return true;
    void showDeleteDialog({ title: 'Penghapusan tidak tersedia', description: 'Ukuran desain melebihi batas riwayat sesi. Penghapusan dihentikan agar perubahan tetap dapat dibatalkan.', notice: true });
    return false;
  }
  $('#canvasDeleteActions').addEventListener('click', async event => {
    const button = event.target.closest('[data-delete-target]');
    if (!button || !manualDeletionAvailable() || !selectedCanvasElement) return;
    const root = selectedCanvasRoot || mockEl;
    const target = UIGEditorDeletion.targetFor(selectedCanvasElement, root, button.dataset.deleteTarget);
    if (!target || !deletionFitsHistory()) return;
    const kind = UIGEditorDeletion.kind(target, root);
    const title = target.querySelector('h1,h2,h3,h4,h5,h6')?.textContent.trim();
    if (['section', 'card'].includes(kind)) {
      const label = kind === 'section' ? 'bagian' : 'kartu';
      const accepted = await showDeleteDialog({
        title: 'Hapus ' + label + '?',
        objectType: kind === 'section' ? 'Bagian' : 'Kartu',
        target: title || '',
        description: kind === 'section' ? ' beserta seluruh elemen di dalamnya akan dihapus dari desain.' : ' beserta seluruh isinya akan dihapus dari desain.',
        note: 'Anda dapat mengembalikannya dengan Undo selama sesi pengeditan.',
        action: 'Hapus ' + label,
        returnFocus: button
      });
      if (!accepted || !manualDeletionAvailable() || !root.contains(target)) return;
    }
    selectCanvasElement(null, root);
    if (UIGEditorDeletion.remove(target, root)) persistCanvasPage();
  });
  function templateDeletionFiles() {
    const template = TEMPLATES[state.type];
    if (!template?.bundle || !template.pageFiles) return Object.fromEntries((template?.pages || []).map(name => [name, new URL('/__uig_pages__/' + encodeURIComponent(name), location.origin).href]));
    const base = new URL('/assets/template-sites/' + template.bundle + '/', location.origin);
    return Object.fromEntries(Object.entries(template.pageFiles).map(([name, path]) => [name, new URL(path, base).href]));
  }
  function applyDeletedTemplatePages(doc, pageName = state.currentPage, parsed = false) {
    if (!state.templateReady || isAiGeneratedProject()) return;
    const pages = currentPrototypePages();
    const removed = state.application?.deletedTemplatePages || [];
    if (!removed.length) return;
    const files = templateDeletionFiles();
    const base = parsed || !doc.URL || doc.URL === 'about:blank' ? (files[pageName] || location.href) : doc.URL;
    const root = doc.body || doc;
    UIGEditorDeletion.pruneLinks(root, files, base, removed);
    // For templates whose pages are sections of one document, remove only
    // an explicitly identified section, never a shared container.
    const currentFile = files[pageName];
    for (const page of removed) {
      if (!files[page] || !currentFile) continue;
      const url = new URL(files[page]), current = new URL(currentFile);
      if (url.pathname !== current.pathname || url.search !== current.search || !/^#[\w-]+$/.test(url.hash)) continue;
      const node = root.querySelector('#' + CSS.escape(url.hash.slice(1)));
      const currentNode = current.hash ? root.querySelector('#' + CSS.escape(current.hash.slice(1))) : null;
      if (node?.matches('section,article') && !node.contains(currentNode)) node.remove();
    }
  }
  async function deleteTemplatePage(page, returnFocus) {
    if (!manualDeletionAvailable() || !UIGEditorDeletion.canDeletePage(currentPrototypePages(), page) || !deletionFitsHistory()) return;
    const files = templateDeletionFiles();
    const frame = mockEl.querySelector('iframe[data-bundled-template]');
    const root = frame?.contentDocument?.body || mockEl;
    const base = frame?.contentDocument?.URL || location.href;
    const uncertain = [...root.querySelectorAll('a[href]')].filter(link => {
      if (UIGEditorDeletion.pageTarget(link, files, base)) return false;
      if (link.textContent.trim().toLocaleLowerCase('id') !== page.toLocaleLowerCase('id')) return false;
      try { return new URL(link.getAttribute('href'), base).origin === location.origin; } catch { return false; }
    }).length;
    const warning = uncertain ? ' Ada ' + uncertain + ' tautan dengan tujuan yang belum dapat dipastikan. Periksa tautan tersebut setelah penghapusan.' : '';
    if (!await showDeleteDialog({
      title: 'Hapus halaman?',
      objectType: 'Halaman',
      description: ' beserta seluruh isinya akan dihapus dari proyek.',
      note: 'Anda dapat mengembalikannya dengan Undo selama sesi pengeditan.' + warning,
      action: 'Hapus halaman',
      target: page,
      returnFocus
    })) return;
    if (!manualDeletionAvailable() || !UIGEditorDeletion.canDeletePage(currentPrototypePages(), page)) return;
    // Capture the currently mounted canvas before changing the page list.
    const previous = editorHistorySuspended;
    editorHistorySuspended = true;
    try { persistCanvasPage(); } finally { editorHistorySuspended = previous; }
    const pages = currentPrototypePages().filter(name => name !== page);
    state.templatePages = [...pages];
    state.application = { ...(state.application || { generationMode: 'template' }), pages: [...pages],
      deletedTemplatePages: [...new Set([...(state.application?.deletedTemplatePages || []), page])] };
    if (state.customPages) delete state.customPages[page];
    if (state.currentPage === page) state.currentPage = pages[0];
    // Update already edited pages as well as the live preview. Parsing does
    // not execute template scripts or change the original template files.
    for (const [name, markup] of Object.entries(state.customPages || {})) {
      if (typeof markup !== 'string') continue;
      const bundled = markup.startsWith(bundledCanvasEditPrefix);
      const html = bundled ? markup.slice(bundledCanvasEditPrefix.length) : markup;
      const doc = new DOMParser().parseFromString(html, 'text/html');
      applyDeletedTemplatePages(doc, name, true);
      state.customPages[name] = (bundled ? bundledCanvasEditPrefix : '') + doc.body.innerHTML;
    }
    renderMockup(true);
    saveDraft();
  }
  $('#prototypePages').addEventListener('click', event => {
    const button = event.target.closest('[data-delete-page]');
    if (!button) return;
    event.preventDefault(); event.stopPropagation();
    deleteTemplatePage(button.dataset.deletePage, button.closest('details')?.querySelector('summary'));
    button.closest('details')?.removeAttribute('open');
  });
  function bindDeletedPageNavigation(doc) {
    if (!state.application?.deletedTemplatePages?.length) return;
    if (doc.__uigDeletedPageNavigation) return;
    doc.__uigDeletedPageNavigation = true;
    // Pendopo's React mount is detached for manual editing. Restore its
    // mobile navigation using the remaining project pages.
    let mobileMenu = null;
    if (state.type === 'pendoporasa') {
      const nav = doc.querySelector('nav[aria-label="Navigasi Utama"]');
      if (nav) {
        mobileMenu = doc.createElement('div');
        mobileMenu.dataset.uigEditorUi = 'deleted-page-menu';
        mobileMenu.className = 'md:hidden bg-[#2B1E17] px-4 py-3 space-y-1';
        mobileMenu.hidden = true;
        currentPrototypePages().forEach(page => {
          const link = doc.createElement('a');
          link.href = '#'; link.dataset.prototypePage = page; link.textContent = page;
          link.className = 'block px-3 py-2.5 rounded text-sm font-medium text-[#F5F5F5]';
          mobileMenu.appendChild(link);
        });
        nav.appendChild(mobileMenu);
      }
    }
    doc.addEventListener('click', event => {
      if ($('#generatorFlow').classList.contains('stage-edit')) return;
      const toggle = event.target.closest('button[aria-label*="menu navigasi"]');
      if (toggle && mobileMenu) {
        event.preventDefault(); event.stopPropagation();
        mobileMenu.hidden = !mobileMenu.hidden;
        toggle.setAttribute('aria-expanded', String(!mobileMenu.hidden));
        toggle.setAttribute('aria-label', mobileMenu.hidden ? 'Buka menu navigasi' : 'Tutup menu navigasi');
        return;
      }
      const link = event.target.closest('a[href],[data-proto-goto],[data-prototype-page]');
      if (!link) return;
      const target = UIGEditorDeletion.pageTarget(link, templateDeletionFiles(), doc.URL);
      if (!target || !currentPrototypePages().includes(target)) return;
      event.preventDefault(); event.stopPropagation();
      if (target === state.currentPage) { if (mobileMenu) mobileMenu.hidden = true; return; }
      persistCanvasNavigation(); state.currentPage = target; saveDraft(); renderMockup(true);
    }, true);
  }
  function prepareCanvasEditing(root) {
    UIGEditorTargets.prepare(root, state.type + '_' + (state.currentPage || 'Home'));
    if (state.templateReady && !isAiGeneratedProject()) UIGEditorDeletion.attachCardBalance(root);
    // Assign identities before the first snapshot so a moved node retains
    // its identity even when Undo restores its original parent.
    if (state.templateReady && !isAiGeneratedProject() && window.UIGHybridLayout) {
      root.querySelectorAll('section,main > header,main > footer,article,.mk-card,.mk-prod,.mk-post,.mk-work,[data-card],.card,[class*="product-card"],[class*="post-card"],h1,h2,h3,h4,h5,h6,p,img,.mk-img,button,a,li')
        .forEach(el => { if (UIGHybridLayout.kind(el)) ensureEditorIdentity(el); });
    }
    root.querySelectorAll(canvasTextSelector).forEach(el => {
      if (el.closest('[data-uig-editor-ui]')) return;
      const canEditNestedHeading = el.matches('h1,h2,h3,h4,h5,h6,p');
      if ((canEditNestedHeading || !el.children.length) && el.textContent.trim()) { el.contentEditable = 'true'; el.spellcheck = true; }
    });
    root.querySelectorAll(canvasCardSelector).forEach(el => {
      el.draggable = false;
      el.dataset.canvasDraggable = 'true';
    });
    if (!canvasBaselines.has(root)) canvasBaselines.set(root, cleanCanvasMarkup(root));
    if (!canvasLayouts.has(root) && window.UIGHybridLayout) {
      canvasLayouts.set(root, UIGHybridLayout.attach(root, {
        enabled: () => !targetPicker?.active && state.templateReady && !isAiGeneratedProject() && $('#generatorFlow').classList.contains('stage-edit'),
        identify: el => ensureEditorIdentity(el),
        select: el => selectCanvasElement(el, root),
        commit: el => {
          UIGEditorDeletion.markManualCardLayout(el);
          selectCanvasElement(el, root); persistCanvasPage();
        }
      }));
    }
    if (root.__uigenesisCanvasEditor) return;
    const documentRef = root.ownerDocument;
    if (documentRef !== document) {
      documentRef.addEventListener('wheel', cancelPendingEditorViewport, { passive: true, capture: true });
      documentRef.addEventListener('touchstart', cancelPendingEditorViewport, { passive: true, capture: true });
    }
    if (documentRef?.head && !documentRef.getElementById('uigenesisCanvasEditStyles')) {
      const style = documentRef.createElement('style');
      style.id = 'uigenesisCanvasEditStyles';
      style.textContent = '.canvas-selected-element{outline:2px solid #6d4aff!important;outline-offset:2px;cursor:grab!important}[data-canvas-draggable=true]{cursor:grab;touch-action:pan-y}[data-canvas-dragging=true]{z-index:2;opacity:.82;cursor:grabbing!important;box-shadow:0 12px 32px #17152230}';
      documentRef.head.appendChild(style);
    }
    const selectFromClick = event => {
      if (targetPicker?.active) return;
      if (!$('#generatorFlow').classList.contains('stage-edit')) return;
      const target = event.target;
      if (!root.contains(target) || target.closest('[data-uig-editor-ui]')) return;
      // Template actions (including inline onclick and hash navigation) must
      // not run while a user is selecting an editable element.
      if (state.templateReady && !isAiGeneratedProject()) {
        if (target.closest('a,button,form,[role=button]')) event.preventDefault();
        event.stopPropagation();
      }
      const photo = (event.detail ? canvasImageAt(target, root, event.clientX, event.clientY) : null) || canvasPhotoAt(target, root);
      // Lantera's mast and open canvas are transparent divs over the body.
      // Selecting their background must replace any previously selected section.
      const canvasBody = state.templateReady && state.type === 'lantera'
        && root === root.ownerDocument.body ? root : null;
      const element = photo || (UIGHybridLayout.kind(target) ? target : null)
        || target.closest(`${canvasMovableSelector},article,[data-card],section,header,nav`) || canvasBody;
      if (!element) return;
      selectCanvasElement(element, root);
      if (element.tagName === 'IMG' || photo === element) {
        // Image selection must not invoke the template's own click handlers.
        event.preventDefault();
        event.stopPropagation();
      }
      if (event.target.closest('a,button')) event.preventDefault();
    };
    if (state.templateReady && !isAiGeneratedProject()) observeCanvasSelection(root);
    documentRef.addEventListener('click', selectFromClick, true);
    root.addEventListener('input', () => {
      if (targetPicker?.active) return;
      if (selectedCanvasElement && root.contains(selectedCanvasElement)) updateCanvasInspector(selectedCanvasElement);
      groupEditorInput('canvas-content:' + (ensureEditorIdentity(selectedCanvasElement) || state.currentPage));
      persistCanvasPage();
    });
    root.addEventListener('keydown', event => editorHistoryShortcut(event, true));
    root.__uigenesisCanvasEditor = true;
  }
  canvasTextInput.addEventListener('input', () => {
    if (!selectedCanvasTextElement) return;
    selectedCanvasTextElement.textContent = canvasTextInput.value;
    canvasHtmlInput.value = selectedCanvasElement.outerHTML; persistCanvasPage();
  });
  canvasCssInput.addEventListener('input', () => {
    if (!selectedCanvasElement) return;
    selectedCanvasElement.style.cssText = canvasCssInput.value; canvasHtmlInput.value = selectedCanvasElement.outerHTML; persistCanvasPage();
  });
  $('#canvasTextColorInput').addEventListener('input', event => {
    if (!selectedCanvasElement) return;
    selectedCanvasElement.style.color = event.target.value; updateCanvasInspector(selectedCanvasElement); persistCanvasPage();
  });
  $('#canvasFillColorInput').addEventListener('input', event => {
    if (!selectedCanvasElement) return;
    if (selectedCanvasElement === selectedCanvasElement.ownerDocument.body && state.templateReady && state.type === 'lantera') {
      // Body attributes are outside the saved canvas markup. Store the page
      // background in the existing global color state so drafts restore it.
      setColor('background', event.target.value, 'picker');
      updateCanvasInspector(selectedCanvasElement);
      return;
    }
    selectedCanvasElement.style.backgroundColor = event.target.value; updateCanvasInspector(selectedCanvasElement); persistCanvasPage();
  });
  $('#canvasImageSourceInput').addEventListener('input', event => {
    if (!selectedCanvasElement) return;
    setCanvasImageSource(selectedCanvasElement, event.target.value);
    canvasHtmlInput.value = selectedCanvasElement.outerHTML; persistCanvasPage();
  });
  $('#canvasImageFileInput').addEventListener('change', event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !selectedCanvasElement) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) { toast('Pilih gambar PNG, JPG, atau WebP.', 'error'); return; }
    if (file.size > 4 * 1024 * 1024) { toast('Ukuran gambar maksimal 4 MB.', 'error'); return; }
    const target = selectedCanvasElement;
    const targetRoot = selectedCanvasRoot;
    const targetIsCurrent = () => {
      const frame = mockEl.querySelector('iframe[data-bundled-template], iframe[data-ai-code-page]');
      return $('#generatorFlow').classList.contains('stage-edit') && target?.isConnected
        && (frame ? frame.contentDocument?.body?.contains(target) : mockEl.contains(target));
    };
    if (!targetIsCurrent()) { toast('Pilih elemen gambar pada mockup terlebih dahulu.', 'error'); return; }
    void (async () => {
      try {
        const source = await uploadUserImage(file);
        if (!targetIsCurrent()) { toast('Elemen gambar sudah berubah. Pilih lagi lalu unggah gambarnya.', 'error'); return; }
        if (!setCanvasImageSource(target, source)) { toast('Pilih elemen gambar pada mockup terlebih dahulu.', 'error'); return; }
        selectedCanvasElement = target;
        selectedCanvasRoot = targetRoot;
        $('#canvasImageSourceInput').value = '';
        canvasHtmlInput.value = target.outerHTML;
        persistCanvasPage();
        toast('Gambar mockup diperbarui');
      } catch (error) { toast(error.message, 'error'); }
    })();
  });
  $('#applyCanvasHtmlBtn').addEventListener('click', () => {
    if (!selectedCanvasElement || selectedCanvasElement === selectedCanvasElement.ownerDocument.body) return;
    const replacement = safeCanvasElement(canvasHtmlInput.value, selectedCanvasElement.ownerDocument);
    if (!replacement) { toast('HTML tidak valid. Masukkan satu elemen utama.', 'error'); return; }
    const identity = ensureEditorIdentity(selectedCanvasElement);
    if (identity) replacement.setAttribute('data-uig-editor-id', identity);
    selectedCanvasElement.replaceWith(replacement);
    const root = selectedCanvasRoot || mockEl;
    prepareCanvasEditing(root); selectCanvasElement(replacement, root); persistCanvasPage();
  });
  $('#clearCanvasSelectionBtn').addEventListener('click', () => selectCanvasElement(null, mockEl));
  $('#canvasParentActions')?.addEventListener('click', event => {
    const button = event.target.closest('[data-select-parent]');
    if (!button || !selectedCanvasElement || !manualDeletionAvailable()) return;
    const root = selectedCanvasRoot || mockEl;
    const parent = UIGEditorDeletion.targetFor(selectedCanvasElement, root, button.dataset.selectParent);
    if (parent) selectCanvasElement(parent, root);
  });
  const categoryPalettes = {
    commerce: [2, 1, 5, 0], productivity: [0, 7, 6, 2], education: [4, 0, 3, 2], wellness: [3, 2, 0, 1],
    food: [1, 3, 5, 4], portfolio: [7, 4, 0, 6], content: [4, 5, 0, 3]
  };
  // Keep the first three indices stable for previously saved drafts.
  const stylePalettes = { modern: [0, 2, 7, 8, 9], playful: [4, 5, 0, 8, 9], elegant: [7, 6, 4, 8, 9], natural: [3, 1, 2, 8, 9], minimal: [7, 0, 2, 8, 9] };
  const stylePaletteNotes = {
    modern: 'warna tegas dan bersih dengan aksen seimbang',
    playful: 'warna lebih cerah dan ekspresif, tetap dipadukan dengan latar lembut',
    elegant: 'warna premium yang lembut dengan aksen hangat',
    natural: 'warna bumi, hijau, dan material alami',
    minimal: 'warna netral dan tenang dengan aksen seperlunya'
  };
  const stylePaletteThemes = {
    modern: [
      { name: 'Nusantara Modern', colors: { primary: '#456b78', secondary: '#a8c0bf', accent: '#d28d6e', background: '#f6f7f5', text: '#29373a' } },
      { name: 'Laut Modern', colors: { primary: '#3e718e', secondary: '#9bb9c9', accent: '#e5b278', background: '#f5f8fa', text: '#263943' } },
      { name: 'Mono Modern', colors: { primary: '#48535c', secondary: '#a7adb0', accent: '#c38e77', background: '#f5f5f2', text: '#2b2f32' } }
    ],
    playful: [
      { name: 'Sakura Ceria', colors: { primary: '#d6487f', secondary: '#ffc0d9', accent: '#7963d8', background: '#fff7fa', text: '#402633' } },
      { name: 'Senja Ceria', colors: { primary: '#e85d3f', secondary: '#ffc675', accent: '#5b69c9', background: '#fff8f0', text: '#3d2a25' } },
      { name: 'Nusantara Ceria', colors: { primary: '#3c8f86', secondary: '#f1b24a', accent: '#e47478', background: '#f6fcf8', text: '#263b36' } }
    ],
    elegant: [
      { name: 'Mono Elegan', colors: { primary: '#5b5147', secondary: '#b99a6c', accent: '#8f6c78', background: '#faf7f1', text: '#322d29' } },
      { name: 'Midnight Elegan', colors: { primary: '#9a91b8', secondary: '#779995', accent: '#d3a47d', background: '#1f2028', text: '#f1eee8' } },
      { name: 'Sakura Elegan', colors: { primary: '#9f6176', secondary: '#d2b4b7', accent: '#a88f76', background: '#faf5f3', text: '#34282b' } }
    ],
    natural: [
      { name: 'Hutan Natural', colors: { primary: '#4f6a4f', secondary: '#a7b897', accent: '#c48f69', background: '#f5f4ec', text: '#30372e' } },
      { name: 'Kopi Natural', colors: { primary: '#735540', secondary: '#c7aa83', accent: '#9c705a', background: '#f7f2e9', text: '#332b23' } },
      { name: 'Laut Natural', colors: { primary: '#557b76', secondary: '#b4c7b8', accent: '#be9877', background: '#f4f8f3', text: '#2d3834' } }
    ],
    minimal: [
      { name: 'Mono Minimal', colors: { primary: '#3d4144', secondary: '#b8bbba', accent: '#8a9ba1', background: '#f7f7f5', text: '#272b2d' } },
      { name: 'Nusantara Minimal', colors: { primary: '#51665e', secondary: '#c4c8bb', accent: '#a47e69', background: '#f6f6f1', text: '#2c332f' } },
      { name: 'Laut Minimal', colors: { primary: '#496673', secondary: '#b7c1c3', accent: '#b39b80', background: '#f6f7f7', text: '#2b3438' } }
    ]
  };
  const extraStyleThemes = {
    modern: [
      { name: 'Biru Kobalt', colors: { primary:'#2855a5', secondary:'#849cce', accent:'#e49b45', background:'#edf2fc', text:'#192a48' } },
      { name: 'Terakota Kota', colors: { primary:'#a54e36', secondary:'#cf9174', accent:'#356c68', background:'#f4e5d8', text:'#392721' } }
    ],
    playful: [
      { name:'Jeruk Tropis', colors:{primary:'#c44b24', secondary:'#f7aa41', accent:'#287d73', background:'#fff0cc', text:'#422917'} },
      { name:'Permen Langit', colors:{primary:'#5754b8', secondary:'#8db9e9', accent:'#d44e83', background:'#e7e7ff', text:'#27244b'} }
    ],
    elegant: [
      { name:'Hijau Zamrud', colors:{primary:'#276353', secondary:'#8caa91', accent:'#b99155', background:'#e7eee5', text:'#23362d'} },
      { name:'Anggur Senja', colors:{primary:'#a86d88', secondary:'#c29ca9', accent:'#d0ad76', background:'#342431', text:'#f5e8ed'} }
    ],
    natural: [
      { name:'Tanah Liat', colors:{primary:'#98543b', secondary:'#c99570', accent:'#62764c', background:'#efdfc9', text:'#38271e'} },
      { name:'Rawa Teduh', colors:{primary:'#40766a', secondary:'#7aa68e', accent:'#bb8c55', background:'#dcebe1', text:'#203b32'} }
    ],
    minimal: [
      { name:'Arang Dingin', colors:{primary:'#566575', secondary:'#95a2af', accent:'#647c91', background:'#e4eaf0', text:'#222d38'} },
      { name:'Pasir Hangat', colors:{primary:'#75604e', secondary:'#aa9681', accent:'#876f62', background:'#eee2d1', text:'#302820'} }
    ]
  };
  function legacyPaletteForStyle(style, index) {
    const indexes = stylePalettes[style] || stylePalettes.modern;
    const position = indexes.indexOf(index);
    return [...(stylePaletteThemes[style] || stylePaletteThemes.modern), ...(extraStyleThemes[style] || extraStyleThemes.modern)][position] || PRESETS[index];
  }
  const refinedColors = {
    modern: {
      2: {primary:'#275781', secondary:'#8fb9d7', accent:'#d48b47', background:'#dcebf5', text:'#183348'},
      7: {primary:'#4a5158', secondary:'#a0a3a1', accent:'#b17d62', background:'#e8e4dc', text:'#292d30'}
    },
    minimal: {
      0: {primary:'#51665e', secondary:'#a7b5a5', accent:'#a47e69', background:'#e5e9dd', text:'#2c332f'},
      2: {primary:'#496673', secondary:'#a2b8c5', accent:'#a99077', background:'#dce8ef', text:'#25343d'}
    }
  };
  function paletteForStyle(style, index) {
    const palette = legacyPaletteForStyle(style, index);
    const colors = refinedColors[style]?.[index];
    return colors ? { ...palette, colors } : palette;
  }
  const paletteOverrideKey = (style, index) => `${style}:${index}`;
  function paletteSwatches(palette) {
    return `<span class="palette-strip" aria-hidden="true">${COLOR_ROLES.map(role => `<i style="background:${palette.colors[role.key]}"></i>`).join('')}</span><small class="palette-context-note" hidden></small>`;
  }
  function paletteDetails(palette) {
    return `<details class="palette-details"><summary><span class="detail-open-label">Lihat detail warna</span><span class="detail-close-label">Tutup detail warna</span></summary><span class="palette-color-legend">${COLOR_ROLES.map(role => {
      const color = palette.colors[role.key];
      return `<span class="palette-color-label"><i aria-hidden="true" style="background:${color}"></i><span><small>${role.label}</small><b>${color.toUpperCase()}</b></span></span>`;
    }).join('')}</span></details>`;
  }
  function paletteContext(colors) {
    // Text and Background have a defined shared role in the palette.
    // Other component pairings depend on the actual rendered design.
    return PaletteSystem.checks(colors)[0].pass ? '' : 'Teks mungkin sulit dibaca pada latar ini.';
  }
  let communityPaletteDraft = null, communityPaletteEditIndex = null, communityActiveRole = 'primary';
  let communityDismissed = null;
  function getSelectedPalette() {
    const style = $('#appStyle').value;
    const key = paletteOverrideKey(style, selectedPalette);
    if (selectedPaletteSource === 'ai') return aiPaletteChoices[selectedPalette];
    return selectedPaletteSource === 'community' && communityPaletteOverrides[key]
      ? communityPaletteOverrides[key]
      : paletteForStyle(style, selectedPalette);
  }
  function renderBuiltInPalettes(style) {
    const indexes = stylePalettes[style] || stylePalettes.modern;
    const styleName = $('#appStyle').selectedOptions[0].textContent;
    $('#builtInPaletteNote').textContent = `Palet pilihan UIGenesis yang cocok untuk gaya ${styleName}.`;
    $('#builtInPaletteGallery').innerHTML = indexes.map((index, i) => {
      const key = paletteOverrideKey(style, index);
      const palette = communityPaletteOverrides[key] || paletteForStyle(style, index);
      const sourceName = communityPaletteOverrides[key] ? 'Palet kustom' : i === 0 ? 'Pilihan yang disarankan' : `Gaya ${styleName}`;
      return `<article class="palette-card-shell community-palette-item tw:grid tw:min-w-0 tw:content-start tw:gap-2">
        <button type="button" class="recommendation-card community-palette-card tw:grid tw:w-full tw:min-w-0 tw:content-start tw:gap-4 tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:p-4 tw:text-left tw:text-[var(--ink)] tw:transition tw:cursor-pointer tw:bg-[color-mix(in_srgb,var(--card)_90%,var(--brand)_3%)]" data-community-palette="${index}" aria-pressed="false">
          <span class="recommendation-heading tw:flex tw:items-center tw:justify-between tw:gap-2 tw:[&_b]:text-sm tw:[&_small]:mt-1 tw:[&_small]:block tw:[&_small]:text-[11px] tw:[&_small]:text-[var(--muted)]"><span><b>${escapeHtml(palette.name)}</b><small>${sourceName}</small></span><span class="recommendation-choice tw:flex-none tw:rounded-full tw:bg-[var(--surface)] tw:px-2 tw:py-1.5 tw:text-[10px] tw:font-bold tw:text-[var(--muted)]">Pilih palet</span></span>
          ${paletteSwatches(palette)}
        </button>
        ${paletteDetails(palette)}
        <button type="button" class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--primary-soft)] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer tw:whitespace-nowrap tw:transition hover:tw:border-[var(--primary)] hover:tw:bg-[var(--primary-soft)] community-palette-edit tw:justify-self-start" data-edit-community-palette="${index}">Edit palet ini</button>
      </article>`;
    }).join('');
  }
  function renderCommunityPaletteEditor() {
    const palette = communityPaletteDraft;
    if (!palette) return;
    const role = COLOR_ROLES.find(item => item.key === communityActiveRole) || COLOR_ROLES[0];
    const style = $('#appStyle').value;
    const themes = (stylePalettes[style] || stylePalettes.modern).map(index => paletteForStyle(style, index));
    const options = [...new Map(themes.map(preset => [preset.colors[role.key].toLowerCase(), { color: preset.colors[role.key], name: preset.name }])).values()];
    const editor = $('#communityPaletteEditor');
    editor.hidden = false;
    editor.innerHTML = `
      <div class="community-editor-head tw:mb-4 tw:flex tw:items-start tw:justify-between tw:gap-3"><div><span class="summary-kicker tw:text-[10px] tw:font-extrabold tw:tracking-[.12em] tw:text-[var(--brand)]">EDIT PALET UIGENESIS</span><h5 class="tw:my-1 tw:text-base">Sesuaikan ${escapeHtml(palette.name)}</h5><p class="muted tw:m-0">Pilih kelompok warna yang ingin diganti, lalu pilih warna penggantinya.</p></div><span class="palette-source-badge tw:flex-none tw:rounded-full tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:px-2.5 tw:py-[7px] tw:text-[10px] tw:font-bold tw:text-[var(--muted)]">Kustom</span></div>
      <div class="palette-role-grid tw:grid tw:grid-cols-5 tw:gap-2 tw:max-[640px]:grid-cols-2">${COLOR_ROLES.map(item => `<button type="button" class="palette-role-choice tw:flex tw:min-w-0 tw:items-center tw:gap-2 tw:cursor-pointer tw:rounded-[11px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:p-2.5 tw:text-left tw:text-[var(--ink)] ${item.key === role.key ? 'active' : ''}" data-palette-role="${item.key}" aria-pressed="${item.key === role.key}"><i class="tw:size-[30px] tw:shrink-0 tw:rounded-lg tw:border tw:border-solid tw:border-black/10" style="background:${palette.colors[item.key]}"></i><span class="tw:grid tw:min-w-0 tw:gap-[3px]"><b class="tw:text-[11px]">${item.label}</b><small class="tw:text-[9px] tw:text-[var(--muted)]">${palette.colors[item.key].toUpperCase()}</small></span>${item.key === role.key ? '<strong class="tw:ml-auto tw:text-[9px] tw:text-[var(--brand)]">Dipilih</strong>' : ''}</button>`).join('')}</div>
      <div class="palette-color-pool tw:mt-3.5 tw:rounded-xl tw:bg-[var(--background)] tw:p-3.5"><div class="palette-color-pool-head tw:mb-2.5 tw:flex tw:items-center tw:justify-between tw:gap-2.5"><b class="tw:text-xs">Warna pengganti untuk ${role.label}</b><span class="muted">Pilih salah satu warna</span></div><div class="palette-color-options tw:flex tw:flex-wrap tw:gap-2">${options.map(option => `<button type="button" class="palette-color-option tw:grid tw:grid-cols-[22px_auto] tw:items-center tw:gap-[7px] tw:cursor-pointer tw:rounded-[9px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-2 tw:py-1.5 tw:text-[var(--ink)] ${option.color.toLowerCase() === palette.colors[role.key].toLowerCase() ? 'active' : ''}" data-palette-color="${option.color}" title="${escapeHtml(option.name)} — ${option.color}" aria-label="Gunakan ${option.color} dari palet ${escapeHtml(option.name)}"><i class="tw:size-[22px] tw:rounded-md tw:border tw:border-solid tw:border-black/10" style="background:${option.color}"></i><span class="tw:text-[10px] tw:font-bold">${option.color.toUpperCase()}</span></button>`).join('')}</div></div>
      <div class="community-editor-actions tw:mt-3.5 tw:flex tw:justify-end tw:gap-2"><button type="button" class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[var(--primary)] hover:tw:bg-[var(--primary-soft)]" data-community-edit-cancel>Batal</button><button type="button" class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:bg-[var(--brand)] tw:text-[var(--text-primary)] tw:shadow-sm hover:tw:bg-[var(--primary-hover)]" data-community-edit-save>Selesai, gunakan palet</button></div>`;
    renderPaletteAdvice(editor);
  }
  function renderPaletteAdvice(editor) {
    const c = communityPaletteDraft.colors;
    const check = PaletteSystem.checks(c)[0];
    const key = PaletteSystem.roles.map(role => c[role].toLowerCase()).join(':');
    const suggested = PaletteSystem.suggestForeground(c.text, c.background);
    const advice = !check.pass && communityDismissed !== key
      ? `<div class="palette-advice" role="status"><span>Warna teks dapat sulit dibaca pada latar ini. Gunakan warna yang lebih jelas?</span><div><button type="button" data-palette-accept="${suggested}" data-suggest-role="text">Gunakan saran</button><button type="button" data-palette-dismiss>Tetap gunakan warna pilihan</button></div></div>`
      : '';
    editor.querySelector('.community-editor-actions').insertAdjacentHTML('beforebegin',
      `<label class="palette-custom-input">Warna ${COLOR_ROLES.find(r => r.key === communityActiveRole).label} <input type="color" data-palette-custom value="${c[communityActiveRole]}"></label>${advice}`);
  }
  function openCommunityPaletteEditor(index) {
    const style = $('#appStyle').value;
    if (!$('#generatorFlow').classList.contains('stage-palette') || !(stylePalettes[style] || []).includes(index)) return;
    const key = paletteOverrideKey(style, index);
    communityPaletteEditIndex = index;
    communityDismissed = null;
    communityPaletteDraft = clone(communityPaletteOverrides[key] || paletteForStyle(style, index));
    communityActiveRole = 'primary';
    renderCommunityPaletteEditor();
    $('#communityPaletteEditor').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function syncPaletteSelection() {
    $$('#recommendationList [data-recommendation]').forEach(card => {
      const active = ['recommendation', 'ai'].includes(selectedPaletteSource) && +card.dataset.recommendation === selectedPalette;
      card.classList.toggle('active', active);
      card.setAttribute('aria-pressed', active);
      card.querySelector('.recommendation-heading small').textContent = active ? 'Rekomendasi utama' : 'Pilihan alternatif';
      card.querySelector('.recommendation-choice').textContent = active ? '✓ Dipilih' : 'Pilih palet';
    });
    $$('#builtInPaletteGallery [data-community-palette]').forEach(card => {
      const active = selectedPaletteSource === 'community' && +card.dataset.communityPalette === selectedPalette;
      card.classList.toggle('active', active);
      card.setAttribute('aria-pressed', active);
      card.querySelector('.recommendation-choice').textContent = active ? '✓ Dipilih' : 'Pilih palet';
    });
    const selected = getSelectedPalette();
    $$('#recommendationSection .palette-context-note').forEach(note => {
      const message = note.closest('.recommendation-card')?.classList.contains('active') && selected?.colors
        ? paletteContext(selected.colors) : '';
      note.textContent = message;
      note.hidden = !message;
    });
  }
  // Meminta rekomendasi palet untuk formulir desain.
  async function showRecommendations() {
    const brief = briefValues();
    appBrief = {
      ...brief,
      ...(generatorMode === 'template' && state.selectedTemplateKey
        ? { generationMode: 'template', templateKey: state.selectedTemplateKey }
        : {})
    };
    Store.remove('uig_app_brief');
    state.brand = brief.name;
    syncControls(); renderMockup(true); saveDraft();
    setFlowStep('palette');
    const skeletonCard = '<div class="tw:grid tw:gap-4 tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:p-4" aria-hidden="true"><span class="tw:h-5 tw:w-2/3 tw:animate-pulse tw:rounded tw:bg-[var(--border)]"></span><span class="tw:h-3 tw:w-1/2 tw:animate-pulse tw:rounded tw:bg-[var(--border)]"></span><span class="tw:h-[126px] tw:animate-pulse tw:rounded-xl tw:bg-[var(--background)]"></span></div>';
    $('#recommendationList').setAttribute('aria-busy', 'true');
    $('#builtInPaletteGallery').setAttribute('aria-busy', 'true');
    $('#recommendationList').innerHTML = Array.from({ length: 3 }, () => skeletonCard).join('');
    $('#builtInPaletteGallery').innerHTML = Array.from({ length: 3 }, () => skeletonCard).join('');
    $('#recommendationNote').textContent = 'Sedang menyiapkan rekomendasi palet…';
    $('#builtInPaletteNote').textContent = 'Memuat palet yang sesuai dengan gaya desain Anda…';
    const button = $('#recommendBtn');
    const originalMarkup = button.innerHTML;
    button.disabled = true;
    button.textContent = 'AI sedang membuat palet…';
    aiPaletteChoices = [];
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 50000);
    try {
      const csrf = document.querySelector('meta[name="csrf-token"]')?.content;
      const response = await aiFetch(button.dataset.endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-CSRF-TOKEN': csrf || '' },
        body: JSON.stringify({
          style: brief.style,
          category: brief.category,
          app_name: brief.name,
          project_id: state.projectId || null,
          ...(generatorMode === 'template' && TEMPLATES[state.selectedTemplateKey]
            ? { template_name: TEMPLATES[state.selectedTemplateKey].label }
            : {})
        })
      });
      const result = await response.json();
      if (response.status === 429 && result.limit_reached) {
        updateMockupQuota(result.used, result.limit);
        $('#recommendationNote').textContent = result.message || 'Kuota mockup sudah habis. Upgrade akun untuk melanjutkan.';
        toast(result.message || 'Kuota mockup sudah habis. Upgrade akun untuk melanjutkan.', 'error');
        openModal('#upgradeModal');
        throw new Error(result.message || 'Kuota mockup sudah habis.');
      }
      if (!response.ok) throw new Error(result.message || 'AI belum bisa membuat palet.');
      if (PaletteSystem.uniquePalettes(result.palettes).length !== 3) throw new Error('Format palet dari AI tidak valid.');
      aiPaletteChoices = PaletteSystem.uniquePalettes(result.palettes);
      state.projectId = result.project_id || state.projectId || null;
      paletteChoices = [0, 1, 2];
      selectedPaletteSource = 'ai';
      Stats.bump('palettes', 1, { app_name: brief.name, category: brief.category, style: brief.style });
      $('#recommendationNote').textContent = generatorMode === 'template'
        ? `Palet dibuat AI berdasarkan kebutuhan dan diselaraskan dengan template ${state.selectedTemplateKey ? templateCatalogName(state.selectedTemplateKey) : 'pilihan Anda'}.`
        : 'Palet dibuat AI berdasarkan nama aplikasi, kategori, dan gaya desain Anda.';
    } catch (error) {
      aiPaletteChoices = [];
      paletteChoices = [];
      selectedPaletteSource = 'community';
      $('#recommendationNote').textContent = 'Rekomendasi AI belum tersedia. Pilih salah satu palet lokal di galeri UIGenesis.';
    } finally {
      clearTimeout(timeout);
      button.disabled = false;
      button.innerHTML = originalMarkup;
      $('#recommendationList').removeAttribute('aria-busy');
      $('#builtInPaletteGallery').removeAttribute('aria-busy');
    }
    selectedPalette = selectedPaletteSource === 'ai' ? paletteChoices[0] : (stylePalettes[brief.style] || stylePalettes.modern)[0];
    renderPaletteChoices(brief);
    saveDraft();
  }
  function renderPaletteChoices(brief) {
    renderBuiltInPalettes(brief.style);
    $('#recommendationList').innerHTML = paletteChoices.map((index, i) => {
      const p = aiPaletteChoices.length ? aiPaletteChoices[index] : paletteForStyle(brief.style, index);
      const active = ['ai', 'recommendation'].includes(selectedPaletteSource) && index === selectedPalette;
      return `<article class="palette-card-shell community-palette-item tw:grid tw:min-w-0 tw:content-start tw:gap-2"><button type="button" class="recommendation-card tw:grid tw:w-full tw:min-w-0 tw:content-start tw:gap-4 tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:p-4 tw:text-left tw:text-[var(--ink)] tw:cursor-pointer tw:transition ${active ? 'active' : ''}" data-recommendation="${index}" aria-pressed="${active}">
        <span class="recommendation-heading tw:flex tw:items-center tw:justify-between tw:gap-2 tw:[&_b]:text-sm tw:[&_small]:mt-1 tw:[&_small]:block tw:[&_small]:text-[11px] tw:[&_small]:text-[var(--muted)]"><span><b>${escapeHtml(p.name)}</b><small>${active ? 'Rekomendasi utama' : 'Pilihan alternatif'}</small></span><span class="recommendation-choice tw:flex-none tw:rounded-full tw:bg-[var(--surface)] tw:px-2 tw:py-1.5 tw:text-[10px] tw:font-bold tw:text-[var(--muted)]">${active ? '✓ Dipilih' : 'Pilih palet'}</span></span>
        ${paletteSwatches(p)}
      </button>${paletteDetails(p)}</article>`;
    }).join('');
    syncPaletteSelection();
    $('#prepareDesignBtn').disabled = false;
  }
  function restorePaletteUi(payload) {
    const ui = payload.paletteUi;
    const brief = briefValues();
    paletteChoices = Array.isArray(ui?.choices) ? [...ui.choices] : [];
    aiPaletteChoices = Array.isArray(ui?.aiChoices) ? clone(ui.aiChoices) : [];
    communityPaletteOverrides = ui?.overrides ? clone(ui.overrides) : {};
    selectedPaletteSource = ui?.source || 'recommendation';
    selectedPalette = ui?.selected ?? null;
    if (ui && !ui.version) {
      // Preserve the exact colors referenced by older saved palette indices.
      for (const index of (stylePalettes[brief.style] || stylePalettes.modern).slice(0, 3)) {
        const key = paletteOverrideKey(brief.style, index);
        if (!communityPaletteOverrides[key]) communityPaletteOverrides[key] = clone(legacyPaletteForStyle(brief.style, index));
      }
      if (selectedPaletteSource === 'recommendation' && !aiPaletteChoices.length) {
        selectedPaletteSource = 'community';
        paletteChoices = [];
      }
    }
    if (!['palette', 'design'].includes(payload.flowStep)) return;
    if (!paletteChoices.length && selectedPaletteSource !== 'community') {
      paletteChoices = [...(stylePalettes[brief.style] || stylePalettes.modern)];
      selectedPalette = paletteChoices[0];
      selectedPaletteSource = 'recommendation';
      if (payload.state?.selectedPalette?.colors) {
        communityPaletteOverrides[paletteOverrideKey(brief.style, selectedPalette)] = clone(payload.state.selectedPalette);
        selectedPaletteSource = 'community';
      }
    }
    renderPaletteChoices(brief);
    $('#recommendationNote').textContent = 'Pilihan palet dari draft dipulihkan.';
    if (payload.flowStep === 'design' && getSelectedPalette()) {
      renderDesignSummary(brief, getSelectedPalette(), payload.state?.selectedTemplateKey || payload.appBrief?.templateKey);
    }
  }
  $('#recommendBtn').addEventListener('click', async () => {
    if (state.templatePending && generatorMode === 'template') {
      const brief = briefValues();
      if (!brief.name.trim()) {
        toast('Isi nama proyek terlebih dahulu.', 'error');
        $('#appNameInput').focus();
        return;
      }
      const templateKey = state.selectedTemplateKey || state.type;
      const wasReady = state.templateReady;
      state.brand = brief.name.trim();
      state.templatePages = wasReady && state.templatePages?.length
        ? [...state.templatePages] : [...(TEMPLATES[templateKey]?.pages || ['Home'])];
      state.currentPage = state.templatePages.includes(state.currentPage) ? state.currentPage : state.templatePages[0];
      state.templateReady = true;
      state.templatePending = false;
      state.selectedTemplateKey = templateKey;
      state.application = { ...(state.application || appBrief), ...(wasReady ? {} : brief), name: state.brand, pages: [...state.templatePages], generationMode: 'template', templateKey };
      if (!wasReady) { state.customPages = {}; state.customHtml = null; }
      appBrief = { ...state.application };
      generatorMode = 'template';
      syncControls(); syncSwatches(); applyColors();
      renderMockup(true); saveDraft();
      Stats.bump('mockups', 1, { project_id: editingId || null, category: brief.category, style: brief.style, source: 'template' });
      setFlowStep('mockup');
      resetTemplateEntryScroll(mockEl);
      toast(`${templateCatalogName(templateKey)} siap. Anda dapat mengedit halaman dan warna elemen di pratinjau.`);
      return;
    }
    if (!$('#appCategory').value || !$('#appStyle').value || !$$('#pageOptions input:checked').length) {
      toast('Pilih kategori, gaya desain, dan minimal satu halaman terlebih dahulu.', 'error');
      return;
    }
    await showRecommendations();
  });
  $('#backToBriefBtn').addEventListener('click', () => setFlowStep('form'));
  $('#recommendationList').addEventListener('click', e => {
    const card = e.target.closest('[data-recommendation]');
    if (!card) return;
    selectedPalette = +card.dataset.recommendation;
    selectedPaletteSource = aiPaletteChoices.length ? 'ai' : 'recommendation';
    syncPaletteSelection();
    saveDraft(true);
  });
  $('#builtInPaletteGallery').addEventListener('click', e => {
    const editButton = e.target.closest('[data-edit-community-palette]');
    if (editButton) {
      openCommunityPaletteEditor(+editButton.dataset.editCommunityPalette);
      return;
    }
    const card = e.target.closest('[data-community-palette]');
    if (!card) return;
    selectedPalette = +card.dataset.communityPalette;
    selectedPaletteSource = 'community';
    syncPaletteSelection();
    saveDraft(true);
  });
  $('#communityPaletteEditor').addEventListener('click', e => {
    const roleButton = e.target.closest('[data-palette-role]');
    if (roleButton) {
      communityActiveRole = roleButton.dataset.paletteRole;
      renderCommunityPaletteEditor();
      return;
    }
    const colorButton = e.target.closest('[data-palette-color]');
    if (colorButton && communityPaletteDraft) {
      communityPaletteDraft.colors[communityActiveRole] = colorButton.dataset.paletteColor;
      communityDismissed = null;
      renderCommunityPaletteEditor();
      return;
    }
    if (communityPaletteDraft && e.target.closest('[data-palette-accept]')) {
      const suggestion = e.target.closest('[data-palette-accept]');
      communityPaletteDraft.colors[suggestion.dataset.suggestRole] = suggestion.dataset.paletteAccept;
      communityDismissed = null;
      renderCommunityPaletteEditor();
      return;
    }
    if (communityPaletteDraft && e.target.closest('[data-palette-dismiss]')) {
      const c = communityPaletteDraft.colors;
      communityDismissed = PaletteSystem.roles.map(role => c[role].toLowerCase()).join(':');
      renderCommunityPaletteEditor();
      return;
    }
    if (e.target.closest('[data-community-edit-cancel]')) {
      communityPaletteDraft = null;
      communityPaletteEditIndex = null;
      $('#communityPaletteEditor').hidden = true;
      $('#communityPaletteEditor').innerHTML = '';
      return;
    }
    if (e.target.closest('[data-community-edit-save]') && communityPaletteDraft) {
      const index = communityPaletteEditIndex;
      const baseName = paletteForStyle($('#appStyle').value, index).name;
      communityPaletteOverrides[paletteOverrideKey($('#appStyle').value, index)] = { name: `${baseName} (Kustom)`, colors: { ...communityPaletteDraft.colors } };
      selectedPalette = index;
      selectedPaletteSource = 'community';
      communityPaletteDraft = null;
      communityPaletteEditIndex = null;
      $('#communityPaletteEditor').hidden = true;
      $('#communityPaletteEditor').innerHTML = '';
      renderPaletteChoices(briefValues());
      saveDraft(true);
      toast('Palet kustom siap digunakan');
    }
  });
  $('#communityPaletteEditor').addEventListener('change', e => {
    if (!e.target.matches('[data-palette-custom]') || !communityPaletteDraft || !PaletteSystem.validHex(e.target.value)) return;
    communityPaletteDraft.colors[communityActiveRole] = e.target.value;
    communityDismissed = null;
    renderCommunityPaletteEditor();
  });
  $('#prepareDesignBtn').addEventListener('click', async () => {
    if (selectedPalette == null) return;
    const button = $('#prepareDesignBtn');
    const originalText = button.textContent;
    const brief = briefValues();
    const palette = getSelectedPalette();
    const paletteKey = paletteOverrideKey(brief.style, selectedPalette);
    const templateKey = generatorMode === 'template' ? state.selectedTemplateKey || appBrief.templateKey : null;
    const source = selectedPaletteSource === 'ai'
      ? (palette.customized ? 'custom' : 'ai')
      : selectedPaletteSource === 'community' && communityPaletteOverrides[paletteKey]
        ? 'custom'
        : 'library';
    button.disabled = true;
    button.textContent = 'Menyimpan palet…';
    try {
      const csrf = document.querySelector('meta[name="csrf-token"]')?.content;
      const response = await fetch(button.dataset.saveEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-CSRF-TOKEN': csrf || '' },
        body: JSON.stringify({ name: palette.name, style: brief.style, source, palette_id: palette.id || null, colors: palette.colors })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Palet belum dapat disimpan ke database.');
      state.paletteId = result.palette_id;
      state.selectedPalette = palette;
      saveDraft();
    } catch (error) {
      toast(error.message || 'Palet belum dapat disimpan ke database.', 'error');
      return;
    } finally {
      button.disabled = false;
      button.textContent = originalText;
    }
    renderDesignSummary(brief, palette, templateKey);
    setFlowStep('design');
  });
  function renderDesignSummary(brief, palette, templateKey) {
    const labelFor = (selector, value) => [...$(selector).options].find(option => option.value === value)?.textContent || value || 'Belum dipilih';
    const category = labelFor('#appCategory', brief.category);
    const style = labelFor('#appStyle', brief.style);
    const list = items => items.length
      ? `<div class="summary-tags tw:flex tw:flex-wrap tw:gap-2">${items.map(item => `<span class="tw:rounded-full tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--primary-soft)] tw:px-3 tw:py-2 tw:text-[13px] tw:leading-[1.35] tw:text-[var(--text-primary)]">${escapeHtml(item)}</span>`).join('')}</div>`
      : '<span class="summary-empty tw:text-sm tw:text-[var(--muted)]">Belum ada pilihan</span>';
    $('#designSummary').innerHTML = `
      <div class="design-summary-head tw:flex tw:items-center tw:justify-between tw:gap-3 tw:border-b tw:border-solid tw:border-[var(--line)] tw:py-3.5"><span class="summary-kicker tw:text-xs tw:font-extrabold tw:tracking-[.1em] tw:text-[var(--brand)]">RINGKASAN DESAIN</span></div>
      <div class="design-summary-grid tw:grid tw:grid-cols-2 tw:gap-3.5 tw:py-4 tw:pb-5 tw:max-[640px]:gap-2.5">
        <section class="design-summary-item tw:flex tw:min-h-[88px] tw:min-w-0 tw:flex-col tw:justify-center tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-5 tw:py-[18px] tw:shadow-sm"><small class="tw:mb-2 tw:text-[13px] tw:leading-[1.4] tw:text-[var(--text-secondary)]">Nama aplikasi</small><strong class="tw:break-words tw:text-base tw:leading-[1.45] tw:text-[var(--text-primary)]">${escapeHtml(brief.name)}</strong></section>
        <section class="design-summary-item tw:flex tw:min-h-[88px] tw:min-w-0 tw:flex-col tw:justify-center tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-5 tw:py-[18px] tw:shadow-sm"><small class="tw:mb-2 tw:text-[13px] tw:leading-[1.4] tw:text-[var(--text-secondary)]">Kategori</small><strong class="tw:break-words tw:text-base tw:leading-[1.45] tw:text-[var(--text-primary)]">${escapeHtml(category)}</strong></section>
        <section class="design-summary-item tw:flex tw:min-h-[88px] tw:min-w-0 tw:flex-col tw:justify-center tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-5 tw:py-[18px] tw:shadow-sm"><small class="tw:mb-2 tw:text-[13px] tw:leading-[1.4] tw:text-[var(--text-secondary)]">Gaya desain</small><strong class="tw:break-words tw:text-base tw:leading-[1.45] tw:text-[var(--text-primary)]">${escapeHtml(style)}</strong></section>
        ${templateKey && TEMPLATES[templateKey] ? `<section class="design-summary-item tw:flex tw:min-h-[88px] tw:min-w-0 tw:flex-col tw:justify-center tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-5 tw:py-[18px] tw:shadow-sm"><small class="tw:mb-2 tw:text-[13px] tw:leading-[1.4] tw:text-[var(--text-secondary)]">Template acuan</small><strong class="tw:break-words tw:text-base tw:leading-[1.45] tw:text-[var(--text-primary)]">${escapeHtml(templateCatalogName(templateKey))}</strong></section>` : ''}
        <section class="design-summary-item tw:flex tw:min-h-[88px] tw:min-w-0 tw:flex-col tw:justify-center tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-5 tw:py-[18px] tw:shadow-sm"><small class="tw:mb-2 tw:text-[13px] tw:leading-[1.4] tw:text-[var(--text-secondary)]">Struktur situs</small><strong class="tw:break-words tw:text-base tw:leading-[1.45] tw:text-[var(--text-primary)]">${brief.site_structure === 'single_page' ? 'Satu halaman (scroll)' : 'Halaman terpisah'}</strong></section>
        <section class="design-summary-item summary-wide tw:col-span-full tw:min-h-0 tw:flex tw:min-w-0 tw:flex-col tw:justify-center tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-5 tw:py-[18px] tw:shadow-sm"><small class="tw:mb-2 tw:text-[13px] tw:leading-[1.4] tw:text-[var(--text-secondary)]">${brief.site_structure === 'single_page' ? 'Bagian' : 'Halaman'} yang dibutuhkan · ${brief.pages.length}</small>${list(brief.pages)}</section>
        <section class="design-summary-item summary-wide tw:col-span-full tw:min-h-0 tw:flex tw:min-w-0 tw:flex-col tw:justify-center tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-5 tw:py-[18px] tw:shadow-sm"><small class="tw:mb-2 tw:text-[13px] tw:leading-[1.4] tw:text-[var(--text-secondary)]">Fitur yang dibutuhkan · ${brief.features.length}</small>${list(brief.features)}</section>
        <section class="design-summary-item summary-wide tw:col-span-full tw:min-h-0 tw:flex tw:min-w-0 tw:flex-col tw:justify-center tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-5 tw:py-[18px] tw:shadow-sm"><small class="tw:mb-2 tw:text-[13px] tw:leading-[1.4] tw:text-[var(--text-secondary)]">Palet warna terpilih</small><strong class="tw:break-words tw:text-base tw:leading-[1.45] tw:text-[var(--text-primary)]">${escapeHtml(palette.name)}</strong><div class="summary-palette tw:mt-3.5 tw:flex tw:gap-3.5 tw:max-[640px]:gap-2.5">${COLOR_ROLES.map(role => `<span class="tw:grid tw:justify-items-center tw:gap-1.5 tw:text-[11px] tw:text-[var(--muted)]" title="${role.label}: ${palette.colors[role.key]}"><i class="tw:size-[38px] tw:rounded-[11px] tw:border tw:border-solid tw:border-black/10" style="background:${palette.colors[role.key]}"></i><small>${role.label}</small></span>`).join('')}</div></section>
      </div>`;
  }
  $('#backToPaletteBtn').addEventListener('click', () => setFlowStep('palette'));
  let mockupProgressTimer = null;
  $('#buildAppBtn').addEventListener('click', async () => {
    if (selectedPalette == null) return;
    const button = $('#buildAppBtn');
    const originalMarkup = button.innerHTML;
    button.disabled = true;
    const brief = briefValues();
    const palette = getSelectedPalette();
    const templateKey = generatorMode === 'template' ? state.selectedTemplateKey || appBrief.templateKey : null;
    if (templateKey) {
      if (!brief.name.trim()) {
        toast('Isi nama aplikasi terlebih dahulu.', 'error');
        $('#appNameInput').focus();
        button.disabled = false;
        button.innerHTML = originalMarkup;
        return;
      }
      try {
        state.brand = brief.name;
        state.templatePages = state.templateReady
          ? [...(state.templatePages || TEMPLATES[templateKey]?.pages || brief.pages)]
          : [...brief.pages];
        state.currentPage = state.templateReady && state.templatePages.includes(state.currentPage)
          ? state.currentPage
          : (state.templatePages[0] || 'Home');
        state.templateReady = true;
        state.templatePending = false;
        state.application = { ...(state.application || {}), ...brief, pages: [...state.templatePages], generationMode: 'template', templateKey };
        if (!state.customPages) state.customPages = {};
        state.colors = { ...palette.colors };
        state.mode = Color.isDark(state.colors.background) ? 'dark' : 'light';
        syncControls(); syncSwatches(); applyColors(); saveDraft();
        renderMockup(true); saveDraft();
        Stats.bump('mockups', 1, { project_id: editingId || null, category: brief.category, style: brief.style, source: 'template' });
        setFlowStep('mockup');
        toast(`${templateCatalogName(templateKey)} siap. Template tidak memakai generate AI.`);
      } catch (error) {
        toast(error.message || 'Template belum dapat dibuka.', 'error');
      } finally {
        button.disabled = false;
        button.innerHTML = originalMarkup;
      }
      return;
    }
    button.textContent = 'AI sedang membuat halaman dan gambar…';
    // Jangan autosave hasil sementara di atas desain yang sudah valid.
    const previousDesign = state.templateReady || state.application?.aiMockup?.pages?.some(page =>
      typeof page.html === 'string' && page.html.trim()) ? structuredClone(state) : null;
    const restorePreviousDesign = () => {
      if (!previousDesign) return false;
      state = previousDesign;
      syncControls(); syncSwatches(); applyColors(); renderPageSwitcher(); renderMockup(true);
      setFlowStep('finished');
      return true;
    };
    setFlowStep('mockup');
    $('#mockupLoadingSkeleton').hidden = false;
    const progress = $('#mockupProgress');
    const elapsed = $('#mockupProgressElapsed');
    const streamStatus = $('#mockupStreamStatus');
    const streamLabel = $('#mockupStreamLabel');
    const streamCount = $('#mockupStreamCount');
    $('#mockupProgressLabel').textContent = 'AI sedang menyusun halaman dan gambar';
    progress.hidden = false;
    streamStatus.hidden = false;
    $('#mockupRetryBtn').hidden = true;
    streamLabel.textContent = 'Menghubungi AI…';
    streamCount.textContent = '';
    const startedAt = Date.now();
    const updateElapsed = () => {
      const seconds = Math.floor((Date.now() - startedAt) / 1000);
      const time = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
      elapsed.textContent = time;
      $('#mockupSkeletonElapsed').textContent = time;
      const streamElapsed = $('#mockupStreamElapsed');
      if (streamElapsed) streamElapsed.textContent = time;
    };
    updateElapsed();
    clearInterval(mockupProgressTimer);
    mockupProgressTimer = setInterval(updateElapsed, 1000);
    try {
      const csrf = document.querySelector('meta[name="csrf-token"]')?.content;
      const response = await aiFetch(button.dataset.aiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/x-ndjson, application/json', 'X-CSRF-TOKEN': csrf || '' },
        body: JSON.stringify({
          app_name: brief.name,
          category: brief.category,
          style: brief.style,
          site_structure: brief.site_structure,
          pages: brief.pages,
          features: brief.features,
          palette,
          project_id: state.projectId || null,
        })
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        if (response.status === 429 && result.limit_reached) {
          updateMockupQuota(result.used, result.limit);
          openModal('#upgradeModal');
          setFlowStep('design');
          return;
        }
        throw new Error(result.message || 'Mockup AI belum dapat dibuat.');
      }
      if (!response.body?.getReader) throw new Error('Browser tidak mendukung progres generate bertahap.');

      const typeByCategory = { commerce: 'velora', productivity: 'hollr', education: 'smacendikia', wellness: 'fitness', food: 'pendoporasa', portfolio: 'maribertemu', content: 'lantera' };
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffered = '';
      let streamError = null;
      let streamCompleted = false;
      const initializeStream = event => {
        updateMockupQuota(event.used, event.limit);
        state.brand = brief.name;
        state.type = validTemplateType(typeByCategory[brief.category]);
        state.templateReady = false;
        state.templatePending = false;
        state.projectId = event.project_id || state.projectId || null;
        state.application = {
          ...brief,
          aiMockup: { pages: [], isGenerating: true, generationComplete: false },
          generationMode: 'ai',
        };
        state.currentPage = brief.pages[0] || 'Home';
        state.customPages = {};
        state.customHtml = null;
        applyPreset(selectedPalette);
        state.colors = { ...palette.colors };
        state.mode = Color.isDark(state.colors.background) ? 'dark' : 'light';
        syncControls(); syncSwatches(); applyColors();
        if (!previousDesign) saveDraft();
      };
      const receivePage = (event, withImage) => {
        const pages = state.application?.aiMockup?.pages || [];
        const pageIndex = pages.findIndex(page => page.name === event.page?.name);
        if (!event.page || pageIndex < 0 && pages.some(page => page.name === event.page.name)) return;
        if (pageIndex >= 0) pages[pageIndex] = event.page;
        else pages.push(event.page);
        state.application.aiMockup.pages = pages;
        state.application.aiMockup.progress = { completed: pages.length, total: brief.pages.length };
        if (!pages.some(page => page.name === state.currentPage)) state.currentPage = pages[0]?.name || brief.pages[0];
        $('#mockupLoadingSkeleton').hidden = pages.length > 0;
        streamStatus.hidden = false;
        streamLabel.textContent = withImage
          ? `Visual halaman “${event.page.name}” siap`
          : `Halaman “${event.page.name}” siap di pratinjau`;
        streamCount.textContent = `${pages.length} / ${brief.pages.length} halaman`;
        renderPageSwitcher();
        renderMockup(true);
        if (!previousDesign) saveDraft();
      };
      const handleStreamEvent = event => {
        if (event.type === 'start') initializeStream(event);
        else if (event.type === 'page-start') {
          streamStatus.hidden = false;
          streamLabel.textContent = `Sedang membuat halaman “${event.name}”…`;
          streamCount.textContent = `${event.index} / ${event.total} halaman`;
        }
        else if (event.type === 'page') receivePage(event, false);
        else if (event.type === 'image') receivePage(event, true);
        else if (event.type === 'images-start') {
          streamStatus.hidden = false;
          streamLabel.textContent = 'Semua halaman sudah tampil. AI sedang menyiapkan gambar…';
          streamCount.textContent = `${event.total} visual`;
        }
        else if (event.type === 'error') {
          streamError = event.message || 'Mockup AI belum dapat dibuat.';
          if (Number.isFinite(Number(event.used))) updateMockupQuota(Number(event.used), event.limit ?? null);
        }
        else if (event.type === 'complete') {
          streamCompleted = true;
          updateMockupQuota(event.used, event.limit);
        }
      };
      const consumeLines = chunk => {
        buffered += chunk;
        const lines = buffered.split('\n');
        buffered = lines.pop() || '';
        for (const line of lines) {
          if (line.trim()) handleStreamEvent(JSON.parse(line));
        }
      };
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        consumeLines(decoder.decode(value, { stream: true }));
      }
      consumeLines(decoder.decode());
      if (buffered.trim()) handleStreamEvent(JSON.parse(buffered));

      if (streamError) {
        if (restorePreviousDesign()) {
          toast(streamError + ' Desain sebelumnya tetap tersedia.', 'error');
          return;
        }
        const partialPages = state.application?.aiMockup?.pages || [];
        if (partialPages.length) {
          state.application.aiMockup.isGenerating = false;
          state.application.aiMockup.generationComplete = false;
          streamLabel.textContent = `${partialPages.length} dari ${brief.pages.length} halaman tersimpan sebagai draft. Pembuatan belum selesai.`;
          streamCount.textContent = `${partialPages.length} / ${brief.pages.length} halaman`;
          $('#mockupRetryBtn').hidden = false;
          renderPageSwitcher(); saveDraft(); setFlowStep('mockup');
        } else {
          streamStatus.hidden = true;
          setFlowStep('design');
        }
        toast(streamError, 'error');
        return;
      }
      if (!streamCompleted) throw new Error('Koneksi generate terputus sebelum semua halaman selesai.');
      if ((state.application?.aiMockup?.pages || []).length !== brief.pages.length) {
        throw new Error('Sebagian halaman belum diterima. Hasilnya tersimpan sementara sebagai draft.');
      }

      state.application.aiMockup.isGenerating = false;
      state.application.aiMockup.generationComplete = true;
      state.application.aiMockup.progress = { completed: brief.pages.length, total: brief.pages.length };
      streamStatus.hidden = true;
      $('#mockupRetryBtn').hidden = true;
      $('#mockupLoadingSkeleton').hidden = true;
      state.currentPage = brief.pages[0] || state.currentPage;
      syncControls(); syncSwatches(); applyColors();
      renderPageSwitcher(); renderMockup(true);
      Stats.bump('mockups', 1, { project_id: editingId || null, category: brief.category, style: brief.style });
      setFlowStep('finished');
      saveDraft();
      toast('Semua halaman mockup AI selesai dibuat');
    } catch (error) {
      if (restorePreviousDesign()) {
        toast((error.message || 'Mockup AI belum dapat dibuat.') + ' Desain sebelumnya tetap tersedia.', 'error');
        return;
      }
      const partialPages = state.application?.aiMockup?.pages || [];
      if (partialPages.length) {
        state.application.aiMockup.isGenerating = false;
        state.application.aiMockup.generationComplete = false;
        streamLabel.textContent = `${partialPages.length} dari ${brief.pages.length} halaman tersimpan sebagai draft. Koneksi terputus.`;
        $('#mockupRetryBtn').hidden = false;
        renderPageSwitcher(); saveDraft(); setFlowStep('mockup');
      } else setFlowStep('design');
      toast(error.message || 'Mockup AI belum dapat dibuat. Coba lagi.', 'error');
    } finally {
      clearInterval(mockupProgressTimer);
      mockupProgressTimer = null;
      progress.hidden = true;
      if (!state.application?.aiMockup?.isGenerating) $('#mockupLoadingSkeleton').hidden = true;
      button.disabled = false;
      button.innerHTML = originalMarkup;
    }
  });
  $('#mockupRetryBtn').addEventListener('click', () => {
    $('#mockupRetryBtn').hidden = true;
    setFlowStep('design');
  });
  $('#regenerateAiPageBtn').addEventListener('click', async event => {
    const application = state.application;
    const aiMockup = application?.aiMockup;
    const targetPage = state.currentPage;
    const pages = application?.pages || aiMockup?.pages?.map(page => page.name) || [];
    if (!isAiGeneratedProject() || !aiMockup || aiMockup.isGenerating || aiMockup.isRegenerating) return;
    if (!pages.includes(targetPage) || !aiMockup.pages?.some(page => page.name === targetPage)) {
      toast('Pilih halaman yang sudah selesai dibuat terlebih dahulu.', 'error');
      return;
    }
    if (!confirm('Buat ulang halaman “' + targetPage + '”? Tindakan ini menggunakan 1 kuota mockup jika berhasil.')) return;

    const button = event.currentTarget;
    const generateButton = $('#buildAppBtn');
    const endpoint = generateButton?.dataset.aiEndpoint;
    if (!endpoint) {
      toast('Layanan pembuatan AI belum tersedia.', 'error');
      return;
    }

    const paletteColors = { ...PRESETS[0].colors, ...(state.colors || {}) };
    const palette = {
      name: state.selectedPalette?.name || 'Palet proyek',
      colors: Object.fromEntries(['primary', 'secondary', 'accent', 'background', 'text'].map(key => [key, paletteColors[key]])),
    };
    const brief = {
      app_name: application.name || application.app_name || state.brand || 'Proyek UIGenesis',
      category: application.category || $('#appCategory').value,
      style: application.style || $('#appStyle').value,
      site_structure: application.site_structure || 'multi_page',
      pages,
      features: application.features || [],
      palette,
      project_id: state.projectId || null,
      regenerate_page: targetPage,
      existing_image_url: aiMockup.pages.find(page => page.name === targetPage)?.image_url || null,
    };
    aiMockup.isRegenerating = true;
    button.disabled = true;
    button.innerHTML = '<i data-icon="wand"></i>Membuat ulang halaman…';
    hydrateIcons(button);

    const status = $('#mockupStreamStatus');
    const label = $('#mockupStreamLabel');
    const count = $('#mockupStreamCount');
    const elapsed = $('#mockupStreamElapsed');
    status.hidden = false;
    $('#mockupRetryBtn').hidden = true;
    label.textContent = `AI sedang membuat ulang halaman “${targetPage}”…`;
    count.textContent = '1 halaman';
    const startedAt = Date.now();
    const previousPage = aiMockup.pages.find(page => page.name === targetPage);
    const updateElapsed = () => {
      const seconds = Math.floor((Date.now() - startedAt) / 1000);
      elapsed.textContent = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
    };
    updateElapsed();
    const timer = setInterval(updateElapsed, 1000);
    let streamError = null;
    let streamCompleted = false;
    let receivedPage = false;

    try {
      const response = await aiFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/x-ndjson, application/json', 'X-CSRF-TOKEN': csrfToken() },
        body: JSON.stringify(brief),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        if (response.status === 429 && result.limit_reached) {
          updateMockupQuota(result.used, result.limit);
          openModal('#upgradeModal');
        }
        throw new Error(result.message || 'Halaman belum dapat dibuat ulang.');
      }
      if (!response.body?.getReader) throw new Error('Browser tidak mendukung progres generate bertahap.');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffered = '';
      const handleEvent = event => {
        if (event.type === 'start') {
          updateMockupQuota(event.used, event.limit);
          state.projectId = event.project_id || state.projectId;
        } else if (event.type === 'page-start') {
          label.textContent = `Sedang membuat ulang halaman “${event.name}”…`;
          count.textContent = '1 halaman';
        } else if (event.type === 'page') {
          label.textContent = `Struktur halaman “${targetPage}” siap. AI sedang menyiapkan visual…`;
        } else if (event.type === 'image' && event.page?.name === targetPage) {
          const currentPages = [...(state.application?.aiMockup?.pages || [])];
          const pageIndex = currentPages.findIndex(page => page.name === targetPage);
          if (pageIndex < 0) throw new Error('Halaman proyek tidak ditemukan. Muat ulang proyek lalu coba lagi.');
          currentPages[pageIndex] = event.page;
          state.application.aiMockup.pages = currentPages;
          state.currentPage = targetPage;
          receivedPage = true;
          label.textContent = `Halaman “${targetPage}” berhasil dibuat ulang.`;
          count.textContent = 'Selesai';
          renderPageSwitcher();
          renderMockup(true);
          saveDraft();
        } else if (event.type === 'error') {
          streamError = event.message || 'Halaman belum dapat dibuat ulang.';
          if (Number.isFinite(Number(event.used))) updateMockupQuota(Number(event.used), event.limit ?? null);
        } else if (event.type === 'complete') {
          streamCompleted = true;
          updateMockupQuota(event.used, event.limit);
        }
      };
      const consumeLines = chunk => {
        buffered += chunk;
        const lines = buffered.split('\n');
        buffered = lines.pop() || '';
        for (const line of lines) if (line.trim()) handleEvent(JSON.parse(line));
      };
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        consumeLines(decoder.decode(value, { stream: true }));
      }
      consumeLines(decoder.decode());
      if (buffered.trim()) handleEvent(JSON.parse(buffered));
      if (streamError) throw new Error(streamError);
      if (!streamCompleted || !receivedPage) throw new Error('Pembuatan ulang terputus sebelum halaman selesai. Versi sebelumnya masih tersimpan.');

      status.hidden = true;
      Stats.bump('mockups', 1, {
        project_id: state.projectId || null,
        category: application.category,
        style: application.style,
        regenerated_page: targetPage,
      });
      toast(`Halaman “${targetPage}” berhasil dibuat ulang.`);
    } catch (error) {
      if (receivedPage) {
        const currentPages = [...(state.application?.aiMockup?.pages || [])];
        const pageIndex = currentPages.findIndex(page => page.name === targetPage);
        if (pageIndex >= 0) {
          currentPages[pageIndex] = previousPage;
          state.application.aiMockup.pages = currentPages;
          renderMockup(true);
          saveDraft();
        }
      }
      label.textContent = error.message || 'Halaman belum dapat dibuat ulang.';
      count.textContent = 'Versi sebelumnya tetap tersedia';
      toast(error.message || 'Halaman belum dapat dibuat ulang. Coba lagi.', 'error');
    } finally {
      clearInterval(timer);
      aiMockup.isRegenerating = false;
      button.disabled = false;
      button.innerHTML = '<i data-icon="wand"></i>Buat ulang halaman ini';
      hydrateIcons(button);
      saveDraft();
    }
  });
  function beginCanvasEdit() {
    if (isAiGeneratedProject()) return;
    const frame = mockEl.querySelector('iframe[data-ai-code-page],iframe[data-bundled-template]');
    if (frame) {
      if (frame.dataset.bundledTemplate === 'pendoporasa-preview') {
        whenPendopoMounted(frame, doc => {
          if ($('#generatorFlow').classList.contains('stage-edit')) prepareCanvasEditing(doc.body);
        });
        $('#canvasColorInput').value = state.colors.primary;
        $('#canvasBackgroundInput').value = state.colors.background;
        return;
      }
      const enableFrameEdit = () => {
        if (!$('#generatorFlow').classList.contains('stage-edit')) return;
        const doc = frame.contentDocument;
        if (!doc?.body) return;
        prepareCanvasEditing(doc.body);
      };
      const doc = frame.contentDocument;
      if (doc?.readyState === 'complete' && doc.URL !== 'about:blank' && doc.body?.children.length) enableFrameEdit();
      else frame.addEventListener('load', enableFrameEdit, { once: true });
      $('#canvasColorInput').value = state.colors.primary;
      $('#canvasBackgroundInput').value = state.colors.background;
      return;
    }
    prepareCanvasEditing(mockEl);
    $('#canvasColorInput').value = state.colors.primary;
    $('#canvasBackgroundInput').value = state.colors.background;
  }
  function finishCanvasEdit() {
    if (!mockEl) return;
    if (isAiGeneratedProject()) {
      const frame = mockEl.querySelector('iframe[data-ai-code-page]');
      [mockEl, frame?.contentDocument?.body].filter(Boolean).forEach(root => {
        root.querySelectorAll('[contenteditable="true"]').forEach(el => el.removeAttribute('contenteditable'));
        root.querySelectorAll('[draggable], [data-canvas-draggable], [data-canvas-dragging], [data-canvas-drop-before]').forEach(el => {
          ['draggable', 'data-canvas-draggable', 'data-canvas-dragging', 'data-canvas-drop-before'].forEach(attr => el.removeAttribute(attr));
        });
      });
      selectCanvasElement(null, mockEl);
      return;
    }
    const frame = mockEl.querySelector('iframe[data-ai-code-page],iframe[data-bundled-template]');
    const root = frame?.contentDocument?.body || mockEl;
    const baseline = canvasBaselines.get(root);
    const changed = baseline !== undefined && cleanCanvasMarkup(root) !== baseline;
    canvasBaselines.delete(root);
    if (frame?.contentDocument?.body) {
      frame.contentDocument.querySelectorAll('[contenteditable="true"]').forEach(el => el.removeAttribute('contenteditable'));
      frame.contentDocument.querySelectorAll('[draggable], [data-canvas-draggable], [data-canvas-dragging], [data-canvas-drop-before]').forEach(el => {
        ['draggable', 'data-canvas-draggable', 'data-canvas-dragging', 'data-canvas-drop-before'].forEach(attr => el.removeAttribute(attr));
      });
      selectCanvasElement(null, mockEl);
      if (changed) persistCanvasPage(true);
      return;
    }
    if (state.templateReady && mockEl.querySelector('iframe[data-bundled-template]')) {
      selectCanvasElement(null, mockEl);
      return;
    }
    mockEl.querySelectorAll('[contenteditable="true"]').forEach(el => el.removeAttribute('contenteditable'));
    mockEl.querySelectorAll('[draggable], [data-canvas-draggable], [data-canvas-dragging], [data-canvas-drop-before]').forEach(el => {
      ['draggable', 'data-canvas-draggable', 'data-canvas-dragging', 'data-canvas-drop-before'].forEach(attr => el.removeAttribute(attr));
    });
    selectCanvasElement(null, mockEl);
    if (changed && state && mockEl.innerHTML) persistCanvasPage(true);
  }
  // Menyimpan perubahan pada halaman editor.
  function persistCanvasPage(force = false, restoredSnapshot = false) {
    if (restoredSnapshot) { saveDraft(); return; }
    if (!force && !$('#generatorFlow').classList.contains('stage-edit')) return;
    const frame = mockEl.querySelector('iframe[data-ai-code-page]');
    if (frame?.contentDocument?.body && state.application?.aiMockup?.pages) {
      if (state.application.site_structure === 'single_page') {
        frame.contentDocument.querySelectorAll('[data-generated-page]').forEach(section => {
          const generatedPage = state.application.aiMockup.pages.find(item => item.name === section.dataset.generatedPage);
          if (generatedPage) generatedPage.html = cleanCanvasMarkup(section);
        });
        saveDraft();
        return;
      }
      const page = state.application.aiMockup.pages.find(item => item.name === state.currentPage);
      if (page) page.html = cleanCanvasMarkup(frame.contentDocument.body);
      saveDraft();
      return;
    }
    const bundledFrame = mockEl.querySelector('iframe[data-bundled-template]');
    if (state.templateReady && bundledFrame?.contentDocument?.body) {
      state.customPages = state.customPages || {};
      state.customPages[state.currentPage] = bundledCanvasEditPrefix + cleanCanvasMarkup(bundledFrame.contentDocument.body);
      saveDraft();
      return;
    }
    const html = cleanCanvasMarkup(mockEl);
    if (state.application || state.templateReady) {
      state.customPages = state.customPages || {};
      state.customPages[state.currentPage] = html;
    } else state.customHtml = html;
    if (state.application && state.customPages) {
      Object.keys(state.customPages).forEach(page => {
        state.customPages[page] = state.customPages[page].replaceAll('contenteditable="true"', '').replaceAll('contenteditable="false"', '');
      });
    }
    saveDraft();
  }
  function persistCanvasNavigation() {
    if (isAiGeneratedProject()) return;
    rememberEditorViewport();
    editorViewportRestore++; pendingEditorViewport = null;
    releasePreviewHold();
    const previous = editorHistorySuspended;
    editorHistorySuspended = true;
    try { persistCanvasPage(); }
    finally {
      if (editorHistory.current) editorHistory.rebase(editorDesign(), state.currentPage);
      editorHistorySuspended = previous;
    }
  }
  $('#editMockupBtn').addEventListener('click', () => {
    const flow = $('#generatorFlow');
    if (flow.classList.contains('stage-edit')) setFlowStep('finished');
    else setFlowStep('edit');
  });
  mockEl.addEventListener('input', () => {
    if (!$('#generatorFlow').classList.contains('stage-edit')) return;
    if (selectedCanvasElement && mockEl.contains(selectedCanvasElement)) updateCanvasInspector(selectedCanvasElement);
    persistCanvasPage();
  });
  $('#prototypePages')?.addEventListener('click', e => {
    const rename = e.target.closest('[data-rename-page]');
    if (rename) {
      const page = rename.dataset.renamePage;
      if (!currentPrototypePages().includes(page)) return;
      const label = window.prompt('Nama halaman', prototypePageLabel(page))?.trim();
      rename.closest('details')?.removeAttribute('open');
      if (!label || label.length > 80 || label === prototypePageLabel(page)) return;
      if (currentPrototypePages().some(other => other !== page && prototypePageLabel(other).toLocaleLowerCase('id') === label.toLocaleLowerCase('id'))) {
        toast('Nama halaman sudah digunakan.', 'error'); return;
      }
      state.application = { ...(state.application || { generationMode: 'template', pages: [...currentPrototypePages()] }),
        prototypePageLabels: { ...(state.application?.prototypePageLabels || {}), [page]: label } };
      saveDraft(); renderPageSwitcher(); updateFinalPreview(); return;
    }
    const button = e.target.closest('[data-prototype-page]');
    if (!button) return;
    persistCanvasNavigation();
    state.currentPage = button.dataset.prototypePage;
    resetAiElementReview();
    if (!isAiGeneratedProject()) saveDraft();
    renderMockup(true);
  });
  mockEl.addEventListener('click', e => {
    const prototypeLink = e.target.closest('a[data-prototype-page]');
    if (prototypeLink && state.application?.pages?.includes(prototypeLink.dataset.prototypePage)) {
      e.preventDefault();
      persistCanvasNavigation();
      state.currentPage = prototypeLink.dataset.prototypePage;
      saveDraft(); renderMockup(true);
      return;
    }
    const action = e.target.closest('[data-proto-action]');
    if (action?.dataset.protoAction === 'add-cart') {
      if (state.application?.pages?.includes('Cart')) { state.currentPage = 'Cart'; renderMockup(true); }
      toast('Produk ditambahkan ke keranjang');
      return;
    }
    if (action?.dataset.protoAction === 'complete-order') { toast('Contoh prototype: pesanan berhasil dibuat'); return; }
    const templateNav = e.target.closest('.mk-links a');
    if (templateNav && state.templateReady && (state.application?.generationMode === 'template' || !state.application)) {
      const pages = currentPrototypePages();
      const label = templateNav.textContent.trim();
      const navIndex = [...mockEl.querySelectorAll('.mk-links a')].indexOf(templateNav);
      const lower = label.toLocaleLowerCase('id');
      const aliases = [
        [/(home|beranda|utama)/, 0], [/(produk|product|katalog|koleksi|shop|belanja)/, /ecommerce|beauty/.test(state.type) ? /katalog|produk|product/i : /koleksi/i],
        [/(menu|makanan|hidangan)/, /menu/i], [/(promo|diskon|sale|offer)/, /promo/i],
        [/(kelas|course|program|belajar)/, /kelas|program|jalur belajar/i], [/(destinasi|wisata|travel)/, /destinasi|wisata/i],
        [/(reservasi|pesan meja|booking)/, /reservasi|booking/i], [/(karya|proyek|project)/, /karya|proyek/i]
      ];
      const exact = pages.find(page => page.toLocaleLowerCase('id') === lower);
      const pattern = aliases.find(([test]) => test.test(lower))?.[1];
      const target = exact || (typeof pattern === 'number' ? pages[pattern] : pattern ? pages.find(page => pattern.test(page)) : null) || pages[navIndex + 1];
      if (target && pages.includes(target)) {
        e.preventDefault(); persistCanvasNavigation(); state.currentPage = target; saveDraft(); renderMockup(true); return;
      }
    }
    const templateAction = e.target.closest('a.mk-btn,button.mk-btn');
    if (templateAction && state.templateReady && (state.application?.generationMode === 'template' || !state.application) && !templateAction.dataset.protoGoto) {
      const pages = currentPrototypePages();
      const label = templateAction.textContent.trim().toLocaleLowerCase('id');
      const target = pages.find(page => label.includes(page.toLocaleLowerCase('id')))
        || pages.find(page => (page === 'Menu' && /menu|hidangan/.test(label)) || (page === 'Katalog' && /produk|belanja|koleksi|katalog/.test(label)) || (page === 'Reservasi' && /pesan meja|reservasi|booking/.test(label)) || (page === 'Kelas' && /kelas|belajar/.test(label)) || (page === 'Destinasi' && /wisata|destinasi|trip/.test(label)) || (page === 'Harga' && /paket|harga|biaya/.test(label)))
        || (/jelajahi|selengkapnya|mulai|lihat|pelajari/.test(label) ? pages[1] : null);
      if (target) { e.preventDefault(); persistCanvasNavigation(); state.currentPage = target; saveDraft(); renderMockup(true); return; }
    }
    const link = e.target.closest('[data-proto-goto]');
    if (!link || !currentPrototypePages().includes(link.dataset.protoGoto)) return;
    e.preventDefault();
    persistCanvasNavigation();
    state.currentPage = link.dataset.protoGoto;
    saveDraft(); renderMockup(true);
  });
  $('#canvasColorInput').addEventListener('input', e => setColor('primary', e.target.value, 'picker'));
  $('#canvasBackgroundInput').addEventListener('input', e => setColor('background', e.target.value, 'picker'));

  /* ---------- 08. KONTROL EDIT: FONT, SUDUT, DAN NAMA ---------- */
  // Font
  $('#fontSelect').innerHTML = Object.keys(FONTS).map(f => `<option>${f}</option>`).join('');
  $('#fontSelect').addEventListener('change', e => { state.font = e.target.value; applyColors(); saveDraft(); });

  // Radius
  $('#radiusSeg').innerHTML = Object.entries(RADIUS).map(([k, r]) => `<button data-radius="${k}">${r.label}</button>`).join('');
  $('#radiusSeg').addEventListener('click', e => {
    const b = e.target.closest('[data-radius]');
    if (!b) return;
    state.radius = b.dataset.radius;
    syncControls(); applyColors(); saveDraft();
  });

  // Brand
  $('#brandInput').addEventListener('input', e => {
    state.brand = e.target.value.trim() || 'Brand';
    renderMockup(true); saveDraft();
  });

  /* ---------- 09. TAMPILAN PREVIEW & RESPONSIVE DEVICE ---------- */
  // Device
  $('#deviceSeg').addEventListener('click', e => {
    const b = e.target.closest('[data-device]');
    if (!b) return;
    device = b.dataset.device;
    Store.set('uig_default_device', device);
    $('#device').dataset.device = device;
    $$('#deviceSeg button').forEach(x => x.classList.toggle('active', x === b));
    fitPreview();
    setTimeout(fitPreview, 420); // after the width transition
  });

  function syncControls() {
    $$('#typeGrid .type-btn').forEach(b => b.classList.toggle('active', b.dataset.type === state.type));
    $('#typeLabel').textContent = templateCatalogName(validTemplateType(state.type));
    $$('#modeSeg button').forEach(b => b.classList.toggle('active', b.dataset.mode === state.mode));
    $$('#radiusSeg button').forEach(b => b.classList.toggle('active', b.dataset.radius === state.radius));
    $('#harmonySelect').value = state.harmony;
    $('#fontSelect').value = state.font;
    if (document.activeElement !== $('#brandInput')) $('#brandInput').value = state.brand;
  }

  function applyColors() {
    $('#canvasColorInput').value = state.colors.primary;
    $('#canvasBackgroundInput').value = state.colors.background;
    if (state.templateReady && state.type === 'kindergarten') {
      // The original cream also serves as foreground on the dark hero.
      // Keep derived surface/text colors stable when changing the page canvas.
      const cream = TEMPLATES.kindergarten.colors.background;
      mockEl.setAttribute('style', mockupVars({ ...state, colors: { ...state.colors, background: cream } }));
      mockEl.style.setProperty('--bg', state.colors.background);
      mockEl.style.setProperty('--kid-original-cream', cream);
    } else mockEl.setAttribute('style', mockupVars(state));
    const generatedFrame = mockEl.querySelector('iframe[data-ai-code-page]');
    const generatedRoot = generatedFrame?.contentDocument?.documentElement;
    if (generatedRoot) {
      const variables = { '--primary': state.colors.primary, '--secondary': state.colors.secondary, '--accent': state.colors.accent, '--background': state.colors.background, '--text': state.colors.text };
      Object.entries(variables).forEach(([name, value]) => generatedRoot.style.setProperty(name, value));
    }
    const bundledFrame = mockEl.querySelector('iframe[data-bundled-template]');
    if (bundledFrame?.contentDocument) applyBundledTemplatePalette(bundledFrame);
    $('#mockFont').href = fontHref(state.font);
    fitPreview();
    renderContrast();
  }

  function applyBundledTemplatePalette(frame) {
    const doc = frame?.contentDocument;
    if (!doc?.head) return;
    const base = TEMPLATES[state.type]?.colors || {};
    const changedRole = key => state.colors?.[key] && base[key]
      && state.colors[key].toLowerCase() !== base[key].toLowerCase();
    const changed = COLOR_ROLES.some(role => changedRole(role.key));
    let style = doc.getElementById('uigenesis-template-palette');
    if (!changed) { style?.remove(); return; }
    if (!style) { style = doc.createElement('style'); style.id = 'uigenesis-template-palette'; doc.head.append(style); }
    const colors = state.colors;
    const rules = [];
    const variables = { primary: '--primary', secondary: '--secondary', accent: '--accent', text: '--text' };
    const changedVariables = Object.entries(variables).filter(([key]) => changedRole(key))
      .map(([key, name]) => `${name}:${colors[key]}`).join(';');
    if (changedVariables) rules.push(`:root{${changedVariables}}`);
    if (changedRole('background')) {
      // Lantera uses --bg for the page canvas, navigation and its dropdowns.
      // Keep --alt, ink, images and button colors independent.
      if (state.type === 'lantera') rules.push(`:root{--bg:${colors.background}!important}`);
      else {
        const mount = ['aurelia_finch', 'discover', 'pendoporasa', 'velora', 'smacendikia'].includes(state.type)
          ? ',#root' : '';
        rules.push(`html,body${mount}{background-color:${colors.background}!important}`);
      }
    }
    if (changedRole('text')) rules.push(`body{color:${colors.text}!important}`);
    if (changedRole('primary')) rules.push(`
      a:not([class*="button"]):not([class*="btn"]){color:${colors.primary}!important}
      button[class*="button"],button[class*="btn"],a[class*="button"],a[class*="btn"],input[type="submit"]{background-color:${colors.primary}!important;border-color:${colors.primary}!important;color:${Color.on(colors.primary)}!important}
    `);
    if (changedRole('accent')) rules.push(`::selection{background:${colors.accent};color:${Color.on(colors.accent)}}`);
    style.textContent = rules.join('\n');
  }

  // Render desktop/tablet at their real width, then zoom down to fit the frame
  const VIRTUAL_WIDTH = { desktop: 1280, tablet: 768 };
  const screenEl = $('.device-screen');
  function fitPreview() {
    const vw = VIRTUAL_WIDTH[device];
    const avail = screenEl.clientWidth;
    if ($('#generatorFlow').classList.contains('stage-edit') || $('#generatorFlow').classList.contains('is-final-preview')) {
      const width = device === 'mobile' ? 390 : vw || 1280;
      const screenStyle = getComputedStyle(screenEl);
      const padding = parseFloat(screenStyle.paddingLeft) + parseFloat(screenStyle.paddingRight) + 2;
      const fit = Math.min(1, Math.max(.1, (avail - padding) / width));
      const frame = mockEl.querySelector('iframe[data-bundled-template], iframe[data-ai-code-page]');
      const frameContentHeight = frame?.contentDocument?.documentElement?.scrollHeight || 0;
      const contentHeight = frame ? Math.max(320, frameContentHeight) : Math.max(320, mockEl.scrollHeight);
      const heightFit = Math.max(.1, (screenEl.clientHeight - padding) / contentHeight);
      const scale = workspaceZoom === 'fit' ? fit : workspaceZoom === 'screen' ? Math.min(fit, heightFit) : workspaceZoom;
      screenEl.style.setProperty('--workspace-canvas-width', width + 'px');
      screenEl.style.setProperty('--workspace-frame-height', (workspaceZoom === 'screen'
        ? contentHeight : Math.max(320, (screenEl.clientHeight - padding) / scale)) + 'px');
      mockEl.style.width = width + 'px'; mockEl.style.zoom = String(scale);
      $('#workspaceZoomFit').setAttribute('aria-pressed', String(workspaceZoom === 'fit'));
      $('#workspaceZoomScreen').setAttribute('aria-pressed', String(workspaceZoom === 'screen'));
      if (document.activeElement !== $('#workspaceZoomValue')) $('#workspaceZoomValue').value = Math.round(scale * 100);
      return;
    }
    screenEl.style.removeProperty('--workspace-canvas-width');
    if (!vw || !avail || avail >= vw) {
      mockEl.style.width = '';
      mockEl.style.zoom = '';
    } else {
      mockEl.style.width = vw + 'px';
      mockEl.style.zoom = (avail / vw).toFixed(4);
    }
  }
  $('#device').dataset.device = device;
  screenEl.addEventListener('load', event => {
    if (event.target instanceof HTMLIFrameElement && ($('#generatorFlow').classList.contains('stage-edit')
        || $('#generatorFlow').classList.contains('is-final-preview'))) {
      requestAnimationFrame(fitPreview);
    }
  }, true);
  $$('#deviceSeg button').forEach(button => button.classList.toggle('active', button.dataset.device === device));
  fitPreview();
  if (window.ResizeObserver) {
    let previewResizeFrame = 0;
    new ResizeObserver(() => {
      if (previewResizeFrame) cancelAnimationFrame(previewResizeFrame);
      previewResizeFrame = requestAnimationFrame(() => { previewResizeFrame = 0; fitPreview(); });
    }).observe(screenEl);
  }
  else window.addEventListener('resize', fitPreview);

  // Menampilkan mockup sesuai halaman terpilih.
  function renderMockup(full) {
    if (full) {
      canvasBaselines.delete(mockEl);
      const page = state.currentPage || state.application?.pages?.[0] || TEMPLATES[state.type]?.pages?.[0] || 'Home';
      const savedPage = isAiGeneratedProject() ? null : state.customPages?.[page];
      const savedHtml = isAiGeneratedProject() ? null : (!currentPrototypePages().length ? state.customHtml : null);
      const hasSavedBundledEdit = state.templateReady && Boolean(TEMPLATES[state.type]?.bundle)
        && typeof savedPage === 'string' && savedPage.startsWith(bundledCanvasEditPrefix);
      const generated = state.application && state.application.generationMode !== 'template' ? renderPrototypePage(state, page) : state.templateReady ? renderTemplatePage(state, page) : TEMPLATES[validTemplateType(state.type)].render(state.brand, state);
      if (selectedCanvasElement) selectCanvasElement(null, mockEl);
      mockEl.classList.toggle('mk-template-flat', Boolean(state.templateReady));
      mockEl.innerHTML = (hasSavedBundledEdit ? generated : savedPage) || savedHtml || generated;
      const aiFrame = mockEl.querySelector('iframe[data-ai-code-page]');
      if (aiFrame) aiFrame.addEventListener('load', () => {
        const doc = aiFrame.contentDocument;
        if (!doc || doc.__uigenesisPageLinks) return;
        renderMockupContrast();

        // Mencegah navigasi bawaan saat memilih elemen di editor.
        doc.addEventListener('click', event => {
          if (!$('#generatorFlow').classList.contains('stage-edit')) return;

          const target = event.target.closest?.(
            'a[href], area[href], button, input[type="submit"], input[type="image"]'
          );

          if (target) {
            event.preventDefault();
          }
        }, true);

        doc.addEventListener('click', event => {
          // Navigasi halaman dinonaktifkan selama mode edit.
          if ($('#generatorFlow').classList.contains('stage-edit')) {
            return;
          }
          const link = event.target.closest('[data-prototype-page], [data-proto-goto]');
          const navLink = event.target.closest('nav a');
          if (!link && !(navLink && state.application?.site_structure !== 'single_page')) return;
          let target = link?.getAttribute('data-prototype-page') || link?.getAttribute('data-proto-goto');
          if (!target && navLink) {
            const label = (navLink.textContent || '').trim().toLocaleLowerCase();
            const pages = state.application?.pages || [];
            const aliases = {
              beranda: /^(home|beranda|utama)$/i,
              katalog: /(catalog|katalog|product|produk|menu|course|kelas|portfolio|project)/i,
              promo: /(promo|discount|diskon|offer|sale)/i,
            };
            const alias = Object.entries(aliases).find(([key]) => label.includes(key))?.[1];
            target = pages.find(page => alias?.test(page)) || pages.find(page => page.toLocaleLowerCase() === label);
            if (!target) {
              const navLinks = [...doc.querySelectorAll('nav a')];
              const position = navLinks.indexOf(navLink);
              target = pages[position] || null;
            }
          }
          if (!target || !state.application?.pages?.includes(target)) return;
          event.preventDefault();
          persistCanvasNavigation();
          state.currentPage = target;
          saveDraft(); renderMockup(true);
        });
        doc.addEventListener('submit', event => event.preventDefault());
        doc.__uigenesisPageLinks = true;
      }, { once: true });
      const bundledFrame = mockEl.querySelector('iframe[data-bundled-template]');
      if (bundledFrame) bundledFrame.addEventListener('load', () => {
        const doc = bundledFrame.contentDocument;
        if (!doc) return;
        applyBundledTemplatePalette(bundledFrame);
        const savedMarkup = state.customPages?.[page];
        if (bundledFrame.dataset.bundledTemplate === 'pendoporasa-preview') {
          preservePendopoMenuPhotoFrames(doc);
          bindPendopoNavigation(doc);
          if (hasSavedBundledEdit || $('#generatorFlow').classList.contains('stage-edit')) {
            whenPendopoMounted(bundledFrame, mountedDoc => {
              if (hasSavedBundledEdit && typeof savedMarkup === 'string') {
                mountedDoc.body.innerHTML = savedMarkup.slice(bundledCanvasEditPrefix.length);
              }
              window.UIGBrandLogo?.apply(mountedDoc, state.logo, state.brand);
              applyDeletedTemplatePages(mountedDoc, page);
              bindDeletedPageNavigation(mountedDoc);
              if (mountedDoc.querySelector('[data-uig-balanced-cards]')) UIGEditorDeletion.attachCardBalance(mountedDoc.body);
              if ($('#generatorFlow').classList.contains('stage-edit')) prepareCanvasEditing(mountedDoc.body);
              requestAnimationFrame(() => requestAnimationFrame(() => {
                const height = Math.max(mountedDoc.documentElement.scrollHeight, mountedDoc.body.scrollHeight);
                if (height) bundledFrame.style.height = `${height}px`;
              }));
            });
            return;
          }
        }
        if (hasSavedBundledEdit && typeof savedMarkup === 'string') {
          doc.body.innerHTML = savedMarkup.slice(bundledCanvasEditPrefix.length);
        }
        window.UIGBrandLogo?.apply(doc, state.logo, state.brand);
        applyDeletedTemplatePages(doc, page);
        bindDeletedPageNavigation(doc);
        if (doc.querySelector('[data-uig-balanced-cards]')) UIGEditorDeletion.attachCardBalance(doc.body);
        if ($('#generatorFlow').classList.contains('stage-edit')) prepareCanvasEditing(doc.body);
        requestAnimationFrame(() => requestAnimationFrame(() => {
          const height = Math.max(doc.documentElement?.scrollHeight || 0, doc.body?.scrollHeight || 0);
          if (height) bundledFrame.style.height = `${height}px`;
        }));
      }, { once: true });
      if (!$('#generatorFlow').classList.contains('stage-edit')) {
        mockEl.querySelectorAll('[contenteditable="true"]').forEach(el => { el.contentEditable = 'false'; });
      }
      if (!bundledFrame && state.templateReady) applyDeletedTemplatePages(mockEl, page);
      if (!bundledFrame && state.templateReady && mockEl.querySelector('[data-uig-balanced-cards]')) UIGEditorDeletion.attachCardBalance(mockEl);
      if ($('#generatorFlow').classList.contains('stage-edit')) beginCanvasEdit();
      const slug = state.brand.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'brand';
      $('#deviceUrl').textContent = state.application || state.templateReady ? `${slug}.id/${page.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : `${slug}.id/${TEMPLATES[validTemplateType(state.type)].url}`;
      renderPageSwitcher();
      if ($('#generatorFlow').classList.contains('is-final-preview')) updateFinalPreview();
    }
    applyColors();
  }

  function renderContrast() {
    const c = state.colors;
    $('#contrastList').innerHTML = PaletteSystem.checks(c).map(({ label, fg, bg, ratio: r, pass }) => {
      const [cls, txt] = pass ? ['pass', 'Terbaca'] : ['fail', 'Perlu diperiksa'];
      return `<div class="contrast-row tw:flex tw:items-center tw:gap-2.5 tw:text-[13px]"><span class="demo tw:grid tw:size-[34px] tw:shrink-0 tw:place-items-center tw:rounded-[7px] tw:border tw:border-solid tw:border-black/5 tw:text-xs tw:font-extrabold" style="background:${bg};color:${fg}">Aa</span>
        <span class="lbl tw:flex-1 tw:font-semibold tw:text-[var(--ink-2)]">${label}</span><span class="ratio tw:font-mono tw:text-xs tw:font-semibold">${r.toFixed(2)}:1</span><span class="badge ${cls} tw:rounded-full tw:px-2 tw:py-0.5 tw:text-[11px] tw:font-extrabold">${txt}</span></div>`;
    }).join('');
    renderMockupContrast();
  }

  function renderMockupContrast() {
    const panel = $('#mockupContrastPanel');
    if (!panel) return;
    const frame = mockEl.querySelector('iframe[data-ai-code-page]');
    const doc = frame?.contentDocument;
    panel.hidden = !isAiGeneratedProject() || !doc?.body || doc.URL === 'about:blank';
    if ($('#generatorFlow').classList.contains('is-final-preview')) updateFinalPreview();
    if (panel.hidden || !window.MockupContrast) return;
    const { results, unknown, indicators } = MockupContrast.inspect(doc);
    const failures = results.filter(item => !item.pass);
    const borderReview = indicators.filter(item => item.ratio < 3).length;
    $('#mockupContrastNote').textContent = `Pratinjau halaman ini: ${results.length} teks diperiksa, ${failures.length} perlu diperjelas. ${unknown} teks belum dapat diperiksa. ${borderReview} batas kontrol perlu ditinjau. Foto, gradasi, dan kondisi interaksi memerlukan pemeriksaan manual.`;
    const list = $('#mockupContrastSuggestions');
    list.replaceChildren();
    failures.slice(0, 12).forEach(item => {
      const row = document.createElement('div');
      const label = document.createElement('p');
      label.textContent = `“${item.el.textContent.trim().slice(0, 55)}” · ${item.ratio.toFixed(2)}:1`;
      row.append(label);
      if (item.suggestion) {
        const accept = document.createElement('button');
        accept.type = 'button';
        accept.textContent = 'Gunakan warna teks saran';
        accept.addEventListener('click', () => {
          // The streaming preview can replace its iframe after suggestions were rendered.
          const liveDoc = mockEl.querySelector('iframe[data-ai-code-page]')?.contentDocument;
          const index = Array.from(doc.body.querySelectorAll('*')).indexOf(item.el);
          const target = liveDoc?.body?.querySelectorAll('*')[index];
          if (!target || target.tagName !== item.el.tagName || target.textContent !== item.el.textContent) {
            renderMockupContrast();
            return;
          }
          const current = MockupContrast.inspect(liveDoc).results.find(result => result.el === target);
          if (!current?.suggestion) { renderMockupContrast(); return; }
          const name = target.closest('[data-generated-page]')?.dataset.generatedPage || state.currentPage;
          const page = state.application?.aiMockup?.pages?.find(p => p.name === name);
          if (!page) return;
          const id = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
          target.setAttribute('data-ug-contrast-id', id);
          const rule = `[data-ug-contrast-id="${id}"]{color:${current.suggestion}!important}`;
          page.css = (page.css || '') + String.fromCharCode(10) + rule;
          const section = target.closest('[data-generated-page]');
          page.html = section ? section.innerHTML : liveDoc.body.innerHTML;
          const style = liveDoc.createElement('style');
          style.textContent = rule;
          liveDoc.head.append(style);
          saveDraft();
          renderMockupContrast();
        });
        row.append(accept);
      }
      const dismiss = document.createElement('button');
      dismiss.type = 'button';
      dismiss.textContent = 'Pertahankan';
      dismiss.addEventListener('click', () => row.remove());
      row.append(dismiss);
      list.append(row);
    });
  }

  /* ---------- 10. KODE PALET WARNA ---------- */
  // Code modal
  function renderCode() {
    const c = state.colors;
    $('#codeBox').textContent = codeFmt === 'css' ? paletteCss(c) : codeFmt === 'tailwind' ? paletteTailwind(c) : paletteJson(c);
    $$('#codeSeg button').forEach(b => b.classList.toggle('active', b.dataset.fmt === codeFmt));
  }
  $('#codeBtn').addEventListener('click', () => { renderCode(); openModal('#codeModal'); });
  $('#codeSeg').addEventListener('click', e => {
    const b = e.target.closest('[data-fmt]');
    if (b) { codeFmt = b.dataset.fmt; renderCode(); }
  });
  $('#copyCodeBtn').addEventListener('click', async () => {
    await copyText($('#codeBox').textContent);
    Stats.bump('exports');
    toast('Kode berhasil disalin ke clipboard');
  });

  /* ---------- 11. EKSPOR & BUKA MOCKUP ---------- */
  // Export / open
  $('#exportBtn').addEventListener('click', () => {
    projectExportTarget = null;
    if (editingId) {
      openModal('#exportModal');
      return;
    }
    openExportAfterSave = true;
    $('#saveBtn').click();
    toast('Simpan proyek terlebih dahulu agar file ekspor terhubung ke proyek ini.');
  });
  $('#openBtn').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([buildMockupHtml(state)], { type: 'text/html' }));
    window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  });

  /* ---------- 12. SIMPAN, BUKA, DAN RESET PROYEK ---------- */
  // Save
  $('#saveBtn').addEventListener('click', () => {
    const existing = editingId && Projects.get(editingId);
    $('#saveName').value = existing ? existing.name : `${state.brand} — ${TEMPLATES[validTemplateType(state.type)].label}`;
    $('#saveAsNew').checked = false;
    $('#saveAsNewWrap').style.display = existing ? 'flex' : 'none';
    $('#saveTitle').textContent = existing ? 'Perbarui Proyek' : 'Simpan Proyek';
    openModal('#saveModal');
    setTimeout(() => $('#saveName').select(), 50);
  });
  let manualSaveBusy = false;
  $('#saveForm').addEventListener('submit', e => {
    e.preventDefault();
    if (manualSaveBusy) return;
    manualSaveBusy = true;
    const button = $('#saveForm button[type="submit"]');
    const originalText = button.textContent;
    const flow = $('#generatorFlow');
    button.disabled = true; button.textContent = 'Menyimpan...'; flow.inert = true;
    void (async () => {
      let record = activeRecord;
      try {
        const asNew = $('#saveAsNew').checked;
        if (!record) {
          if (editingId && !asNew) throw new Error('Belum ada perubahan untuk disimpan.');
          record = draftSync.attach(null); activeRecord = record;
          draftSync.change(record, captureDraft(), state.projectId || null);
        }
        if (!record.manual) {
          await flushDraftSave();
          const existing = editingId && !asNew ? Projects.get(editingId) : null;
          const payload = {
            request_id: uuid(), draft_id: asNew ? null : record.draftId,
            revision: asNew ? null : record.revision,
            project_id: asNew ? null : (state.projectId || record.projectId || null),
            name: $('#saveName').value.trim() || state.brand,
            brand: state.brand, logo: state.logo || null, type: state.type, font: state.font, radius: state.radius,
            mode: state.mode, harmony: state.harmony, colors: { ...state.colors }, application: state.application || null,
            customHtml: state.customHtml || null, currentPage: state.currentPage || null, customPages: state.customPages || {},
            templateReady: Boolean(state.templateReady), templatePages: state.templatePages || [], paletteId: state.paletteId || null,
            created: existing ? existing.created : Date.now()
          };
          record.manual = { body: clone(payload), project: existing?.id || null, seq: record.seq, asNew };
          draftSync.persist(record);
        }
        const manual = record.manual;
        const result = await draftRequest(manual.project ? 'PUT' : 'POST', manual.project ? '/' + manual.project : '',
          manual.body, endpoints.projectBase);
        const p = result.project;
        Projects.upsert(p);
        const stillActive = activeRecord === record;
        const changed = record.seq !== manual.seq;
        record.manual = null;
        if (manual.asNew && record.draftId) {
          // The original linked draft belongs to the original project.
          draftSync.persist(record);
        } else if (changed) {
          record.draftId = null; record.revision = null; record.projectId = p.id;
          record.create = null; record.pending = null; record.conflict = null;
          if (record.payload?.state) record.payload.state.projectId = p.id;
          if (record.payload) record.payload.editingId = p.id;
          record.dirty = true; draftSync.persist(record); draftSync.schedule(record);
        } else {
          draftSync.retire(record);
          draftEntries = draftEntries.filter(item => item._localId !== record.localId &&
            (!record.draftId || String(item.draft_id) !== String(record.draftId)));
        }
        if (stillActive) {
          if (!changed || !manual.asNew) {
            editingId = p.id; state.projectId = p.id; state.paletteId = p.paletteId || state.paletteId || null;
          }
          if (!changed) { resetDraftContext(); }
          else if (!manual.asNew) { activeDraftId = null; lastDraftFingerprint = canonical(record.payload); }
          closeModals(); updateCount(); renderProjects();
          toast(manual.project ? 'Proyek diperbarui' : 'Proyek berhasil disimpan');
          if (!changed) {
            suppressDraftCapture = true;
            try { setFlowStep('finished'); } finally { suppressDraftCapture = false; }
            markDraftBaseline();
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
          if (openExportAfterSave) { openExportAfterSave = false; openModal('#exportModal'); }
        }
      } catch (error) {
        if (record?.manual && (error.kind === 'http' || error.kind === 'conflict')) {
          record.manual = null;
          if (error.kind === 'conflict') record.conflict = { ...error.data, type: error.data.type || 'revision' };
          draftSync.persist(record);
        }
        if (record?.conflict && record === activeRecord) setDraftSaveStatus('Konflik penyimpanan — perlu ditinjau', 'conflict');
        else if (record?.manual && record === activeRecord) setDraftSaveStatus('Penyimpanan proyek perlu dikonfirmasi.', 'error');
        toast(error.message || 'Proyek gagal disimpan.', 'error');
      } finally {
        flow.inert = false; button.disabled = false; button.textContent = originalText; manualSaveBusy = false;
      }
    })();
  });
  function loadProject(id) {
    const p = Projects.get(id);
    if (!p) return;
    const linked = draftEntries.find(d => String(d.project_id || d.editingId || d.state?.projectId || '') === String(id));
    if (linked) { void resumeWorkspaceDraft(linked, 'continue'); return; }
    if ($('#generatorFlow').classList.contains('stage-edit')) finishCanvasEdit();
    resetDraftContext();
    state = { projectId: p.id, brand: p.brand || p.name, logo: p.logo || null, type: validTemplateType(p.type), font: p.font, radius: p.radius, mode: p.mode, harmony: p.harmony || 'analogous', colors: { ...p.colors }, application: p.application || null, templateReady: Boolean(p.templateReady || p.application?.generationMode === 'template' || (!p.application && TEMPLATES[p.type]?.pages?.length)), templatePages: p.templatePages || p.application?.pages || [], paletteId: p.paletteId || null, currentPage: p.currentPage || p.application?.pages?.[0] || p.templatePages?.[0] || TEMPLATES[p.type]?.pages?.[0] || 'Home', customPages: p.customPages || {}, customHtml: p.customHtml || null, locks: {} };
    syncLogoPreview();
    editingId = p.id;
    appBrief = p.application || {};
    generatorMode = appBrief.generationMode || (state.templateReady ? 'template' : null);
    $('#appNameInput').value = p.name || '';
    $('#appCategory').value = appBrief.category || '';
    $('#appStyle').value = appBrief.style || '';
    $('#siteStructure').value = appBrief.site_structure || 'multi_page';
    updateStructureLabels();
    renderCategoryOptions(appBrief.category || '', appBrief.pages || [], appBrief.features || []);
    syncControls(); syncSwatches();
    openRequestedProject = location.hash !== '#generator';
    suppressDraftCapture = true;
    setFlowStep('edit');
    suppressDraftCapture = false;
    markDraftBaseline();
    location.hash = '#generator';
    toast(`Membuka "${p.name}"`);
  }

  function startNewDesign() {
    if ($('#generatorFlow').classList.contains('stage-edit')) finishCanvasEdit();
    resetDraftContext();
    state = defaultState(); editingId = null;
    syncLogoPreview();
    savedFlowStep = null;
    appBrief = {};
    paletteChoices = []; aiPaletteChoices = []; selectedPalette = null;
    selectedPaletteSource = 'recommendation'; communityPaletteOverrides = {};
    $('#appNameInput').value = '';
    $('#appCategory').value = '';
    $('#appStyle').value = '';
    $('#siteStructure').value = 'multi_page';
    $('#siteStructureHint').textContent = 'Setiap halaman dibuka terpisah melalui navigasi.';
    generatorMode = null;
    customPageChoices = [];
    renderCategoryOptions('', [], []);
    Store.remove('uig_app_brief');
    configureSelection(() => {
      setFlowStep('form');
      syncControls(); syncSwatches();
    });
  }
  const sorted = () => Projects.all().sort((a, b) => b.updated - a.updated);

  function workspaceTime(value) {
    if (typeof value === 'number') return value > 0 ? value : 0;
    const parsed = value ? Date.parse(value) : NaN;
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function workspaceMode(project, draft) {
    // A saved project's origin stays fixed even when its draft is edited differently.
    const source = project || draft?.state || {};
    const explicit = project ? source.application?.generationMode
      : draft?.appBrief?.generationMode || source.application?.generationMode;
    if (explicit) return ['template', 'ai'].includes(explicit) ? explicit : 'unknown';
    if (source.application?.aiMockup && !source.templateReady) return 'ai';
    if (source.templateReady === true && !source.application?.aiMockup) return 'template';
    return 'unknown';
  }

  const draftProjectId = draft => draft?.project_id || draft?.editingId || draft?.state?.projectId || null;
  const matchesWorkspaceStatus = (item, status) => status === 'all' ||
    (status === 'draft' ? item.status === 'draft' || item.status === 'changes' : item.status === status);

  function workspaceItems() {
    const projects = Projects.all();
    const linked = new Map();
    const standalone = [];
    for (const draft of draftEntries) {
      const id = draftProjectId(draft);
      if (id && projects.some(p => String(p.id) === String(id))) {
        const key = String(id);
        if (!linked.has(key)) linked.set(key, draft);
        else if (String(linked.get(key).draft_id) !== String(draft.draft_id)) standalone.push(draft);
      }
      else standalone.push(draft);
    }
    const items = projects.map(project => {
      const draft = linked.get(String(project.id));
      return {
        project, draft, status: draft ? 'changes' : 'saved',
        mode: workspaceMode(project, draft),
        name: project.name || draft?.appBrief?.name || draft?.state?.brand || 'Proyek',
        updated: Math.max(workspaceTime(project.updated), workspaceTime(draft?.updated_at)),
        created: workspaceTime(project.created),
      };
    });
    for (const draft of standalone) {
      const state = draft.state || {};
      const name = draft.appBrief?.name || (state.brand && state.brand !== 'Nusantara' ? state.brand : 'Draft baru');
      items.push({
        project: null, draft, status: 'draft', mode: workspaceMode(null, draft), name,
        updated: workspaceTime(draft.updated_at) || (draft.local_recovery ? Math.abs(Number(draft.draft_id)) : 0),
        created: workspaceTime(draft.created_at),
      });
    }
    return items.sort((a, b) => b.updated - a.updated || a.name.localeCompare(b.name, 'id'));
  }

  function workspaceCard(item) {
    const { project, draft, mode, status, name, updated } = item;
    const source = draft?.state || project;
    const bundle = source && mode === 'template' && !source.customHtml && !Object.keys(source.customPages || {}).length
      ? TEMPLATES[source.type] : null;
    const bundleFile = bundle?.bundle && bundle.pageFiles?.[bundle.pages?.[0]];
    const bundleUrl = bundleFile ? `/assets/template-sites/${bundle.bundle}/${bundleFile}` : null;
    const previewKey = project && !draft ? `${project.id}:${project.updated}` : null;
    let preview = '';
    const aiPage = mode === 'ai' ? source?.application?.aiMockup?.pages?.[0] : null;
    if (aiPage?.html) preview = `<!doctype html><html lang="id"><head><meta charset="utf-8"><style>${aiPage.css || ''}</style></head><body>${aiPage.html}</body></html>`;
    if (!bundleUrl && source && (source.templateReady || source.customHtml || Object.keys(source.customPages || {}).length ||
        source.application?.aiMockup?.pages?.length || source.application?.generationMode === 'template') && !preview) {
      try {
        const customDocument = source.customHtml && /<(?:!doctype|html|head|body)\b/i.test(source.customHtml)
          ? source.customHtml : null;
        preview = (previewKey && workspacePreviewCache.get(previewKey)) || customDocument ||
          buildMockupHtml({ ...defaultState(), ...source, brand: source.brand || name });
        if (previewKey) workspacePreviewCache.set(previewKey, preview);
      } catch (error) { console.warn('Pratinjau proyek belum tersedia:', error); }
    }
    const colors = source?.colors || {};
    const paletteData = escapeHtml(JSON.stringify(colors));
    const thumb = bundleUrl
      ? `<iframe title="Pratinjau ${escapeHtml(name)}" loading="lazy" sandbox="allow-scripts allow-same-origin" tabindex="-1" data-workspace-bundle="${paletteData}" data-workspace-type="${escapeHtml(source.type)}" src="${escapeHtml(bundleUrl)}"></iframe>`
      : preview
        ? `<iframe title="Pratinjau ${escapeHtml(name)}" loading="lazy" sandbox="" tabindex="-1" srcdoc="${escapeHtml(preview)}"></iframe>`
        : `<div class="workspace-placeholder">${icon('layout')}<span>Pratinjau belum tersedia</span></div>`;
    const method = mode === 'template' ? `${icon('layout')} Template` : mode === 'ai' ? `${icon('sparkles')} AI` : 'Metode tidak diketahui';
    const actionId = escapeHtml(String(draft?.draft_id ?? project?.id ?? ''));
    const primaryAction = draft ? 'continue' : 'open';
    const actionLabel = status === 'changes' ? 'Lanjutkan perubahan' : draft ? 'Lanjutkan' : 'Buka';
    const statusLabel = status === 'changes' ? 'Draft perubahan' : status === 'draft' ? 'Draft' : 'Tersimpan';
    const aiMockup = source?.application?.aiMockup;
    const canSave = Boolean(source?.templateReady || source?.customHtml || Object.keys(source?.customPages || {}).length ||
      (aiMockup?.pages?.length && aiMockup.generationComplete !== false && !aiMockup.isGenerating))
      && !(source?.application?.generationMode === 'ai' && (aiMockup?.generationComplete === false || aiMockup?.isGenerating));
    return `<article class="workspace-card">
      <div class="workspace-thumb" ${bundleUrl || preview ? 'data-preview-state="loading"' : ''}>${thumb}${bundleUrl || preview ? `<div class="workspace-preview-fallback" aria-hidden="true">${icon('layout')}<span>Memuat pratinjau…</span></div>` : ''}</div>
      <div class="workspace-card-body">
        <div class="workspace-card-title"><h4 title="${escapeHtml(name)}">${escapeHtml(name)}</h4>
          <details class="workspace-menu">
            <summary aria-label="Tindakan untuk ${escapeHtml(name)}" title="Tindakan proyek"><span aria-hidden="true">•••</span></summary>
            <div class="workspace-menu-items">
              <button type="button" data-workspace-action="${primaryAction}" data-id="${actionId}">${actionLabel}</button>
              ${draft && canSave ? `<button type="button" data-workspace-action="save" data-id="${actionId}">Simpan proyek</button>` : ''}
              ${project ? `<button type="button" data-workspace-action="export" data-id="${escapeHtml(String(project.id))}">Ekspor versi tersimpan</button>` : ''}
              <button type="button" class="workspace-danger" data-workspace-action="${status === 'changes' ? 'cancel-change' : draft ? 'delete-draft' : 'delete'}" data-id="${actionId}">${status === 'changes' ? 'Batalkan perubahan' : draft ? 'Hapus draft' : 'Hapus proyek'}</button>
            </div>
          </details>
        </div>
        <div class="workspace-meta"><span class="workspace-method">${method}</span><span class="workspace-status ${status}">${statusLabel}</span></div>
        <div class="workspace-card-footer"><span>${updated ? 'Diubah ' + timeAgo(updated) : 'Waktu pembaruan tidak tersedia'}</span>
          <button type="button" class="workspace-text-action" data-workspace-action="${primaryAction}" data-id="${actionId}">${actionLabel} <span aria-hidden="true">→</span></button>
        </div>
      </div>
    </article>`;
  }

  function workspaceEmpty(filtered = false) {
    return filtered
      ? '<div class="workspace-empty"><h3>Tidak ada proyek yang cocok</h3><p>Coba kata kunci atau filter lain.</p></div>'
      : '<div class="workspace-empty"><h3>Mulai proyek pertama Anda.</h3><p>Buat desain website menggunakan template siap pakai atau bantuan AI.</p></div>';
  }

  function renderOverview() {
    const items = workspaceItems();
    $('#recentList').innerHTML = items.length ? items.slice(0, 4).map(workspaceCard).join('') : workspaceEmpty();
    prepareWorkspacePreviews();
  }

  function renderDraftCard() {
    updateCount();
    if ($('#view-overview').classList.contains('active')) renderOverview();
    if ($('#view-projects').classList.contains('active')) renderProjects();
  }

  function draftEntryPayload(entry) {
    const { draft_id, project_id, revision, created_at, updated_at, local_recovery, _localId, ...payload } = entry;
    return payload;
  }
  // Membuka kembali draft dari workspace.
  async function resumeWorkspaceDraft(selectedDraft, action) {
    const requestSequence = ++resumeRequestSequence;
    const requestedHash = location.hash;
    try {
      let record, payload;
      // Capture the final canvas state before reading or flushing the target.
      if ($('#generatorFlow').classList.contains('stage-edit')) finishCanvasEdit();
      if (selectedDraft.local_recovery && selectedDraft._localId) {
        const recovery = draftSync.records.get(selectedDraft._localId) ||
          draftSync.readRecoveries().find(r => r.localId === selectedDraft._localId);
        if (!recovery) throw new Error('Pemulihan lokal tidak ditemukan.');
        record = await draftSync.openRecovery(recovery);
        payload = record.payload;
      } else {
        let draft = { draft_id: selectedDraft.draft_id, project_id: selectedDraft.project_id,
          revision: selectedDraft.revision, payload: draftEntryPayload(selectedDraft) };
        record = await draftSync.openDraft(draft, async () => (await draftRequest('GET', '/' + draft.draft_id)).draft);
        payload = record.payload;
      }
      if (requestSequence !== resumeRequestSequence || location.hash !== requestedHash) return;
      resetDraftContext();
      activeRecord = record; activeDraft = payload; activeDraftId = record.draftId;
      const defaults = defaultState();
      state = { ...defaults, ...(payload.state || {}),
        colors: { ...defaults.colors, ...(payload.state?.colors || {}) }, locks: { ...(payload.state?.locks || {}) } };
      editingId = payload.editingId || state.projectId || record.projectId || null;
      if (editingId && !state.projectId) state.projectId = editingId;
      appBrief = payload.appBrief || {};
      generatorMode = appBrief.generationMode || (state.templateReady || state.templatePending || state.selectedTemplateKey ? 'template' : appBrief.category ? 'ai' : null);
      $('#appNameInput').value = appBrief.name || '';
      $('#appCategory').value = appBrief.category || '';
      $('#appStyle').value = appBrief.style || '';
      $('#siteStructure').value = appBrief.site_structure || 'multi_page';
      $('#siteStructureHint').textContent = $('#siteStructure').value === 'single_page'
        ? 'Semua bagian tampil memanjang; navigasi menggulir ke bagian yang dipilih.'
        : 'Setiap halaman dibuka terpisah melalui navigasi.';
      updateStructureLabels();
      customPageChoices = (appBrief.pages || []).filter(page => !CATEGORY_FIELDS[appBrief.category]?.pages.includes(page));
      renderCategoryOptions($('#appCategory').value, appBrief.pages || [], appBrief.features || []);
      restorePaletteUi(payload);
      // Older template drafts could stop at palette or summary before applying
      // the selected palette. Carry that selection into the preview in memory.
      if (generatorMode === 'template' && !state.templateReady && appBrief.name
          && ['palette', 'framework', 'design'].includes(payload.flowStep)) {
        const key = state.selectedTemplateKey || appBrief.templateKey || state.type;
        if (TEMPLATES[key]) {
          const palette = payload.paletteUi?.selected != null ? getSelectedPalette() : null;
          if (palette?.colors) {
            state.colors = { ...state.colors, ...palette.colors };
            state.mode = Color.isDark(state.colors.background) ? 'dark' : 'light';
          }
          state.selectedTemplateKey = key;
          state.templatePages = state.templatePages?.length ? [...state.templatePages]
            : [...(appBrief.pages?.length ? appBrief.pages : TEMPLATES[key].pages)];
          state.currentPage = state.templatePages.includes(state.currentPage) ? state.currentPage : state.templatePages[0];
          state.brand = appBrief.name;
          state.templateReady = true;
          state.templatePending = false;
          state.application = { ...(state.application || appBrief), generationMode: 'template', templateKey: key };
        }
      }
      syncLogoPreview(); syncControls(); syncSwatches(); applyColors();
      savedFlowStep = payload.flowStep || 'form';
      resumeDraftAfterRoute = true;
      openDraftSaveAfterRoute = action === 'save';
      if (location.hash === '#generator') route(); else location.hash = '#generator';
      if (record.conflict) setDraftSaveStatus('Konflik penyimpanan — perlu ditinjau', 'conflict');
      else if (record.manual) setDraftSaveStatus('Penyimpanan proyek perlu dikonfirmasi.', 'error');
      else if (record.dirty) setDraftSaveStatus(navigator.onLine ? 'Menyimpan perubahan...' : 'Offline — tersimpan di perangkat', navigator.onLine ? 'saving' : 'offline');
    } catch (error) { toast(error.message || 'Draft gagal dibuka.', 'error'); }
  }

  let workspaceCancelDecision = null;
  function confirmWorkspaceCancellation(draft, focusTarget) {
    const dialog = $('#workspaceCancelDialog');
    const local = draft.local_recovery ? ' Perubahan lokal yang belum tersinkron juga akan dihapus.' : '';
    $('#workspaceCancelDescription').textContent = 'Draft perubahan akan dihapus. Proyek tersimpan dan riwayat versinya tetap tersedia.' + local;
    dialog.returnValue = '';
    return new Promise(resolve => {
      const finish = confirmed => {
        workspaceCancelDecision = null;
        focusTarget?.focus();
        resolve(confirmed);
      };
      workspaceCancelDecision = finish;
      dialog.showModal();
      dialog.querySelector('[data-cancel-dismiss]').focus();
    });
  }
  function closeWorkspaceCancellation(confirmed) {
    const decide = workspaceCancelDecision;
    $('#workspaceCancelDialog').close(confirmed ? 'confirm' : 'cancel');
    decide?.(confirmed);
  }
  $('#workspaceCancelDialog [data-cancel-dismiss]').addEventListener('click', () => closeWorkspaceCancellation(false));
  $('#workspaceCancelDialog [data-cancel-confirm]').addEventListener('click', () => closeWorkspaceCancellation(true));
  $('#workspaceCancelDialog').addEventListener('cancel', event => {
    event.preventDefault(); closeWorkspaceCancellation(false);
  });

  async function deleteWorkspaceDraft(draft, isChange, focusTarget) {
    const confirmed = isChange ? await confirmWorkspaceCancellation(draft, focusTarget)
      : confirm('Hapus draft ini?' + (draft.local_recovery ? ' Perubahan lokal yang belum tersinkron juga akan dihapus.' : ''));
    if (!confirmed) return;
    let record;
    try {
      if (draft._localId) {
        record = draftSync.records.get(draft._localId);
        if (!record && draft.local_recovery) {
          const recovery = draftSync.readRecoveries().find(r => r.localId === draft._localId);
          if (!recovery || !(await draftSync.claim(recovery.localId))) throw new Error('Pemulihan lokal sedang digunakan di tab lain. Tutup tab tersebut sebelum menghapusnya.');
          record = recovery; draftSync.records.set(record.localId, record);
        }
      }
      if (record) {
        record.paused = true;
        clearTimeout(record.timer); clearTimeout(record.retryTimer);
        if (record.running) await record.running.catch(() => {});
        if (record.create && !record.draftId) throw new Error('Pembuatan draft belum terkonfirmasi. Sambungkan kembali dan tunggu sinkronisasi sebelum menghapus.');
      }
      const id = record?.draftId || (/^\d+$/.test(String(draft.draft_id)) ? Number(draft.draft_id) : null);
      if (id) {
        const revision = record?.revision || draft.revision;
        await draftRequest('DELETE', '/' + id, { revision });
      }
      if (record) draftSync.retire(record);
      draftEntries = draftEntries.filter(item => String(item.draft_id) !== String(draft.draft_id));
      if (activeRecord === record || (id && activeDraftId === id)) resetDraftContext();
      renderDraftCard(); toast(isChange ? 'Perubahan dibatalkan. Proyek tersimpan tetap tersedia.' : 'Draft dihapus');
    } catch (error) {
      if (record) { record.paused = false; if (!record.conflict && !record.manual) draftSync.schedule(record); }
      toast(error.kind === 'conflict' ? 'Versi draft telah berubah. Muat ulang dan periksa sebelum mencoba lagi.' : error.message || 'Draft gagal dihapus.', 'error');
    }
  }

  // Menyiapkan HTML desain untuk ekspor.
  async function makePortableMockupHtml(project) {
    let html = buildMockupHtml({ ...project, brand: project.brand || project.name });
    const urls = [...new Set([...html.matchAll(/(?:https?:\/\/[^"'\s)]+)?\/uploads\/uigenesis\/[^"'\s)]+/g)].map(match => match[0]))];
    for (const url of urls) {
      try {
        const response = await fetch(url, { credentials: 'same-origin' });
        if (!response.ok) continue;
        const blob = await response.blob();
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        html = html.replaceAll(url, dataUrl);
      } catch (error) { console.warn('Gambar proyek tidak dapat disertakan dalam ekspor:', error); }
    }
    return html;
  }

  const workspacePreviewCache = new Map();
  let workspaceStatus = 'all';
  const previewJobs = new Set();
  function prepareWorkspacePreviews() {
    for (const job of previewJobs) {
      if (!job.frame.isConnected) { job.observer?.disconnect(); clearTimeout(job.timer); previewJobs.delete(job); }
    }
    $$('.workspace-thumb[data-preview-state="loading"] iframe').forEach(frame => {
      if (frame.dataset.previewBound) return;
      frame.dataset.previewBound = 'true';
      const thumb = frame.closest('.workspace-thumb');
      const job = { frame, timer: null, observer: null };
      previewJobs.add(job);
      const finish = ok => {
        if (thumb.dataset.previewState !== 'loading') return;
        clearTimeout(job.timer); job.observer?.disconnect(); previewJobs.delete(job);
        thumb.dataset.previewState = ok ? 'ready' : 'failed';
        if (!ok) thumb.querySelector('.workspace-preview-fallback span').textContent = 'Pratinjau tidak tersedia';
      };
      frame.addEventListener('load', () => {
        if (!frame.hasAttribute('data-workspace-bundle')) { finish(true); return; }
        try {
          const doc = frame.contentDocument;
          finish(Boolean(doc?.body && (doc.body.children.length || doc.body.textContent.trim()) && !/^(404|500|not found)/i.test(doc.title)));
        } catch { finish(false); }
      }, { once: true });
      frame.addEventListener('error', () => finish(false), { once: true });
      const start = () => { if (thumb.dataset.previewState === 'loading') job.timer = setTimeout(() => finish(false), 15000); };
      if ('IntersectionObserver' in window) {
        job.observer = new IntersectionObserver(entries => {
          if (entries.some(entry => entry.isIntersecting)) { job.observer.disconnect(); start(); }
        }, { rootMargin: '250px' });
        job.observer.observe(thumb);
      } else start();
    });
  }

  // Only bundled application assets receive script access. User HTML stays sandboxed.
  document.addEventListener('load', event => {
    const frame = event.target;
    if (!(frame instanceof HTMLIFrameElement) || !frame.hasAttribute('data-workspace-bundle')) return;
    try {
      const colors = JSON.parse(frame.dataset.workspaceBundle);
      const base = TEMPLATES[frame.dataset.workspaceType]?.colors || {};
      const roles = COLOR_ROLES.map(role => role.key);
      if (!roles.every(key => /^#[0-9a-f]{6}$/i.test(colors[key] || ''))) return;
      if (!roles.some(key => colors[key].toLowerCase() !== String(base[key] || '').toLowerCase())) return;
      const doc = frame.contentDocument;
      if (!doc?.head) return;
      const style = doc.createElement('style');
      style.textContent = `:root{--primary:${colors.primary};--secondary:${colors.secondary};--accent:${colors.accent};--background:${colors.background};--text:${colors.text}}
        body{background-color:${colors.background}!important;color:${colors.text}!important}
        a:not([class*="button"]):not([class*="btn"]){color:${colors.primary}!important}
        button[class*="button"],button[class*="btn"],a[class*="button"],a[class*="btn"]{background-color:${colors.primary}!important;border-color:${colors.primary}!important;color:${Color.on(colors.primary)}!important}`;
      doc.head.append(style);
    } catch (error) { console.warn('Palet pratinjau belum dapat diterapkan:', error); }
  }, true);

  // Menampilkan proyek dan draft pengguna.
  function renderProjects() {
    const all = workspaceItems();
    const q = $('#projSearch').value.trim().toLocaleLowerCase('id');
    const mode = $('#projFilter').value;
    const order = $('#workspaceSort').value;
    const list = all.filter(item =>
      matchesWorkspaceStatus(item, workspaceStatus) &&
      (!mode || item.mode === mode) && (!q || item.name.toLocaleLowerCase('id').includes(q))
    );
    list.sort((a, b) => {
      if (order === 'name') return a.name.localeCompare(b.name, 'id');
      if (order === 'newest' || order === 'oldest') {
        if (!a.created || !b.created) return Number(!a.created) - Number(!b.created) || b.updated - a.updated;
        return (order === 'newest' ? b.created - a.created : a.created - b.created) || b.updated - a.updated;
      }
      return b.updated - a.updated || a.name.localeCompare(b.name, 'id');
    });
    $('#workspaceProjectCount').textContent = `${all.length} proyek`;
    $$('[data-workspace-status]').forEach(tab => {
      const status = tab.dataset.workspaceStatus;
      tab.setAttribute('aria-pressed', String(status === workspaceStatus));
      tab.querySelector('span').textContent = all.filter(item => matchesWorkspaceStatus(item, status)).length;
    });
    $('#projGrid').innerHTML = list.length ? list.map(workspaceCard).join('') : workspaceEmpty(Boolean(q || mode || workspaceStatus !== 'all'));
    prepareWorkspacePreviews();
  }

  $('#projSearch').addEventListener('input', renderProjects);
  $('#projFilter').addEventListener('change', renderProjects);
  $('#workspaceSort').addEventListener('change', renderProjects);
  $$('#view-projects [data-workspace-status]').forEach(tab => tab.addEventListener('click', () => {
    workspaceStatus = tab.dataset.workspaceStatus;
    renderProjects();
  }));

  function beginWorkspaceMode(mode) {
    if (!['template', 'ai'].includes(mode)) return;
    const dialog = $('#workspaceMethodDialog');
    if (dialog.open) dialog.close();
    if (location.hash === '#generator') startNewDesign();
    else {
      const url = new URL(location.href);
      url.hash = 'generator';
      history.replaceState(null, '', url);
      route();
    }
    $('#methodSection [data-generation-mode="' + mode + '"]')?.click();
  }

  document.addEventListener('click', event => {
    const create = event.target.closest('[data-workspace-new]');
    const mode = event.target.closest('[data-workspace-mode]');
    const close = event.target.closest('[data-workspace-close]');
    const dialog = $('#workspaceMethodDialog');
    if (create) { dialog.showModal(); return; }
    if (close) { dialog.close(); return; }
    if (mode) { beginWorkspaceMode(mode.dataset.workspaceMode); return; }
    if (event.target === dialog && dialog.open) dialog.close();
    if (!event.target.closest('.workspace-menu')) $$('.workspace-menu[open]').forEach(menu => menu.open = false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const menu = event.target.closest('.workspace-menu[open]');
    if (menu) { menu.open = false; menu.querySelector('summary').focus(); }
  });
  document.addEventListener('toggle', event => {
    if (event.target.matches?.('.workspace-menu[open]')) {
      $$('.workspace-menu[open]').forEach(menu => { if (menu !== event.target) menu.open = false; });
    }
  }, true);

  function handleWorkspaceAction(event) {
    const button = event.target.closest('[data-workspace-action]');
    if (!button) {
      const card = event.target.closest('.workspace-card');
      if (card && !event.target.closest('details, button, a, iframe')) card.querySelector('.workspace-card-footer button')?.click();
      return;
    }
    const action = button.dataset.workspaceAction;
    const id = button.dataset.id;
    const draft = draftEntries.find(item => String(item.draft_id) === id);
    const project = Projects.get(id);
    const menu = button.closest('.workspace-menu');
    const focusTarget = menu?.querySelector('summary');
    if (menu) menu.open = false;
    if ((action === 'continue' || action === 'save') && draft) {
      void resumeWorkspaceDraft(draft, action);
    } else if (action === 'open' && project) {
      loadProject(project.id);
    } else if (action === 'export' && project) {
      projectExportTarget = project;
      openModal('#exportModal');
    } else if ((action === 'delete-draft' || action === 'cancel-change') && draft) {
      void deleteWorkspaceDraft(draft, action === 'cancel-change', focusTarget);
    } else if (action === 'delete' && project && confirm(`Hapus proyek "${project.name}"?`)) {
      void (async () => {
        try {
          const response = await fetch(`${endpoints.projectBase}/${project.id}`, { method: 'DELETE', headers: { 'Accept': 'application/json', 'X-CSRF-TOKEN': csrfToken() } });
          const result = await response.json();
          if (!response.ok) throw new Error(result.message || 'Proyek gagal dihapus.');
          Projects.remove(project.id);
          if (String(editingId) === String(project.id)) { editingId = null; state.projectId = null; }
          renderDraftCard();
          toast('Proyek dihapus dari database');
        } catch (error) { toast(error.message || 'Proyek gagal dihapus.', 'error'); }
      })();
    }
  }
  $('#projGrid').addEventListener('click', handleWorkspaceAction);
  $('#recentList').addEventListener('click', handleWorkspaceAction);

  // Menampilkan format ekspor sesuai paket.
  function renderExportPolicy() {
    const formats = planPolicy().exports || [];
    $$('#exportFrameworkOptions [data-framework]').forEach(button => {
      const locked = !formats.includes(button.dataset.framework);
      button.innerHTML = locked ? '<i data-icon="lock"></i> Pro' : 'Unduh ZIP';
      button.dataset.locked = String(locked);
      button.setAttribute('aria-label', locked ? 'Format Pro, lihat pilihan paket' : 'Unduh ZIP');
    });
    hydrateIcons($('#exportFrameworkOptions'));
  }
  function showExportPro() {
    closeModals();
    openModal('#exportProModal');
    $('#exportProPlans').focus();
  }
  function returnToExport() {
    closeModals();
    openModal('#exportModal');
    $('#exportFrameworkOptions [data-locked="true"]')?.focus();
  }
  $('#exportProModal').addEventListener('click', event => {
    if (event.target === $('#exportProModal') || event.target.closest('[data-close]')) returnToExport();
  });
  $('#exportProModal').addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); returnToExport(); }
    if (event.key === 'Tab') {
      const items = [...$('#exportProModal').querySelectorAll('button')];
      if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items.at(-1).focus(); }
      else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0].focus(); }
    }
  });
  $('#exportProPlans').addEventListener('click', () => {
    closeModals();
    openModal('#upgradeModal');
  });
  renderExportPolicy();

  $('#exportFrameworkOptions').addEventListener('click', async event => {
    const button = event.target.closest('[data-framework]');
    const targetProject = projectExportTarget;
    const projectId = targetProject?.id || state.projectId || editingId;
    if (!button) return;
    const framework = button.dataset.framework;
    if (button.dataset.locked === 'true') { showExportPro(); return; }
    if (!projectId || !endpoints.exportProject) return;
    const exportState = targetProject
      ? { ...targetProject, brand: targetProject.brand || targetProject.name }
      : { ...state, brand: state.brand || state.application?.name || 'UIGenesis' };
    const original = button.textContent;
    button.disabled = true;
    button.textContent = 'Menyiapkan ZIP…';
    try {
      const response = await fetch(`${endpoints.exportProject}/${encodeURIComponent(projectId)}/export/${encodeURIComponent(framework)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/zip', 'X-CSRF-TOKEN': csrfToken() },
        body: JSON.stringify({ exportHtml: buildMockupHtml(exportState), exportLogo: exportState.logo || null }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        if (result.pro_required) { showExportPro(); return; }
        throw new Error(result.message || 'ZIP proyek gagal dibuat.');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${(targetProject?.name || state.brand || 'uigenesis').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${framework}.zip`;
      link.click();
      URL.revokeObjectURL(url);
      Stats.bump('exports', 1, { project_id: projectId, export_type: framework });
      closeModals();
      projectExportTarget = null;
      toast('ZIP proyek berhasil diunduh');
    } catch (error) {
      toast(error.message || 'ZIP proyek gagal dibuat.', 'error');
    } finally {
      button.disabled = false;
      button.textContent = original;
    }
  });

  function updateCount() { $('#projCount').textContent = workspaceItems().length; }

  function projectCategoryLabel(project) {
    if (project.application?.generationMode === 'template') {
      const templateName = TEMPLATES[project.application.templateKey || project.type]?.label;
      if (templateName) return templateName;
    }
    const labels = {
      commerce: 'E-Commerce', productivity: 'Produktivitas', education: 'Edukasi', wellness: 'Kesehatan',
      food: 'Kuliner', portfolio: 'Portofolio', content: 'Konten & komunitas'
    };
    const category = projectCategoryCode(project);
    return labels[category] || TEMPLATES[project.type]?.label || project.type || 'Proyek';
  }

  function projectCategoryCode(project) {
    const category = project.application?.category;
    if (['commerce', 'productivity', 'education', 'wellness', 'food', 'portfolio', 'content'].includes(category)) return category;
    return { ecommerce: 'commerce', saas: 'productivity', landing: 'education', fitness: 'wellness',
      mend: 'wellness', sehatprima: 'wellness', lantera: 'content', maribertemu: 'portfolio',
      smacendikia: 'education', showcase: 'portfolio', hollr: 'portfolio', velora: 'commerce',
      kindergarten: 'education', pendoporasa: 'food', saltbox: 'food', aurelia_finch: 'content',
      discover: 'education', lexa: 'content', portfolio: 'portfolio', blog: 'content' }[project.type] || null;
  }

  async function importLegacyProjects() {
    const legacy = Store.get('uig_projects', []);
    if (!Array.isArray(legacy) || !legacy.length || !endpoints.legacyImport) return;
    const imported = [];
    try {
      for (let offset = 0; offset < legacy.length; offset += 100) {
        const response = await fetch(endpoints.legacyImport, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-CSRF-TOKEN': csrfToken() },
          body: JSON.stringify({ projects: legacy.slice(offset, offset + 100) }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Data proyek lama belum dapat dipindahkan.');
        imported.push(...(result.projects || []));
      }
      if (imported.length) {
        Projects.save([...imported, ...Projects.all()]);
      }
      const legacyEditing = legacy.find(project => String(project.id) === String(editingId));
      if (legacyEditing) {
        editingId = Projects.all().find(project => project.name === legacyEditing.name)?.id || null;
        saveDraft();
      }
      Store.remove('uig_projects');
      if (Projects.all().length) { renderProjects(); updateCount(); }
    } catch (error) {
      console.error('Impor data proyek lokal ditunda:', error);
    }
  }

  /* =========================================================
     15. PENGATURAN PROFIL & DATA
     ========================================================= */
  function renderSettings() {
    const u = user;
    $('#setName').value = u.name;
    $('#setEmail').value = u.email;
    const plan = quotaEl.dataset.plan || window.UIGENESIS_QUOTA_PLAN || 'free';
    $('#setPlanBadge').textContent = String(plan).toLowerCase() === 'free' ? 'Gratis' : String(plan).toLowerCase() === 'pro' ? 'Pro' : plan;
    $('#setPlanHint').textContent = quotaEl.textContent || (String(plan).toLowerCase() === 'free' ? 'Paket gratis' : 'Paket aktif');
    const preferredDevice = Store.get('uig_default_device', 'desktop');
    $('#settingsDefaultDevice').value = ['desktop', 'tablet', 'mobile'].includes(preferredDevice) ? preferredDevice : 'desktop';
    $('#settingsProjectCount').textContent = Projects.all().length;
    $('#settingsDraftCount').textContent = draftEntries.length;
  }
  $('#settingsDefaultDevice').addEventListener('change', e => {
    const selectedDevice = e.target.value;
    if (!['desktop', 'tablet', 'mobile'].includes(selectedDevice)) return;
    device = selectedDevice;
    Store.set('uig_default_device', device);
    $('#device').dataset.device = device;
    $$('#deviceSeg button').forEach(button => button.classList.toggle('active', button.dataset.device === device));
    fitPreview();
    setTimeout(fitPreview, 420);
    toast(`Pratinjau bawaan diubah ke ${selectedDevice}`);
  });
  $('#profileForm').addEventListener('submit', async e => {
    e.preventDefault();
    const button = $('#profileForm button[type="submit"]');
    button.disabled = true;
    try {
      const response = await fetch(endpoints.profile, {
        method: 'PUT', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-CSRF-TOKEN': csrfToken() },
        body: JSON.stringify({ name: $('#setName').value.trim() }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Profil gagal diperbarui.');
      user.name = result.user.name;
      renderUser(); toast('Profil tersimpan ke database');
    } catch (error) { toast(error.message || 'Profil gagal diperbarui.', 'error'); }
    finally { button.disabled = false; }
  });
  $('#exportDataBtn').addEventListener('click', () => {
    download('uigenesis-proyek.json', JSON.stringify(Projects.all(), null, 2), 'application/json');
    toast('Data proyek diunduh');
  });
  $('#resetBtn').addEventListener('click', () => {
    if (!confirm('Hapus semua proyek? Tindakan ini tidak bisa dibatalkan.')) return;
    void (async () => {
      try {
        const response = await fetch(endpoints.exportAll, { method: 'DELETE', headers: { 'Accept': 'application/json', 'X-CSRF-TOKEN': csrfToken() } });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Proyek gagal dihapus.');
        Projects.save([]); editingId = null; saveDraft(); renderProjects(); updateCount();
        toast('Semua proyek dihapus dari database');
      } catch (error) { toast(error.message || 'Proyek gagal dihapus.', 'error'); }
    })();
  });

  function resetAiElementReview() {
    aiElementGeneration++;
    aiElementRequest?.abort(); aiElementRequest = null; aiElementProposal = null;
    $('#aiElementReview').hidden = true;
    $('#aiRequestCancel').hidden = true;
    $('#aiElementPreview').replaceChildren();
    $('#aiElementStatus').textContent = '';
    $('#aiElementTarget').textContent = 'Klik bagian desain yang ingin diedit.';
    $('#aiElementGenerate').disabled = true;
    $('#aiElementApply').disabled = false;
  }
  function aiElementLocation() {
    const target = targetPicker?.getTarget();
    const frame = mockEl.querySelector('iframe[data-ai-code-page]');
    const doc = frame?.contentDocument;
    const single = state.application?.site_structure === 'single_page';
    const root = single ? target?.element?.closest('[data-generated-page]') : doc?.body;
    const name = single ? root?.dataset.generatedPage : frame?.dataset.aiCodePage;
    const page = state.application?.aiMockup?.pages?.find(item => item.name === name);
    const path = UIGAiElement.locate(target?.element, root);
    const mode = targetPicker?.getScope() || 'element';
    if (!page || typeof page.html !== 'string' || !path || !target?.element) return null;
    const tag = target.element.tagName.toLowerCase();
    const sourceBody = UIGAiElement.parse(page.html);
    const sourceNode = UIGAiElement.atPath(sourceBody, path);
    const namespace = (state.type || 'design') + '_' + (single ? 'single' : name);
    const singleIndex = single ? state.application.aiMockup.pages.findIndex(item => item.name === name) : null;
    const normalize = text => (text || '').replace(/\s+/g, ' ').trim();
    if (mode === 'section') {
      if (!sourceNode || !UIGEditorTargets.sectionKind(sourceNode) || sourceNode.tagName.toLowerCase() !== tag) return null;
      try { UIGAiSection.targets(sourceBody, path, target.id, namespace, singleIndex); } catch (_) { return null; }
      return { target, page, path, tag, html: page.html, name, mode, namespace, singleIndex };
    }
    if (!UIGAiElement.canTarget(target.element) || !UIGAiElement.canTarget(sourceNode) || sourceNode.tagName.toLowerCase() !== tag
        || normalize(sourceNode.textContent) !== normalize(target.element.textContent)
        || !UIGAiElement.matchesIdentity(sourceBody, path, target.id, namespace, singleIndex)) return null;
    return { target, page, path, tag, html: page.html, name, mode, namespace, singleIndex };
  }
  function updateAiScopeControls() {
    const choices = targetPicker?.getChoices(), scope = targetPicker?.getScope() || 'element';
    $('#aiEditCreditEstimate').textContent = featureHint(scope === 'section' ? 'section_edit' : 'element_edit');
    $('#aiScopeControls').hidden = !choices?.element;
    $('#aiScopeElement').setAttribute('aria-pressed', String(scope === 'element'));
    $('#aiScopeSection').setAttribute('aria-pressed', String(scope === 'section'));
    $('#aiScopeSection').disabled = !choices?.section;
    $('#aiScopeHint').textContent = choices?.section ? UIGEditorTargets.sectionName(choices.section.kind)
      : choices?.element ? 'Area induk tidak tersedia untuk pilihan ini.' : '';
    $('#aiScopeSection').title = choices?.section ? 'Edit ' + UIGEditorTargets.sectionName(choices.section.kind) : 'Tidak ada area induk yang dapat dipilih';
  }
  function showAiElementTarget(target) {
    const location = aiElementLocation();
    updateAiScopeControls();
    $('#aiElementTarget').textContent = location
      ? 'Terpilih · ' + (location.mode === 'section' ? UIGEditorTargets.sectionName(target.kind) : UIGEditorTargets.targetName(target.element))
      : !target ? 'Pilih bagian desain pada canvas.'
        : targetPicker?.getScope() === 'section' ? 'Area ini tidak cocok dengan sumber desain. Pilih area lain.'
          : 'Bagian ini tidak cocok dengan sumber desain. Pilih teks, gambar, tombol, atau area lain.';
    $('#aiElementGenerate').disabled = !location || !$('#aiElementPrompt').value.trim() || Boolean(aiElementRequest);
  }
  async function aiElementPost(url, body, signal) {
    const send = [endpoints.aiElementPreview, endpoints.aiSectionPreview].includes(url) ? aiFetch : fetch;
    const response = await send(url, { method: 'POST', signal, headers: {
      'Content-Type': 'application/json', 'Accept': 'application/json', 'X-CSRF-TOKEN': csrfToken(),
    }, body: JSON.stringify(body) });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw Error(result.message || 'Permintaan edit gagal.');
    return result;
  }
  function localLabel(loc, instruction) {
  if (loc.mode !== 'element' || !['a', 'button'].includes(loc.tag)) return null;
  const m = instruction.match(/^(?:ubah|ganti)\s+(?:teks|tulisan|label|kalimat)(?:\s*nya)?(?:\s+(?:tombol|tautan))?\s+(?:menjadi|jadi|ke)\s+["“]([^"“”\r\n]+)["”](?:\s+tanpa mengubah warna dan ukuran tombol)?[.!]?$/iu);
  if (!m) return null;
  const label = m[1].trim();
  if (!label || label.length > 500 || /[<>\x00-\x1f]/.test(label)) throw Error('Masukkan label teks biasa.');
  const body = UIGAiElement.parse(loc.html);
  const el = UIGAiElement.atPath(body, loc.path);
  if (!el || el.localName !== loc.tag || !UIGAiElement.matchesIdentity(body, loc.path, loc.target.id, loc.namespace, loc.singleIndex))
    throw Error('Pilih ulang tombol yang ingin diubah.');
  const [a, b] = UIGAiElement.sourceRange(loc.html, loc.path, el);
  const labels = [];
  function inspect(parent) {
    for (const child of parent.childNodes) {
      if (child.nodeType === 3) {
        if (/[\p{L}\p{N}]/u.test(child.data)) labels.push(child);
        continue;
      }
      if (child.nodeType !== 1 || child.matches('svg, img, [hidden], [aria-hidden="true"]')) continue;
      if (!child.matches('span,b,strong,em,i,small,u')) throw Error('Pilih teks di dalam tombol secara langsung.');
      inspect(child);
    }
  }
  inspect(el);
  if (labels.length !== 1) throw Error('Label tombol tidak jelas. Pilih langsung bagian teksnya.');
  const t=labels[0], old=t.data;
  const [, before, original, after]=old.match(/^([\s←→↗↘↓↑›»]*)([\s\S]*?)([\s←→↗↘↓↑›»]*)$/u);
  if (original===label) throw Error('Teks tombol sudah sama.');
  t.data=before+label+after;
  if (el.getAttribute('aria-label')?.trim()===original) el.setAttribute('aria-label', label);
  el.setAttribute('data-uig-editor-id', loc.target.id);
  return {html:loc.html.slice(0, a)+el.outerHTML+loc.html.slice(b), original, label};
}
  // Meminta pratinjau perubahan elemen kepada AI.
  async function generateAiElement() {
    const loc = aiElementLocation(), instruction = $('#aiElementPrompt').value.trim();
    if (!loc || !instruction || !isAiGeneratedProject()) return;
    resetAiElementReview(); showAiElementTarget(loc.target);
    const generation = aiElementGeneration;
    const controller = new AbortController(); aiElementRequest = controller;
    $('#aiElementGenerate').disabled = true; $('#aiElementStatus').textContent = 'Menyiapkan usulan…';
    try {
      const record = activeRecord ? await flushDraftSave() : null;
      if (generation !== aiElementGeneration) return;
      const ref = record?.draftId ? { draft_id: record.draftId, revision: record.revision }
        : editingId ? { project_id: editingId } : null;
      if (!ref) throw Error('Tunggu draft tersimpan sebelum meminta edit AI.');
      // Suntingan literal diproses lokal, tanpa mengirim permintaan AI.
      const local = localLabel(loc, instruction);
      if (local) {
        if (aiElementLocation()?.html !== loc.html || aiElementLocation()?.target.id !== loc.target.id) throw Error("Target berubah. Pilih ulang tombol.");
        aiElementProposal = {loc, local, instruction, generation};
        const sample = document.createElement("button");
        sample.type = "button"; sample.inert = true; sample.textContent = local.label;
        for (const [key, value] of Object.entries(UIGAiElement.styleContext(loc.target.element))) sample.style.setProperty(key, value);
        $("#aiElementPreview").replaceChildren(sample);
        $("#aiElementDiff").textContent = local.original + " → " + local.label;
        $("#aiElementReview").hidden = false;
        $("#aiElementStatus").textContent = "Pratinjau teks lokal tanpa AI. Ikon tetap dipertahankan saat diterapkan.";
        return;
      }
      const sourceHash = await UIGAiElement.hash(loc.html);
      $('#aiRequestCancel').hidden = false;
      const section = loc.mode === 'section';
      const result = await aiElementPost(section ? endpoints.aiSectionPreview : endpoints.aiElementPreview, {
        ...ref, page: loc.name, source_hash: sourceHash, path: loc.path, target_id: loc.target.id, tag: loc.tag, instruction,
        ...(section ? {} : { styles: UIGAiElement.styleContext(loc.target.element) })
      }, controller.signal);
      if (generation !== aiElementGeneration || aiElementLocation()?.html !== loc.html) return;
      aiElementProposal = { ...result, loc, generation };
      const preview = $('#aiElementPreview');
      if (section) {
        const frame = document.createElement('iframe');
        frame.setAttribute('sandbox', ''); frame.title = 'Pratinjau usulan section';
        frame.srcdoc = UIGAiSection.preview(loc.html, loc.path, loc.target.id, loc.namespace, loc.singleIndex, result.patch, loc.target.element);
        preview.replaceChildren(frame);
        $('#aiElementDiff').textContent = result.patch.operations.map(op =>
          op.type === 'text' ? 'Teks: ' + op.value : op.type === 'move' ? 'Pindahkan sebelum ' + op.value : op.property + ': ' + op.value).join('\n');
        $('#aiElementReview').hidden = false; $('#aiElementStatus').textContent = 'Tinjau section sebelum menerapkan.';
        return;
      }
      if (Array.isArray(result.patch.text)) {
        const edited = UIGAiElement.apply(loc.html, loc.path, loc.tag, loc.target.id, result.patch);
        const heading = UIGAiElement.atPath(UIGAiElement.parse(edited), loc.path);
        const sample = document.createElement(loc.tag);
        sample.inert = true;
        // Salin hanya teks dan format dasar ke pratinjau, tanpa atribut HTML sumber.
        function copyText(source, destination) {
          for (const child of source.childNodes) {
            if (child.nodeType === 3) destination.append(document.createTextNode(child.data));
            else if (child.nodeType === 1 && child.matches('br,em,strong,span,b,i,small,u')) {
              const inline = document.createElement(child.localName);
              copyText(child, inline);
              destination.append(inline);
            }
          }
        }
        copyText(heading, sample);
        for (const item of result.patch.styles) sample.style.setProperty(item.property, item.value);
        preview.replaceChildren(sample);
        $('#aiElementDiff').textContent = ['Teks: ' + result.patch.text.join(' '),
          ...result.patch.styles.map(item => item.property + ': ' + item.value)].join('\n');
        $('#aiElementReview').hidden = false;
        $('#aiElementStatus').textContent = 'Tinjau judul dari AI. Tampilan akhir mengikuti gaya desain.';
        return;
      }
      if (loc.target.element.children.length) {
        const frame = document.createElement('iframe');
        frame.setAttribute('sandbox', ''); frame.title = 'Pratinjau gaya elemen';
        frame.srcdoc = UIGAiSection.preview(loc.html, loc.path, loc.target.id, loc.namespace, loc.singleIndex, {
          operations: result.patch.styles.map(item => ({ type: 'style', target: loc.target.id, ...item }))
        }, loc.target.element);
        preview.replaceChildren(frame);
        $('#aiElementDiff').textContent = result.patch.styles.map(item => item.property + ': ' + item.value).join('\n');
        $('#aiElementReview').hidden = false; $('#aiElementStatus').textContent = 'Tinjau sebelum menerapkan.';
        return;
      }
      const sample = document.createElement(loc.tag);
      sample.inert = true;
      if (loc.tag === 'img') {
        const src = loc.target.element.getAttribute('src') || '';
        if (/^(?:https?:\/\/|\/|data:image\/(?:png|jpeg|webp);base64,)/i.test(src)) sample.src = src;
        sample.alt = 'Pratinjau gambar';
      } else sample.textContent = result.patch.text ?? loc.target.element.textContent;
      for (const [property, value] of Object.entries(UIGAiElement.styleContext(loc.target.element))) sample.style.setProperty(property, value);
      for (const item of result.patch.styles) sample.style.setProperty(item.property, item.value);
      preview.replaceChildren(sample);
      $('#aiElementDiff').textContent = [
        ...(result.patch.text !== null ? ['Teks: ' + result.patch.text] : []),
        ...result.patch.styles.map(item => item.property + ': ' + item.value),
      ].join('\n');
      $('#aiElementReview').hidden = false; $('#aiElementStatus').textContent = 'Tinjau sebelum menerapkan.';
    } catch (error) {
      if (generation === aiElementGeneration && error.name !== 'AbortError') $('#aiElementStatus').textContent = error.message;
    } finally {
      if (generation === aiElementGeneration) {
        aiElementRequest = null; $('#aiRequestCancel').hidden = true;
        $('#aiElementGenerate').disabled = !aiElementLocation() || !$('#aiElementPrompt').value.trim();
      }
    }
  }
  // Menerapkan perubahan elemen yang disetujui.
  async function applyAiElement() {
    const proposal = aiElementProposal;
    if (!proposal || !isAiGeneratedProject()) return;
    $('#aiElementApply').disabled = true;
    try {
      const result = proposal.local ? null : await aiElementPost(proposal.loc.mode === 'section' ? endpoints.aiSectionConfirm : endpoints.aiElementConfirm, { ticket: proposal.ticket });
      const loc = aiElementLocation();
      if (aiElementProposal !== proposal || !loc || loc.html !== proposal.loc.html || loc.target.id !== proposal.loc.target.id
          || loc.name !== proposal.loc.name) throw Error('Target telah berubah. Buat usulan baru.');
      if (proposal.local) {
        if (loc.mode !== "element" || proposal.generation !== aiElementGeneration || $("#aiElementPrompt").value.trim() !== proposal.instruction)
          throw Error("Instruksi berubah. Buat pratinjau baru.");
        const current = localLabel(loc, proposal.instruction);
        if (!current || current.html !== proposal.local.html) throw Error("Target berubah. Buat pratinjau baru.");
        loc.page.html = current.html;
      } else loc.page.html = loc.mode === 'section'
        ? UIGAiSection.apply(loc.html, loc.path, loc.tag, loc.target.id, loc.namespace, loc.singleIndex, result.patch)
        : UIGAiElement.apply(loc.html, loc.path, loc.tag, loc.target.id, result.patch);
      resetAiElementReview(); saveDraft(); renderMockup(true);
      toast(loc.mode === 'section' ? 'Perubahan section diterapkan.' : 'Perubahan elemen diterapkan.');
    } catch (error) { $('#aiElementStatus').textContent = error.message; }
    finally { $('#aiElementApply').disabled = false; }
  }

  /* ---------- 16. INISIALISASI TAMPILAN ---------- */
  // Simpan perubahan terakhir tanpa mematikan editor jika sinkronisasi gagal.
  function captureBeforeExit() {
    if (!$('#generatorFlow').classList.contains('stage-edit') || isAiGeneratedProject()) return;
    const frame = mockEl.querySelector('iframe[data-ai-code-page],iframe[data-bundled-template]');
    const root = frame?.contentDocument?.body || mockEl;
    const baseline = canvasBaselines.get(root);
    if (baseline !== undefined && cleanCanvasMarkup(root) !== baseline) persistCanvasPage(true);
  }

  async function returnToDashboard(event) {
    const flow = $('#generatorFlow');
    if (flow.inert || manualSaveBusy) return;
    const button = event.currentTarget;
    const sequence = resumeRequestSequence;
    $('#previewMore').open = false;
    flow.inert = true;
    flow.setAttribute('aria-busy', 'true');
    try {
      captureBeforeExit();
      const record = await flushDraftSave();
      if (sequence !== resumeRequestSequence || record !== activeRecord) return;
      if (record?.dirty || record?.manual || record?.conflict) throw new Error('Draft belum siap.');
      resetAiElementReview();
      flow.classList.remove('stage-edit', 'is-final-preview');
      setSidebarCollapsed(false);
      location.hash = '#overview';
    } catch {
      if (sequence !== resumeRequestSequence) return;
      if (activeRecord?.conflict) {
        $('#draftReviewBtn').click();
      } else {
        toast(activeRecord?.manual
          ? 'Konfirmasi penyimpanan proyek sebelum kembali ke dashboard.'
          : 'Perubahan belum tersimpan. Periksa koneksi lalu klik panah untuk mencoba lagi.', 'error');
      }
    } finally {
      flow.inert = false;
      flow.removeAttribute('aria-busy');
      if (sequence === resumeRequestSequence && location.hash !== '#overview') button.focus();
    }
  }
  $('#previewBack').addEventListener('click', returnToDashboard);
  $('#previewSave').addEventListener('click', () => $('#saveBtn').click());
  $('#previewExport').addEventListener('click', () => $('#exportBtn').click());
  $('#previewEdit').addEventListener('click', () => $('#editMockupBtn').click());
  $('#previewPlay').addEventListener('click', () => {
    const pages = [...currentPrototypePages()];
    if (!pages.length || !window.UIGInteractivePrototype) return;
    const template = TEMPLATES[state.type] || TEMPLATES.velora;
    const files = template.bundle && state.templateReady
      ? Object.fromEntries(pages.filter(page => template.pageFiles?.[page]).map(page =>
        [page, new URL(bundledTemplateUrl(template, page), location.origin).href])) : {};
    const snapshotDocument = (doc, page) => {
      const copy = new DOMParser().parseFromString('<!doctype html>' + doc.documentElement.outerHTML, 'text/html');
      const saved = state.customPages?.[page];
      if (typeof saved === 'string' && saved.startsWith(bundledCanvasEditPrefix)) {
        copy.body.innerHTML = saved.slice(bundledCanvasEditPrefix.length);
      }
      return { html: '<!doctype html>' + copy.documentElement.outerHTML, base: doc.baseURI };
    };
    const render = async page => {
      if (state.templateReady && template.bundle) {
        const live = mockEl.querySelector('iframe[data-bundled-template]');
        if (page === state.currentPage && live?.contentDocument?.body?.innerText.trim().length > 20) return snapshotDocument(live.contentDocument, page);
        // Only known, application-bundled templates are rendered here. AI HTML never runs scripts.
        const url = files[page];
        if (!url || new URL(url).origin !== location.origin) throw new Error('Template tidak tersedia');
        const response = await fetch('/prototype/bundle-source?path=' + encodeURIComponent(new URL(url).pathname),
          { credentials: 'same-origin', signal: AbortSignal.timeout(30000) });
        if (!response.ok) throw new Error('Template tidak tersedia');
        const source = new DOMParser().parseFromString((await response.json()).html, 'text/html');
        const base = source.querySelector('base');
        const baseUrl = new URL(base?.getAttribute('href') || url, url).href;
        const baseElement = base || source.createElement('base');
        baseElement.href = baseUrl;
        if (!base) source.head.prepend(baseElement);
        source.querySelectorAll('link,script[src],iframe,object,embed,meta[http-equiv]').forEach(el => {
          if (el.matches('link,script[src]')) {
            const attr = el.matches('link') ? 'href' : 'src';
            try {
              const dest = new URL(el.getAttribute(attr), baseUrl);
              if (dest.origin === location.origin && dest.pathname.startsWith('/assets/template-sites/')) return;
            } catch { /* Ignore invalid bundle resources. */ }
          }
          el.remove();
        });
        const policy = source.createElement('meta'); policy.httpEquiv = 'Content-Security-Policy';
        policy.content = "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'none'; form-action 'none'; frame-src 'none'; base-uri 'self'";
        const isolation = source.createElement('script');
        isolation.textContent = `for(const key of ['localStorage','sessionStorage']){try{const m=new Map();Object.defineProperty(window,key,{value:{getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear()}})}catch{}}`;
        source.head.prepend(policy, isolation);
        const loader = document.createElement('iframe');
        loader.hidden = true; loader.setAttribute('sandbox', 'allow-same-origin allow-scripts');
        loader.src = '/prototype/bundle-source?path=' + encodeURIComponent(new URL(url).pathname) + '&shell=1';
        try {
          await new Promise((resolve, reject) => {
            let expired = false;
            const timeout = setTimeout(() => { expired = true; reject(new Error('Template belum siap')); }, 8000);
            loader.onload = () => {
              loader.onload = null;
              try {
                // Velora's bundled router reads pathname at startup. Its static
                // export paths map to the app's routes, not the asset directory.
                const routeUrl = new URL(url);
                if (template.bundle === 'velora') {
                  const match = routeUrl.pathname.match(/\/velora\/dist\/(?:([^/]+)\/)?index\.html$/);
                  if (match) routeUrl.pathname = match[1] ? '/' + match[1] : '/';
                }
                loader.contentWindow.history.replaceState(null, '', routeUrl.href);
                const doc = loader.contentDocument;
                doc.open(); doc.write('<!doctype html>' + source.documentElement.outerHTML); doc.close();
              } catch { expired = true; clearTimeout(timeout); reject(new Error('Template belum siap')); }
            };
            document.body.appendChild(loader);
            const check = () => {
              if (expired) return;
              const body = loader.contentDocument?.body;
              const ready = body && (body.querySelector('#root')?.children.length
                || (!body.querySelector('#root') && body.querySelector('main,nav,header,h1,section,article')));
              if (ready) { clearTimeout(timeout); resolve(); }
              else setTimeout(check, 100);
            };
            check();
          });
          return snapshotDocument(loader.contentDocument, page);
        } finally { loader.remove(); }
      }
      const markup = state.customPages?.[page] || (state.templateReady ? renderTemplatePage(state, page) : renderPrototypePage(state, page));
      const parsed = new DOMParser().parseFromString(markup, 'text/html');
      const aiFrame = parsed.querySelector('iframe[data-ai-code-page]');
      if (aiFrame) return { html: aiFrame.getAttribute('srcdoc') || '', base: location.href };
      const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${MOCKUP_CSS}</style></head><body style="margin:0"><div class="mk ${state.templateReady ? 'mk-template-flat' : ''}" style="${mockupVars(state)}">${markup}</div></body></html>`;
      return { html, base: location.href };
    };
    window.UIGInteractivePrototype.open({ pages, initialPage: state.currentPage || pages[0], device, files, render,
      labels: state.application?.prototypePageLabels || {},
      singlePage: state.application?.site_structure === 'single_page',
      onClose: () => {
        const mobileButton = document.querySelector('[data-mobile-tool="prototype"]');
        if (mobileButton && mobileButton.getClientRects().length) mobileButton.focus();
        else $('#previewPlay').focus();
      } });
  });
  $('#previewReview').addEventListener('click', () => $('#draftReviewBtn').click());
  $$('[data-preview-device]').forEach(button => button.addEventListener('click', () => {
    $(`#deviceSeg [data-device="${button.dataset.previewDevice}"]`).click();
    updateFinalPreview();
  }));
  $('#previewPageNav').addEventListener('click', event => {
    const button = event.target.closest('[data-preview-page]');
    if (!button || button.dataset.previewPage === state.currentPage) return;
    state.currentPage = button.dataset.previewPage;
    resetAiElementReview();
    const singleFrame = state.application?.site_structure === 'single_page' && mockEl.querySelector('iframe[data-ai-code-page="__single__"]');
    const section = singleFrame && [...(singleFrame.contentDocument?.querySelectorAll('[data-generated-page]') || [])]
      .find(item => item.dataset.generatedPage === state.currentPage);
    if (section) {
      singleFrame.contentWindow.scrollTo({ top: section.offsetTop - 84, behavior: 'smooth' });
      updateFinalPreview(); saveDraft();
    } else { saveDraft(); renderMockup(true); }
    $$('#previewPageNav [data-preview-page]').find(item => item.dataset.previewPage === state.currentPage)?.focus();
  });
  [['#previewRegenerate', '#regenerateAiPageBtn'], ['#previewRename', '#editTemplateSettingsBtn'],
    ['#previewTemplate', '#chooseAnotherTemplateBtn']].forEach(([preview, original]) => {
    $(preview).addEventListener('click', () => { $('#previewMore').open = false; $(original).click(); });
  });
  $('#previewContrast').addEventListener('click', () => {
    const flow = $('#generatorFlow');
    flow.classList.toggle('show-preview-contrast');
    $('#previewContrast').textContent = flow.classList.contains('show-preview-contrast') ? 'Tutup pemeriksaan kontras' : 'Periksa kontras';
    $('#previewMore').open = false;
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('#previewMore')) $('#previewMore').open = false;
  });
  $('#previewMore').addEventListener('keydown', event => {
    if (event.key === 'Escape') { $('#previewMore').open = false; $('#previewMore summary').focus(); }
  });
  $('#workspaceBack').addEventListener('click', returnToDashboard);
  $('#workspaceSave').addEventListener('click', () => setFlowStep('finished'));
  $('#workspaceZoomFit').addEventListener('click', () => { workspaceZoom = 'fit'; fitPreview(); });
  $('#workspaceZoomScreen').addEventListener('click', () => { workspaceZoom = 'screen'; fitPreview(); });
  $('#workspaceZoomReset').addEventListener('click', () => { workspaceZoom = 1; fitPreview(); });
  $('#workspaceZoomValue').addEventListener('change', event => {
    const value = Number(event.target.value);
    workspaceZoom = Number.isFinite(value) && value >= 10 && value <= 200 ? value / 100 : 'fit';
    event.target.blur(); fitPreview();
  });
  $('#workspaceZoomValue').addEventListener('keydown', event => {
    if (event.key === 'Enter') event.target.blur();
  });
  const changeWorkspaceZoom = delta => {
    const current = typeof workspaceZoom === 'number' ? workspaceZoom : parseFloat(mockEl.style.zoom) || 1;
    workspaceZoom = Math.max(.1, Math.min(2, Math.round((current + delta) * 100) / 100)); fitPreview();
  };
  $('#workspaceZoomIn').addEventListener('click', () => changeWorkspaceZoom(.1));
  $('#workspaceZoomOut').addEventListener('click', () => changeWorkspaceZoom(-.1));
  [['#workspacePagesToggle', 'workspace-pages-open'], ['#workspacePanelToggle', 'workspace-panel-open']].forEach(([id, name]) => {
    $(id).addEventListener('click', () => {
      const open = $('#generatorFlow').classList.toggle(name);
      $(id).setAttribute('aria-expanded', String(open));
    });
  });
  $('#canvasInspector').querySelectorAll('[data-manual-style]').forEach(input => input.addEventListener('change', () => {
    if (!selectedCanvasElement || isAiGeneratedProject() || !$('#generatorFlow').classList.contains('stage-edit')) return;
    if (!input.checkValidity() || input.value === '') return;
    selectedCanvasElement.style[input.dataset.manualStyle] = input.value + (input.dataset.unit || '');
    canvasCssInput.value = selectedCanvasElement.style.cssText;
    canvasHtmlInput.value = selectedCanvasElement.outerHTML;
    groupEditorInput('manual-style:' + input.dataset.manualStyle); persistCanvasPage();
  }));
  targetPicker = UIGEditorTargets.createPicker({
    host: $('#targetPicker'), container: mockEl, keepActiveOnEscape: true, automatic: true,
    namespace: () => (state.type || 'design') + '_' + (state.application?.site_structure === 'single_page' ? 'single' : state.currentPage || 'Home'),
    onActivate: () => selectCanvasElement(null, mockEl),
    onClear: () => { resetAiElementReview(); updateAiScopeControls(); if (isAiGeneratedProject()) syncPrototypeInteractionPanel(null); },
    onSelect: target => { if (isAiGeneratedProject()) { showAiElementTarget(target); syncPrototypeInteractionPanel(target.element); } },
    onKeyDown: event => {
      if (!(event.ctrlKey || event.metaKey) || !['z', 'y'].includes(event.key.toLowerCase())) return false;
      editorHistoryShortcut(event, true); return true;
    },
  });
  $('#aiElementPrompt').addEventListener('input', () => {
    $('#aiElementGenerate').disabled = !aiElementLocation() || !$('#aiElementPrompt').value.trim() || Boolean(aiElementRequest);
  });
  $('#aiScopeElement').addEventListener('click', () => targetPicker.setScope('element'));
  $('#aiScopeSection').addEventListener('click', () => targetPicker.setScope('section'));
  $('#aiRequestCancel').addEventListener('click', () => {
    const target = targetPicker.getTarget(); resetAiElementReview();
    if (target) showAiElementTarget(target);
    $('#aiElementStatus').textContent = 'Permintaan dibatalkan.';
  });
  $('#aiElementGenerate').addEventListener('click', generateAiElement);
  $('#aiElementApply').addEventListener('click', applyAiElement);
  $('#aiElementCancel').addEventListener('click', () => {
    const target = targetPicker.getTarget(); resetAiElementReview();
    if (target) showAiElementTarget(target);
  });
  syncControls();
  syncSwatches();
  renderMockup(true);
  updateCount();
  Store.remove('uig_stats');
  route();
  const subscriptionUrl = new URL(location.href);
  if (subscriptionUrl.searchParams.get('packages') === '1') {
    subscriptionUrl.searchParams.delete('packages');
    history.replaceState(history.state, '', subscriptionUrl);
    openModal('#upgradeModal');
  }
  if (location.hash === '#generator' && ['template', 'ai'].includes(pendingGenerationMode)) {
    $('#methodSection [data-generation-mode="' + pendingGenerationMode + '"]')?.click();
  }
})();
