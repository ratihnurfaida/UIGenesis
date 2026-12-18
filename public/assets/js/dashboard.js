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
  const csrfToken = () => document.querySelector('meta[name="csrf-token"]')?.content || '';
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

  function updateMockupQuota(used, limit) {
    quotaEl.dataset.used = used;
    quotaEl.dataset.limit = limit ?? '';
    const sidebarQuota = $('#sidebarQuotaText');
    if (limit === null) {
      quotaEl.textContent = 'Paket Pro: mockup tanpa batas.';
      if (sidebarQuota) sidebarQuota.textContent = 'Nikmati mockup tanpa batas dan semua template.';
      return;
    }
    quotaEl.textContent = used >= limit
      ? `Kuota gratis habis: ${used} dari ${limit} mockup.`
      : `Mockup gratis tersisa: ${limit - used} dari ${limit}.`;
    if (sidebarQuota) sidebarQuota.textContent = `Paket gratis: ${Math.max(0, limit - used)} dari ${limit} mockup tersisa.`;
  }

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
  const draftBase = endpoints.draftBase;
  const draftStorage = {
    get length() { return localStorage.length; },
    key: i => localStorage.key(i), getItem: key => localStorage.getItem(key),
    setItem: (key, value) => localStorage.setItem(key, value), removeItem: key => localStorage.removeItem(key)
  };
  async function draftRequest(method, path, body, base = draftBase) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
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
  function captureDraft() {
    const flowStep = $('#generatorFlow')?.className.match(/stage-([a-z]+)/)?.[1] || savedFlowStep || 'form';
    return clone({
      state, editingId,
      flowStep,
      ...(['palette', 'design'].includes(flowStep) ? { paletteUi: {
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
  function saveDraft(paletteChanged = false) {
    if (suppressDraftCapture) return;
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
  function openModal(id) { $(id).classList.add('open'); }
  function closeModals() { $$('.modal-backdrop').forEach(m => m.classList.remove('open')); }
  $('#sidebarUpgradeBtn').addEventListener('click', () => openModal('#upgradeModal'));
  $('#upgradeModal').addEventListener('click', e => {
    const button = e.target.closest('[data-buy-plan]');
    if (!button) return;
    const notice = $('#planPurchaseNotice');
    notice.textContent = button.dataset.buyPlan === 'Studio'
      ? 'Paket Studio masih rancangan. Fitur tim dan pembelian belum tersedia.'
      : 'Pembelian Paket Pro belum tersedia karena pembayaran belum terhubung.';
    notice.hidden = false;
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
    if (!await consumeMockupUse()) return;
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
  $('#siteStructure').addEventListener('change', () => {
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
      <div class="template-choice-preview" aria-label="Pratinjau situs ${escapeHtml(template.label)}"><div class="template-browser-bar"><i></i><i></i><i></i><span>${escapeHtml((template.url || 'contoh').split('/')[0])}.id</span></div><div class="template-preview-viewport"></div><div class="template-preview-actions"><button type="button" data-view-template="${escapeHtml(key)}">Lihat</button><button type="button" data-use-template="${escapeHtml(key)}" data-template-preset="${index % PRESETS.length}">Gunakan</button></div><div class="template-info-inline" data-template-info-panel hidden><strong>Cocok untuk</strong><p>${escapeHtml(templateGoodFor[key] || 'Usaha atau organisasi yang membutuhkan situs web yang mudah disesuaikan.')}</p><strong>Deskripsi</strong><p>${escapeHtml(templateDescriptions[key] || 'Tampilan situs yang siap disesuaikan dengan kebutuhan Anda.')}</p></div></div>
      <div class="template-choice-copy"><div class="template-choice-title"><strong>${escapeHtml(template.label)}</strong><span>${escapeHtml(templateCategories[key] || 'Bisnis')}</span></div><button type="button" class="template-info-button" data-info-template="${escapeHtml(key)}" aria-expanded="false">Info</button></div>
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
    preview.innerHTML = `<div class="mk mk-template-flat template-preview-page" style="${mockupVars(previewState)}">${template.render(template.label, previewState)}</div>`;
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
      const searchable = `${card.textContent} ${card.dataset.templateKey}`.toLocaleLowerCase('id');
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
  $('#methodSection').addEventListener('click', event => {
    const choice = event.target.closest('[data-generation-mode]');
    if (!choice) return;
    generatorMode = choice.dataset.generationMode;
    state.templatePending = false;
    if (generatorMode === 'template') $('#templateBrandInput').value = $('#appNameInput').value.trim();
    configureSelection(() => setFlowStep('form'));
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
      saveDraft();
      return;
    }
    generatorMode = null;
    setFlowStep('form');
  });
  $('#chooseAnotherTemplateBtn').addEventListener('click', () => {
    if (!state.templateReady) return;
    generatorMode = 'template';
    $('#templateBrandInput').value = state.brand || '';
    openProjectControls(() => setFlowStep('form'));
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
  $('#editTemplatePaletteBtn').addEventListener('click', () => {
    if (!state.templateReady) return;
    const application = state.application || {};
    generatorMode = 'template';
    $('#appCategory').value = application.category || $('#appCategory').value || 'commerce';
    $('#appStyle').value = application.style || $('#appStyle').value || 'modern';
    appBrief = { ...application, name: state.brand, generationMode: 'template', templateKey: state.selectedTemplateKey || state.type };
    aiPaletteChoices = [];
    paletteChoices = stylePalettes[$('#appStyle').value] || stylePalettes.modern;
    selectedPalette = paletteChoices[0];
    selectedPaletteSource = 'community';
    $('#recommendationList').innerHTML = '';
    $('#recommendationNote').textContent = 'Pilih palet untuk memperbarui warna template. Halaman dan hasil edit tetap disimpan.';
    renderBuiltInPalettes($('#appStyle').value);
    syncPaletteSelection();
    $('#prepareDesignBtn').disabled = false;
    openProjectControls(() => setFlowStep('palette'));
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
        if (info) { info.setAttribute('aria-expanded', 'false'); info.textContent = 'Info'; }
      });
      if (willOpen && panel) {
        panel.hidden = false;
        infoButton.setAttribute('aria-expanded', 'true');
        infoButton.textContent = 'Sembunyikan info';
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
    state = defaultState();
    state.type = type;
    state.selectedTemplateKey = type;
    state.colors = { ...(TEMPLATES[type].colors || PRESETS[Number(button.dataset.templatePreset) || 0].colors) };
    state.brand = $('#templateBrandInput').value.trim();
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
    saveDraft();
    toast(`${TEMPLATES[type].label} dipilih. Lengkapi kebutuhan aplikasinya.`);
  });

  function openTemplatePreview(key) {
    const template = TEMPLATES[key];
    if (!template) return;
    document.querySelector('.template-dialog-backdrop')?.remove();
    const dialog = document.createElement('div');
    dialog.className = 'modal-backdrop open template-dialog-backdrop is-preview';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', `Pratinjau ${template.label}`);
    const body = template.bundle
      ? `<iframe class="template-full-frame" title="Pratinjau ${escapeHtml(template.label)}" src="/assets/template-sites/${escapeHtml(template.bundle)}/${escapeHtml(template.pageFiles?.Home || template.pageFiles?.[template.pages?.[0]] || 'index.html')}"></iframe>`
      : `<div class="template-full-canvas"><div class="mk mk-template-flat" style="${mockupVars({ ...defaultState(), brand: template.label, colors: { ...(template.colors || PRESETS[0].colors) } })}">${template.render(template.label, { ...defaultState(), brand: template.label, colors: { ...(template.colors || PRESETS[0].colors) } })}</div></div>`;
    dialog.innerHTML = `<section class="template-dialog-panel"><header class="template-dialog-head"><strong>Pratinjau ${escapeHtml(template.label)}</strong><button type="button" data-template-dialog-close aria-label="Tutup">×</button></header>${body}</section>`;
    document.body.append(dialog);
    dialog.addEventListener('click', event => {
      if (event.target === dialog || event.target.closest('[data-template-dialog-close]')) dialog.remove();
    });
    dialog.addEventListener('keydown', event => {
      if (event.key === 'Escape') dialog.remove();
    });
    dialog.querySelector('[data-template-dialog-close]').focus();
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
      if (!selectedPages.includes(existing) && selectedPages.length >= 12) { message.textContent = 'Maksimal 12 halaman. Hapus pilihan lain untuk menambah halaman.'; return; }
      if (!selectedPages.includes(existing)) selectedPages.push(existing);
      renderCategoryOptions(category, selectedPages, $$('#featureOptions input:checked').map(item => item.value));
      saveDraft();
      input.value = '';
      return;
    }
    if (selectedPages.length >= 12) { message.textContent = 'Maksimal 12 halaman. Hapus pilihan lain untuk menambah halaman.'; return; }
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
    const exceededPageLimit = pages.length > 12;
    if (exceededPageLimit) {
      const changedInput = event.target;
      if (changedInput.matches('input[type="checkbox"]')) changedInput.checked = false;
      pages = $$('#pageOptions input:checked').map(input => input.value);
    }
    const selectedFeatures = $$('#featureOptions input:checked').map(input => input.value);
    renderCategoryOptions(category, pages, selectedFeatures);
    if (exceededPageLimit) $('#customPageMessage').textContent = 'Maksimal 12 halaman yang bisa dipilih.';
    saveDraft();
  });
  $('#featureOptions').addEventListener('change', saveDraft);
  const isAiGeneratedProject = () => !state.templateReady
    && state.application?.generationMode !== 'template'
    && Boolean(state.application?.generationMode === 'ai' || state.application?.aiMockup);
  function setFlowStep(step) {
    const wasEditing = $('#generatorFlow').classList.contains('stage-edit');
    // AI mockups are changed by regenerating a page, never with the canvas editor.
    if (step === 'edit' && isAiGeneratedProject()) step = 'finished';
    $('#generatorFlow').className = `gen stage-${step}`;
    const panel = $('.gen-panel');
    if (panel) panel.scrollTop = 0;
    const formStep = step === 'form';
    const templateConfigStep = formStep && generatorMode === 'template' && Boolean(state.templatePending);
    $('#viewSub').textContent = generatorMode === 'template'
      ? (step === 'form' ? (templateConfigStep ? 'Beri nama template, lalu lanjutkan ke pratinjau.' : 'Sesuaikan nama dan kebutuhan dasar. Tata letak mengikuti template pilihan Anda.') : ['mockup', 'edit', 'finished'].includes(step) ? 'Template siap disesuaikan langsung di pratinjau.' : 'Pilih warna dan tinjau template sebelum digunakan.')
      : GENERATOR_STEP_COPY[step] || VIEWS.generator[1];
    const previewStep = ['mockup', 'edit', 'finished'].includes(step);
    $('#menuBtn').hidden = false;
    if (previewStep) setSidebarCollapsed(true);
    const choosingMethod = formStep && !generatorMode;
    $('.main').classList.toggle('generator-intro', choosingMethod);
    $('#flowSteps').hidden = choosingMethod;
    quotaEl.hidden = choosingMethod || generatorMode === 'template' || state.templateReady || state.templatePending;
    $('#methodSection').hidden = !choosingMethod;
    $('#templateSection').hidden = !formStep || generatorMode !== 'template' || templateConfigStep;
    $('#briefSection').hidden = !formStep || (generatorMode !== 'ai' && !templateConfigStep);
    $('#briefTitle').textContent = templateConfigStep ? 'Beri nama template' : 'Formulir Kebutuhan Aplikasi';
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
    $('#editTemplatePaletteBtn').hidden = !['mockup', 'edit', 'finished'].includes(step) || !state.templateReady;
    const aiMockup = state.application?.aiMockup;
    const hasCurrentAiPage = isAiGeneratedProject()
      && (aiMockup?.pages || []).some(page => page.name === state.currentPage);
    $('#regenerateAiPageBtn').hidden = !['mockup', 'finished'].includes(step)
      || !hasCurrentAiPage || Boolean(aiMockup?.isGenerating || aiMockup?.isRegenerating);
    $('#editMockupBtn').hidden = isAiGeneratedProject() || !['mockup', 'edit', 'finished'].includes(step);
    $('#editMockupBtn').textContent = step === 'edit' ? 'Selesai Edit' : step === 'finished' ? 'Edit Lagi' : 'Edit di Mockup';
    $('#editMockupBtn').className = `tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:rounded-[10px] tw:px-3 tw:py-[7px] tw:text-[13px] ${step === 'edit' ? 'tw:border-transparent tw:bg-[var(--brand)] tw:text-[var(--text-primary)] tw:shadow-sm hover:tw:bg-[var(--primary-hover)] finish-edit-cta' : 'tw:border-[var(--border)] tw:bg-[var(--primary-soft)] tw:text-[var(--text-primary)] hover:tw:border-[var(--primary)] hover:tw:bg-[var(--primary-soft)]'}`;
    $('#canvasColorTool').hidden = step !== 'edit';
    $('#canvasEditHint').hidden = step !== 'edit';
    $('#canvasEditHint').textContent = step === 'edit' ? 'Pilih teks, gambar, atau kartu di pratinjau. Kartu bisa diseret.' : '';
    $('#canvasInspector').hidden = !['edit', 'mockup'].includes(step);
    $('#canvasInspector').classList.toggle('is-preview-only', step === 'mockup');
    $('#codeBtn').hidden = step !== 'edit';
    $('#exportBtn').hidden = step !== 'finished';
    $('#openBtn').hidden = true;
    $('#saveBtn').hidden = step !== 'finished';
    if (step === 'edit') beginCanvasEdit(); else if (wasEditing) finishCanvasEdit();
    const order = ['form', 'palette', 'design', 'mockup', 'edit', 'finished'];
    $$('[data-flow]').forEach(el => {
      const i = order.indexOf(el.dataset.flow), current = order.indexOf(step);
      const active = i === current;
      const done = i < current;
      el.classList.toggle('active', active);
      el.classList.toggle('done', done);
      el.classList.toggle('tw:text-[var(--brand)]', active);
      el.querySelector('b')?.classList.toggle('tw:bg-[var(--brand)]', active);
      el.querySelector('b')?.classList.toggle('tw:text-[var(--text-primary)]', active);
      el.querySelector('b')?.classList.toggle('tw:bg-[rgba(202,181,244,.5)]', done);
      el.querySelector('b')?.classList.toggle('tw:text-[var(--primary)]', done);
    });
    saveDraft();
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
  function renderPageSwitcher() {
    const bar = $('#prototypePages');
    if (!bar) return;
    const templatePages = state.templateReady
      ? [...new Set([...(TEMPLATES[state.type]?.pages || []), ...(state.templatePages || [])])]
      : [];
    const allPages = state.application?.pages || templatePages;
    const generatedNames = new Set((state.application?.aiMockup?.pages || []).map(page => page.name));
    const pages = state.application?.aiMockup?.isGenerating ? allPages.filter(page => generatedNames.has(page)) : allPages;
    bar.hidden = !pages.length || !['mockup', 'edit', 'finished'].some(step => $('#generatorFlow').classList.contains(`stage-${step}`));
    if (state.application?.site_structure === 'single_page') bar.hidden = true;
    bar.innerHTML = `<strong class="prototype-pages-heading">Prototype · halaman</strong>${pages.map(page => `<button type="button" data-prototype-page="${escapeHtml(page)}" class="${page === state.currentPage ? 'active' : ''}" aria-pressed="${page === state.currentPage}">${escapeHtml(page)}</button>`).join('')}`;
  }
  function currentPrototypePages() {
    const templatePages = state.templateReady
      ? [...new Set([...(TEMPLATES[state.type]?.pages || []), ...(state.templatePages || [])])]
      : [];
    return state.application?.pages || templatePages;
  }
  let selectedCanvasElement = null, selectedCanvasTextElement = null, selectedCanvasRoot = null;
  let canvasPointerDrag = null, suppressCanvasClick = false;
  const bundledCanvasEditPrefix = '<!-- UIGenesis bundled template edit v1 -->';
  const canvasCardSelector = '.mk-card,.mk-prod,.mk-post,.mk-work,article,[data-card],[class~="card"],[class*="-card"],[class*="Card"],.ug-grid-2>*,.ug-grid-3>*,.mk-g2>*,.mk-g3>*';
  const canvasMovableSelector = 'h1,h2,h3,h4,h5,h6,p,a,button,img,.mk-img,[class*="image"],[class*="Image"],[class*="photo"],[class*="Photo"],[class*="visual"],[class*="Visual"],[class*="media"],[class*="Media"],span,strong,b,li';
  const canvasTextSelector = 'h1,h2,h3,h4,h5,h6,p,a,button,span,strong,b,li';
  function isCanvasPhotoBlock(element) {
    if (!element || element.tagName === 'IMG') return false;
    if (element.classList?.contains('mk-img')) return true;
    return element.ownerDocument.defaultView.getComputedStyle(element).backgroundImage.includes('url(');
  }
  const canvasTextInput = $('#canvasTextInput'), canvasCssInput = $('#canvasCssInput'), canvasHtmlInput = $('#canvasHtmlInput');
  function canvasColorHex(value, fallback) {
    const match = String(value || '').match(/rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (match) return `#${match.slice(1, 4).map(channel => Number(channel).toString(16).padStart(2, '0')).join('')}`;
    return /^#[\da-f]{6}$/i.test(value) ? value : fallback;
  }
  function updateCanvasInspector(element) {
    $('#canvasSelectedLabel').textContent = element ? `<${element.tagName.toLowerCase()}${element.classList?.length ? '.' + [...element.classList].slice(0, 2).join('.') : ''}>` : 'Pilih teks atau kartu';
    selectedCanvasTextElement = element && element.matches('h1,h2,h3,h4,h5,h6,p')
      ? element
      : element && !element.children.length && element.matches(canvasTextSelector)
        ? element
        : element?.querySelector('h1,h2,h3,h4,h5,h6,p,a,button,span,strong,b,li');
    canvasTextInput.disabled = !selectedCanvasTextElement;
    canvasTextInput.value = selectedCanvasTextElement?.textContent.trim() || '';
    canvasCssInput.disabled = !element;
    canvasCssInput.value = element?.style?.cssText || '';
    canvasHtmlInput.disabled = !element;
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
  }
  function cleanCanvasMarkup(container) {
    const clone = container.cloneNode(true);
    clone.querySelectorAll('[contenteditable], [draggable], [data-canvas-draggable], [data-canvas-dragging], [data-canvas-drop-before]').forEach(el => {
      ['contenteditable', 'draggable', 'data-canvas-draggable', 'data-canvas-dragging', 'data-canvas-drop-before'].forEach(attr => el.removeAttribute(attr));
    });
    clone.querySelectorAll('.canvas-selected-element').forEach(el => {
      el.classList.remove('canvas-selected-element');
      if (!el.getAttribute('class')) el.removeAttribute('class');
    });
    return clone.innerHTML;
  }
  function alignmentGuideLayer(root) {
    const doc = root.ownerDocument;
    let layer = doc.getElementById('uigenesisAlignmentGuides');
    if (layer) return layer;
    layer = doc.createElement('div');
    layer.id = 'uigenesisAlignmentGuides';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText = 'position:fixed;inset:0;z-index:2147483000;pointer-events:none;overflow:hidden;';
    for (const axis of ['x', 'y']) {
      const line = doc.createElement('i');
      line.dataset.guideAxis = axis;
      line.style.cssText = `position:absolute;display:none;background:#6d4aff;box-shadow:0 0 0 1px #fff9;${axis === 'x' ? 'top:0;bottom:0;width:1px' : 'left:0;right:0;height:1px'}`;
      layer.appendChild(line);
    }
    (doc.body || root).appendChild(layer);
    return layer;
  }
  function updateAlignmentGuides(drag, dx, dy, zoom) {
    const layer = alignmentGuideLayer(drag.root);
    const draggedRect = drag.card.getBoundingClientRect();
    const rect = { left: draggedRect.left, right: draggedRect.right, top: draggedRect.top, bottom: draggedRect.bottom, width: draggedRect.width, height: draggedRect.height };
    const xPoints = [rect.left, rect.left + rect.width / 2, rect.right];
    const yPoints = [rect.top, rect.top + rect.height / 2, rect.bottom];
    let xGuide = null, yGuide = null, xDistance = 7, yDistance = 7;
    drag.root.querySelectorAll(canvasMovableSelector + ',[data-canvas-draggable="true"]').forEach(other => {
      if (other === drag.card || drag.card.contains(other) || other.contains(drag.card)) return;
      const otherRect = other.getBoundingClientRect();
      const otherX = [otherRect.left, otherRect.left + otherRect.width / 2, otherRect.right];
      const otherY = [otherRect.top, otherRect.top + otherRect.height / 2, otherRect.bottom];
      xPoints.forEach((point, index) => otherX.forEach(candidate => { const distance = Math.abs(point - candidate); if (distance < xDistance) { xDistance = distance; xGuide = candidate; } }));
      yPoints.forEach((point, index) => otherY.forEach(candidate => { const distance = Math.abs(point - candidate); if (distance < yDistance) { yDistance = distance; yGuide = candidate; } }));
    });
    const xLine = layer.querySelector('[data-guide-axis="x"]'), yLine = layer.querySelector('[data-guide-axis="y"]');
    if (xGuide !== null) { xLine.style.display = 'block'; xLine.style.left = `${xGuide}px`; }
    else xLine.style.display = 'none';
    if (yGuide !== null) { yLine.style.display = 'block'; yLine.style.top = `${yGuide}px`; }
    else yLine.style.display = 'none';
  }
  function hideAlignmentGuides(root) {
    root.ownerDocument.getElementById('uigenesisAlignmentGuides')?.remove();
  }
  function selectCanvasElement(element, root) {
    if (selectedCanvasElement) selectedCanvasElement.classList.remove('canvas-selected-element');
    selectedCanvasElement = element || null;
    selectedCanvasRoot = root || element?.ownerDocument || mockEl;
    if (element) element.classList.add('canvas-selected-element');
    updateCanvasInspector(element);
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
  function prepareCanvasEditing(root) {
    root.querySelectorAll(canvasTextSelector).forEach(el => {
      const canEditNestedHeading = el.matches('h1,h2,h3,h4,h5,h6,p');
      if ((canEditNestedHeading || !el.children.length) && el.textContent.trim()) { el.contentEditable = 'true'; el.spellcheck = true; }
    });
    root.querySelectorAll(canvasCardSelector).forEach(el => {
      el.draggable = false;
      el.dataset.canvasDraggable = 'true';
    });
    if (!canvasBaselines.has(root)) canvasBaselines.set(root, cleanCanvasMarkup(root));
    if (root.__uigenesisCanvasEditor) return;
    const documentRef = root.ownerDocument;
    if (documentRef?.head && !documentRef.getElementById('uigenesisCanvasEditStyles')) {
      const style = documentRef.createElement('style');
      style.id = 'uigenesisCanvasEditStyles';
      style.textContent = '.canvas-selected-element{outline:2px solid #6d4aff!important;outline-offset:2px;cursor:grab!important}[data-canvas-draggable=true]{cursor:grab;touch-action:pan-y}[data-canvas-dragging=true]{z-index:2;opacity:.82;cursor:grabbing!important;box-shadow:0 12px 32px #17152230}';
      documentRef.head.appendChild(style);
    }
    root.addEventListener('click', event => {
      if (!$('#generatorFlow').classList.contains('stage-edit')) return;
      if (suppressCanvasClick) { suppressCanvasClick = false; event.preventDefault(); event.stopImmediatePropagation(); return; }
      const element = event.target.closest(`${canvasMovableSelector},section,header,nav`);
      if (!element) return;
      selectCanvasElement(element, root);
      if (event.target.closest('a,button')) event.preventDefault();
    }, true);
    root.addEventListener('pointerdown', event => {
      if (!$('#generatorFlow').classList.contains('stage-edit') || event.button !== 0 || event.pointerType === 'touch') return;
      const target = event.target.nodeType === Node.TEXT_NODE ? event.target.parentElement : event.target;
      const card = target.closest(canvasMovableSelector) || target.closest('[data-canvas-draggable="true"]');
      if (!card || target.closest('input,textarea,select')) return;
      try { event.target.setPointerCapture?.(event.pointerId); } catch (_) { /* pointer capture is optional */ }
      canvasPointerDrag = {
        card, root, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY,
        startTransform: card.style.transform || '',
        moved: false,
      };
    }, true);
    root.addEventListener('pointermove', event => {
      const drag = canvasPointerDrag;
      if (!drag || drag.root !== root || drag.pointerId !== event.pointerId) return;
      const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      drag.moved = true;
      event.preventDefault();
      drag.card.dataset.canvasDragging = 'true';
      const zoom = Number.parseFloat(drag.card.ownerDocument.defaultView.getComputedStyle(drag.card).zoom) || 1;
      drag.card.style.transform = `translate(${dx / zoom}px, ${dy / zoom}px) ${drag.startTransform}`.trim();
      updateAlignmentGuides(drag, dx, dy, zoom);
    }, true);
    const endCanvasPointerDrag = event => {
      const drag = canvasPointerDrag;
      if (!drag || drag.root !== root || drag.pointerId !== event.pointerId) return;
      canvasPointerDrag = null;
      delete drag.card.dataset.canvasDragging;
      hideAlignmentGuides(root);
      if (!drag.moved) return;
      suppressCanvasClick = true;
      selectCanvasElement(drag.card, root);
      persistCanvasPage();
      setTimeout(() => { suppressCanvasClick = false; }, 0);
    };
    root.addEventListener('pointerup', endCanvasPointerDrag, true);
    root.addEventListener('pointercancel', endCanvasPointerDrag, true);
    root.addEventListener('input', () => {
      if (selectedCanvasElement && root.contains(selectedCanvasElement)) updateCanvasInspector(selectedCanvasElement);
      persistCanvasPage();
    });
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
    selectedCanvasElement.style.backgroundColor = event.target.value; updateCanvasInspector(selectedCanvasElement); persistCanvasPage();
  });
  $('#canvasImageSourceInput').addEventListener('input', event => {
    if (!selectedCanvasElement) return;
    if (selectedCanvasElement.tagName === 'IMG') selectedCanvasElement.src = event.target.value;
    else if (isCanvasPhotoBlock(selectedCanvasElement)) selectedCanvasElement.style.backgroundImage = event.target.value ? `url("${event.target.value.replace(/["\\]/g, '')}")` : '';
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
    if (!target?.isConnected) { toast('Pilih elemen gambar pada mockup terlebih dahulu.', 'error'); return; }
    void (async () => {
      try {
        const source = await uploadUserImage(file);
        if (!target.isConnected) { toast('Elemen gambar sudah berubah. Pilih lagi lalu unggah gambarnya.', 'error'); return; }
        if (target.tagName === 'IMG') target.src = source;
        else if (isCanvasPhotoBlock(target)) target.style.backgroundImage = `url("${source}")`;
        else { toast('Pilih elemen gambar pada mockup terlebih dahulu.', 'error'); return; }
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
    if (!selectedCanvasElement) return;
    const replacement = safeCanvasElement(canvasHtmlInput.value, selectedCanvasElement.ownerDocument);
    if (!replacement) { toast('HTML tidak valid. Masukkan satu elemen utama.', 'error'); return; }
    selectedCanvasElement.replaceWith(replacement);
    const root = selectedCanvasRoot || mockEl;
    prepareCanvasEditing(root); selectCanvasElement(replacement, root); persistCanvasPage();
  });
  $('#clearCanvasSelectionBtn').addEventListener('click', () => selectCanvasElement(null, mockEl));
  const categoryPalettes = {
    commerce: [2, 1, 5, 0], productivity: [0, 7, 6, 2], education: [4, 0, 3, 2], wellness: [3, 2, 0, 1],
    food: [1, 3, 5, 4], portfolio: [7, 4, 0, 6], content: [4, 5, 0, 3]
  };
  const stylePalettes = { modern: [0, 2, 7], playful: [4, 5, 0], elegant: [7, 6, 4], natural: [3, 1, 2], minimal: [7, 0, 2] };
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
  function paletteForStyle(style, index) {
    const indexes = stylePalettes[style] || stylePalettes.modern;
    const position = indexes.indexOf(index);
    return stylePaletteThemes[style]?.[position] || PRESETS[index];
  }
  const paletteOverrideKey = (style, index) => `${style}:${index}`;
  function paletteSwatches(palette) {
    return `<span class="recommendation-swatches tw:grid tw:grid-cols-5 tw:overflow-hidden tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--line)]">${COLOR_ROLES.map(role => {
      const color = palette.colors[role.key];
      const ink = Color.luminance(color) > 0.2 ? '#302e2b' : '#ffffff';
      return `<i class="tw:grid tw:h-[72px] tw:min-w-0 tw:content-end tw:gap-[3px] tw:p-1.5 tw:text-[var(--swatch-ink)] tw:not-italic tw:[&_small]:overflow-hidden tw:[&_small]:text-ellipsis tw:[&_small]:whitespace-nowrap tw:[&_small]:text-[8px] tw:[&_b]:overflow-hidden tw:[&_b]:text-ellipsis tw:[&_b]:whitespace-nowrap tw:[&_b]:text-[8px]" style="--swatch:${color};--swatch-ink:${ink};background:var(--swatch)"><small>${role.label}</small><b>${color}</b></i>`;
    }).join('')}</span>`;
  }
  let communityPaletteDraft = null, communityPaletteEditIndex = null, communityActiveRole = 'primary';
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
      return `<article class="community-palette-item tw:grid tw:min-w-0 tw:content-start tw:gap-2">
        <button type="button" class="recommendation-card community-palette-card tw:grid tw:w-full tw:min-w-0 tw:content-start tw:gap-4 tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:p-4 tw:text-left tw:text-[var(--ink)] tw:transition tw:cursor-pointer tw:bg-[color-mix(in_srgb,var(--card)_90%,var(--brand)_3%)]" data-community-palette="${index}" aria-pressed="false">
          <span class="recommendation-heading tw:flex tw:items-center tw:justify-between tw:gap-2 tw:[&_b]:text-sm tw:[&_small]:mt-1 tw:[&_small]:block tw:[&_small]:text-[11px] tw:[&_small]:text-[var(--muted)]"><span><b>${escapeHtml(palette.name)}</b><small>${sourceName}</small></span><span class="recommendation-choice tw:flex-none tw:rounded-full tw:bg-[var(--surface)] tw:px-2 tw:py-1.5 tw:text-[10px] tw:font-bold tw:text-[var(--muted)]">Pilih palet</span></span>
          ${paletteSwatches(palette)}
        </button>
        <button type="button" class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-[10px] tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--primary-soft)] tw:px-3 tw:py-[7px] tw:text-[13px] tw:font-bold tw:text-[var(--text-primary)] tw:cursor-pointer tw:whitespace-nowrap tw:transition hover:tw:border-[var(--primary)] hover:tw:bg-[var(--primary-soft)] community-palette-edit tw:justify-self-start" data-edit-community-palette="${index}">Edit palet ini</button>
      </article>`;
    }).join('');
  }
  function renderCommunityPaletteEditor() {
    const palette = communityPaletteDraft;
    if (!palette) return;
    const role = COLOR_ROLES.find(item => item.key === communityActiveRole) || COLOR_ROLES[0];
    const style = $('#appStyle').value;
    const options = [...new Map((stylePaletteThemes[style] || stylePaletteThemes.modern).map(preset => [preset.colors[role.key].toLowerCase(), { color: preset.colors[role.key], name: preset.name }])).values()];
    const editor = $('#communityPaletteEditor');
    editor.hidden = false;
    editor.innerHTML = `
      <div class="community-editor-head tw:mb-4 tw:flex tw:items-start tw:justify-between tw:gap-3"><div><span class="summary-kicker tw:text-[10px] tw:font-extrabold tw:tracking-[.12em] tw:text-[var(--brand)]">EDIT PALET UIGENESIS</span><h5 class="tw:my-1 tw:text-base">Sesuaikan ${escapeHtml(palette.name)}</h5><p class="muted tw:m-0">Pilih kelompok warna yang ingin diganti, lalu pilih warna penggantinya.</p></div><span class="palette-source-badge tw:flex-none tw:rounded-full tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:px-2.5 tw:py-[7px] tw:text-[10px] tw:font-bold tw:text-[var(--muted)]">Kustom</span></div>
      <div class="palette-role-grid tw:grid tw:grid-cols-5 tw:gap-2 tw:max-[640px]:grid-cols-2">${COLOR_ROLES.map(item => `<button type="button" class="palette-role-choice tw:flex tw:min-w-0 tw:items-center tw:gap-2 tw:cursor-pointer tw:rounded-[11px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:p-2.5 tw:text-left tw:text-[var(--ink)] ${item.key === role.key ? 'active' : ''}" data-palette-role="${item.key}" aria-pressed="${item.key === role.key}"><i class="tw:size-[30px] tw:shrink-0 tw:rounded-lg tw:border tw:border-solid tw:border-black/10" style="background:${palette.colors[item.key]}"></i><span class="tw:grid tw:min-w-0 tw:gap-[3px]"><b class="tw:text-[11px]">${item.label}</b><small class="tw:text-[9px] tw:text-[var(--muted)]">${palette.colors[item.key].toUpperCase()}</small></span>${item.key === role.key ? '<strong class="tw:ml-auto tw:text-[9px] tw:text-[var(--brand)]">Dipilih</strong>' : ''}</button>`).join('')}</div>
      <div class="palette-color-pool tw:mt-3.5 tw:rounded-xl tw:bg-[var(--background)] tw:p-3.5"><div class="palette-color-pool-head tw:mb-2.5 tw:flex tw:items-center tw:justify-between tw:gap-2.5"><b class="tw:text-xs">Warna pengganti untuk ${role.label}</b><span class="muted">Pilih salah satu warna</span></div><div class="palette-color-options tw:flex tw:flex-wrap tw:gap-2">${options.map(option => `<button type="button" class="palette-color-option tw:grid tw:grid-cols-[22px_auto] tw:items-center tw:gap-[7px] tw:cursor-pointer tw:rounded-[9px] tw:border tw:border-solid tw:border-[var(--line)] tw:bg-white tw:px-2 tw:py-1.5 tw:text-[var(--ink)] ${option.color.toLowerCase() === palette.colors[role.key].toLowerCase() ? 'active' : ''}" data-palette-color="${option.color}" title="${escapeHtml(option.name)} — ${option.color}" aria-label="Gunakan ${option.color} dari palet ${escapeHtml(option.name)}"><i class="tw:size-[22px] tw:rounded-md tw:border tw:border-solid tw:border-black/10" style="background:${option.color}"></i><span class="tw:text-[10px] tw:font-bold">${option.color.toUpperCase()}</span></button>`).join('')}</div></div>
      <div class="community-editor-actions tw:mt-3.5 tw:flex tw:justify-end tw:gap-2"><button type="button" class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:border-[var(--line)] tw:bg-white tw:text-[var(--ink)] hover:tw:border-[var(--primary)] hover:tw:bg-[var(--primary-soft)]" data-community-edit-cancel>Batal</button><button type="button" class="tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-xl tw:border tw:border-solid tw:border-transparent tw:px-5 tw:py-[11px] tw:text-sm tw:font-bold tw:cursor-pointer tw:whitespace-nowrap tw:transition tw:duration-200 active:tw:translate-y-px tw:[&_svg]:size-[18px] tw:[&_svg]:shrink-0 tw:bg-[var(--brand)] tw:text-[var(--text-primary)] tw:shadow-sm hover:tw:bg-[var(--primary-hover)]" data-community-edit-save>Selesai, gunakan palet</button></div>`;
  }
  function openCommunityPaletteEditor(index) {
    const style = $('#appStyle').value;
    const key = paletteOverrideKey(style, index);
    communityPaletteEditIndex = index;
    communityPaletteDraft = JSON.parse(JSON.stringify(communityPaletteOverrides[key] || paletteForStyle(style, index)));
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
  }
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
    try {
      const csrf = document.querySelector('meta[name="csrf-token"]')?.content;
      const response = await fetch(button.dataset.endpoint, {
        method: 'POST',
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
      if (!Array.isArray(result.palettes) || result.palettes.length !== 3) throw new Error('Format palet dari AI tidak valid.');
      aiPaletteChoices = result.palettes;
      state.projectId = result.project_id || state.projectId || null;
      paletteChoices = [0, 1, 2];
      selectedPaletteSource = 'ai';
      Stats.bump('palettes', 1, { app_name: brief.name, category: brief.category, style: brief.style });
      $('#recommendationNote').textContent = generatorMode === 'template'
        ? `Palet dibuat AI berdasarkan kebutuhan dan diselaraskan dengan template ${TEMPLATES[state.selectedTemplateKey]?.label || 'pilihan Anda'}.`
        : 'Palet dibuat AI berdasarkan nama aplikasi, kategori, dan gaya desain Anda.';
    } catch (error) {
      aiPaletteChoices = [];
      const base = categoryPalettes[brief.category] || [0, 2, 1, 3];
      const preferred = stylePalettes[brief.style] || [];
      const ordered = [...new Set([...preferred, ...base])];
      paletteChoices = ordered.slice(0, 3);
      selectedPaletteSource = 'recommendation';
      toast(error.message || 'Workers AI tidak tersedia. Palet lokal ditampilkan.');
      $('#recommendationNote').textContent = `Palet lokal ditampilkan untuk gaya ${$('#appStyle').selectedOptions[0].text}: ${stylePaletteNotes[brief.style] || stylePaletteNotes.modern}.`;
    } finally {
      button.disabled = false;
      button.innerHTML = originalMarkup;
      $('#recommendationList').removeAttribute('aria-busy');
      $('#builtInPaletteGallery').removeAttribute('aria-busy');
    }
    selectedPalette = paletteChoices[0];
    renderPaletteChoices(brief);
    saveDraft();
  }
  function renderPaletteChoices(brief) {
    renderBuiltInPalettes(brief.style);
    $('#recommendationList').innerHTML = paletteChoices.map((index, i) => {
      const p = selectedPaletteSource === 'ai' ? aiPaletteChoices[index] : paletteForStyle(brief.style, index);
      const active = ['ai', 'recommendation'].includes(selectedPaletteSource) && index === selectedPalette;
      return `<button type="button" class="recommendation-card tw:grid tw:w-full tw:min-w-0 tw:content-start tw:gap-4 tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--line)] tw:bg-[var(--card)] tw:p-4 tw:text-left tw:text-[var(--ink)] tw:cursor-pointer tw:transition ${active ? 'active' : ''}" data-recommendation="${index}" aria-pressed="${active}">
        <span class="recommendation-heading tw:flex tw:items-center tw:justify-between tw:gap-2 tw:[&_b]:text-sm tw:[&_small]:mt-1 tw:[&_small]:block tw:[&_small]:text-[11px] tw:[&_small]:text-[var(--muted)]"><span><b>${p.name}</b><small>${active ? 'Rekomendasi utama' : 'Pilihan alternatif'}</small></span><span class="recommendation-choice tw:flex-none tw:rounded-full tw:bg-[var(--surface)] tw:px-2 tw:py-1.5 tw:text-[10px] tw:font-bold tw:text-[var(--muted)]">${active ? '✓ Dipilih' : 'Pilih palet'}</span></span>
        ${paletteSwatches(p)}
      </button>`;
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
    if (!['palette', 'design'].includes(payload.flowStep)) return;
    if (!paletteChoices.length) {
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
        toast('Isi nama aplikasi terlebih dahulu.', 'error');
        $('#appNameInput').focus();
        return;
      }
      const templateKey = state.selectedTemplateKey || state.type;
      const wasReady = state.templateReady;
      state.brand = brief.name.trim();
      state.templatePages = [...(TEMPLATES[templateKey]?.pages || state.templatePages || ['Home'])];
      state.currentPage = state.templatePages.includes(state.currentPage) ? state.currentPage : state.templatePages[0];
      state.templateReady = true;
      state.templatePending = false;
      state.selectedTemplateKey = templateKey;
      state.application = { ...(state.application || appBrief), ...brief, name: state.brand, pages: [...state.templatePages], generationMode: 'template', templateKey };
      if (!wasReady) { state.customPages = {}; state.customHtml = null; }
      appBrief = { ...state.application };
      generatorMode = 'template';
      syncControls(); syncSwatches(); applyColors();
      renderMockup(true); saveDraft();
      Stats.bump('mockups', 1, { project_id: editingId || null, category: brief.category, style: brief.style, source: 'template' });
      setFlowStep('mockup');
      toast(`${TEMPLATES[templateKey].label} siap. Anda dapat mengedit halaman dan mengganti palet kapan saja.`);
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
      renderBuiltInPalettes($('#appStyle').value);
      syncPaletteSelection();
      saveDraft(true);
      toast('Palet kustom siap digunakan');
    }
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
      ? 'ai'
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
    const category = $('#appCategory').selectedOptions[0].textContent;
    const style = $('#appStyle').selectedOptions[0].textContent;
    const list = items => items.length
      ? `<div class="summary-tags tw:flex tw:flex-wrap tw:gap-2">${items.map(item => `<span class="tw:rounded-full tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--primary-soft)] tw:px-3 tw:py-2 tw:text-[13px] tw:leading-[1.35] tw:text-[var(--text-primary)]">${escapeHtml(item)}</span>`).join('')}</div>`
      : '<span class="summary-empty tw:text-sm tw:text-[var(--muted)]">Belum ada pilihan</span>';
    $('#designSummary').innerHTML = `
      <div class="design-summary-head tw:flex tw:items-center tw:justify-between tw:gap-3 tw:border-b tw:border-solid tw:border-[var(--line)] tw:py-3.5"><span class="summary-kicker tw:text-xs tw:font-extrabold tw:tracking-[.1em] tw:text-[var(--brand)]">RINGKASAN DESAIN</span></div>
      <div class="design-summary-grid tw:grid tw:grid-cols-2 tw:gap-3.5 tw:py-4 tw:pb-5 tw:max-[640px]:gap-2.5">
        <section class="design-summary-item tw:flex tw:min-h-[88px] tw:min-w-0 tw:flex-col tw:justify-center tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-5 tw:py-[18px] tw:shadow-sm"><small class="tw:mb-2 tw:text-[13px] tw:leading-[1.4] tw:text-[var(--text-secondary)]">Nama aplikasi</small><strong class="tw:break-words tw:text-base tw:leading-[1.45] tw:text-[var(--text-primary)]">${escapeHtml(brief.name)}</strong></section>
        <section class="design-summary-item tw:flex tw:min-h-[88px] tw:min-w-0 tw:flex-col tw:justify-center tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-5 tw:py-[18px] tw:shadow-sm"><small class="tw:mb-2 tw:text-[13px] tw:leading-[1.4] tw:text-[var(--text-secondary)]">Kategori</small><strong class="tw:break-words tw:text-base tw:leading-[1.45] tw:text-[var(--text-primary)]">${escapeHtml(category)}</strong></section>
        <section class="design-summary-item tw:flex tw:min-h-[88px] tw:min-w-0 tw:flex-col tw:justify-center tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-5 tw:py-[18px] tw:shadow-sm"><small class="tw:mb-2 tw:text-[13px] tw:leading-[1.4] tw:text-[var(--text-secondary)]">Gaya desain</small><strong class="tw:break-words tw:text-base tw:leading-[1.45] tw:text-[var(--text-primary)]">${escapeHtml(style)}</strong></section>
        ${templateKey && TEMPLATES[templateKey] ? `<section class="design-summary-item tw:flex tw:min-h-[88px] tw:min-w-0 tw:flex-col tw:justify-center tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-5 tw:py-[18px] tw:shadow-sm"><small class="tw:mb-2 tw:text-[13px] tw:leading-[1.4] tw:text-[var(--text-secondary)]">Template acuan</small><strong class="tw:break-words tw:text-base tw:leading-[1.45] tw:text-[var(--text-primary)]">${escapeHtml(TEMPLATES[templateKey].label)}</strong></section>` : ''}
        <section class="design-summary-item tw:flex tw:min-h-[88px] tw:min-w-0 tw:flex-col tw:justify-center tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-5 tw:py-[18px] tw:shadow-sm"><small class="tw:mb-2 tw:text-[13px] tw:leading-[1.4] tw:text-[var(--text-secondary)]">Struktur situs</small><strong class="tw:break-words tw:text-base tw:leading-[1.45] tw:text-[var(--text-primary)]">${brief.site_structure === 'single_page' ? 'Satu halaman (scroll)' : 'Halaman terpisah'}</strong></section>
        <section class="design-summary-item summary-wide tw:col-span-full tw:min-h-0 tw:flex tw:min-w-0 tw:flex-col tw:justify-center tw:rounded-2xl tw:border tw:border-solid tw:border-[var(--border)] tw:bg-[var(--surface)] tw:px-5 tw:py-[18px] tw:shadow-sm"><small class="tw:mb-2 tw:text-[13px] tw:leading-[1.4] tw:text-[var(--text-secondary)]">Halaman yang dibutuhkan · ${brief.pages.length}</small>${list(brief.pages)}</section>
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
        toast(`${TEMPLATES[templateKey].label} siap. Template tidak memakai generate AI.`);
      } catch (error) {
        toast(error.message || 'Template belum dapat dibuka.', 'error');
      } finally {
        button.disabled = false;
        button.innerHTML = originalMarkup;
      }
      return;
    }
    button.textContent = 'AI sedang membuat halaman dan gambar…';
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
      const response = await fetch(button.dataset.aiEndpoint, {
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
        saveDraft();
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
        saveDraft();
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
      const response = await fetch(endpoint, {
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
      return;
    }
    prepareCanvasEditing(mockEl);
    $('#canvasColorInput').value = state.colors.primary;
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
  function persistCanvasPage(force = false) {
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
  $('#editMockupBtn').addEventListener('click', () => {
    if (isAiGeneratedProject()) return;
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
    const button = e.target.closest('[data-prototype-page]');
    if (!button) return;
    persistCanvasPage();
    state.currentPage = button.dataset.prototypePage;
    saveDraft(); renderMockup(true);
  });
  mockEl.addEventListener('click', e => {
    const prototypeLink = e.target.closest('a[data-prototype-page]');
    if (prototypeLink && state.application?.pages?.includes(prototypeLink.dataset.prototypePage)) {
      e.preventDefault();
      persistCanvasPage();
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
        e.preventDefault(); persistCanvasPage(); state.currentPage = target; saveDraft(); renderMockup(true); return;
      }
    }
    const templateAction = e.target.closest('a.mk-btn,button.mk-btn');
    if (templateAction && state.templateReady && (state.application?.generationMode === 'template' || !state.application) && !templateAction.dataset.protoGoto) {
      const pages = currentPrototypePages();
      const label = templateAction.textContent.trim().toLocaleLowerCase('id');
      const target = pages.find(page => label.includes(page.toLocaleLowerCase('id')))
        || pages.find(page => (page === 'Menu' && /menu|hidangan/.test(label)) || (page === 'Katalog' && /produk|belanja|koleksi|katalog/.test(label)) || (page === 'Reservasi' && /pesan meja|reservasi|booking/.test(label)) || (page === 'Kelas' && /kelas|belajar/.test(label)) || (page === 'Destinasi' && /wisata|destinasi|trip/.test(label)) || (page === 'Harga' && /paket|harga|biaya/.test(label)))
        || (/jelajahi|selengkapnya|mulai|lihat|pelajari/.test(label) ? pages[1] : null);
      if (target) { e.preventDefault(); persistCanvasPage(); state.currentPage = target; saveDraft(); renderMockup(true); return; }
    }
    const link = e.target.closest('[data-proto-goto]');
    if (!link || !currentPrototypePages().includes(link.dataset.protoGoto)) return;
    e.preventDefault();
    persistCanvasPage();
    state.currentPage = link.dataset.protoGoto;
    saveDraft(); renderMockup(true);
  });
  $('#canvasColorInput').addEventListener('input', e => setColor('primary', e.target.value, 'picker'));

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
    $('#typeLabel').textContent = TEMPLATES[validTemplateType(state.type)].label;
    $$('#modeSeg button').forEach(b => b.classList.toggle('active', b.dataset.mode === state.mode));
    $$('#radiusSeg button').forEach(b => b.classList.toggle('active', b.dataset.radius === state.radius));
    $('#harmonySelect').value = state.harmony;
    $('#fontSelect').value = state.font;
    if (document.activeElement !== $('#brandInput')) $('#brandInput').value = state.brand;
  }

  function applyColors() {
    mockEl.setAttribute('style', mockupVars(state));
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
    const changed = COLOR_ROLES.some(role => state.colors?.[role.key] && base[role.key]
      && state.colors[role.key].toLowerCase() !== base[role.key].toLowerCase());
    let style = doc.getElementById('uigenesis-template-palette');
    if (!changed) { style?.remove(); return; }
    if (!style) { style = doc.createElement('style'); style.id = 'uigenesis-template-palette'; doc.head.append(style); }
    const colors = state.colors;
    style.textContent = `
      :root{--primary:${colors.primary};--secondary:${colors.secondary};--accent:${colors.accent};--background:${colors.background};--text:${colors.text}}
      body{background-color:${colors.background}!important;color:${colors.text}!important}
      a:not([class*="button"]):not([class*="btn"]){color:${colors.primary}!important}
      button[class*="button"],button[class*="btn"],a[class*="button"],a[class*="btn"],input[type="submit"]{background-color:${colors.primary}!important;border-color:${colors.primary}!important;color:${Color.on(colors.primary)}!important}
      ::selection{background:${colors.accent};color:${Color.on(colors.accent)}}
    `;
  }

  // Render desktop/tablet at their real width, then zoom down to fit the frame
  const VIRTUAL_WIDTH = { desktop: 1280, tablet: 768 };
  const screenEl = $('.device-screen');
  function fitPreview() {
    const vw = VIRTUAL_WIDTH[device];
    const avail = screenEl.clientWidth;
    if (!vw || !avail || avail >= vw) {
      mockEl.style.width = '';
      mockEl.style.zoom = '';
    } else {
      mockEl.style.width = vw + 'px';
      mockEl.style.zoom = (avail / vw).toFixed(4);
    }
  }
  $('#device').dataset.device = device;
  $$('#deviceSeg button').forEach(button => button.classList.toggle('active', button.dataset.device === device));
  fitPreview();
  if (window.ResizeObserver) new ResizeObserver(fitPreview).observe(screenEl);
  else window.addEventListener('resize', fitPreview);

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
        doc.addEventListener('click', event => {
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
          persistCanvasPage();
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
        if (hasSavedBundledEdit && typeof savedMarkup === 'string') {
          doc.body.innerHTML = savedMarkup.slice(bundledCanvasEditPrefix.length);
        }
        if ($('#generatorFlow').classList.contains('stage-edit')) prepareCanvasEditing(doc.body);
        requestAnimationFrame(() => requestAnimationFrame(() => {
          const height = Math.max(doc.documentElement?.scrollHeight || 0, doc.body?.scrollHeight || 0);
          if (height) bundledFrame.style.height = `${height}px`;
        }));
      }, { once: true });
      if (!$('#generatorFlow').classList.contains('stage-edit')) {
        mockEl.querySelectorAll('[contenteditable="true"]').forEach(el => { el.contentEditable = 'false'; });
      }
      if ($('#generatorFlow').classList.contains('stage-edit')) beginCanvasEdit();
      const slug = state.brand.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'brand';
      $('#deviceUrl').textContent = state.application || state.templateReady ? `${slug}.id/${page.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : `${slug}.id/${TEMPLATES[validTemplateType(state.type)].url}`;
      renderPageSwitcher();
    }
    applyColors();
  }

  function renderContrast() {
    const c = state.colors;
    const checks = [
      ['Teks di background', c.text, c.background],
      ['Teks di tombol primary', Color.on(c.primary), c.primary],
      ['Primary di background', c.primary, c.background],
      ['Teks di secondary', Color.on(c.secondary), c.secondary],
      ['Teks di accent', Color.on(c.accent), c.accent]
    ];
    $('#contrastList').innerHTML = checks.map(([label, fg, bg]) => {
      const r = Color.contrast(fg, bg);
      const [cls, txt] = r >= 7 ? ['pass', 'AAA'] : r >= 4.5 ? ['pass', 'AA'] : r >= 3 ? ['warn', 'AA Besar'] : ['fail', 'Gagal'];
      return `<div class="contrast-row tw:flex tw:items-center tw:gap-2.5 tw:text-[13px]"><span class="demo tw:grid tw:size-[34px] tw:shrink-0 tw:place-items-center tw:rounded-[7px] tw:border tw:border-solid tw:border-black/5 tw:text-xs tw:font-extrabold" style="background:${bg};color:${fg}">Aa</span>
        <span class="lbl tw:flex-1 tw:font-semibold tw:text-[var(--ink-2)]">${label}</span><span class="ratio tw:font-mono tw:text-xs tw:font-semibold">${r.toFixed(2)}:1</span><span class="badge ${cls} tw:rounded-full tw:px-2 tw:py-0.5 tw:text-[11px] tw:font-extrabold">${txt}</span></div>`;
    }).join('');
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
    $('#templateBrandInput').value = '';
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
      generatorMode = appBrief.generationMode || (appBrief.category ? 'ai' : state.templateReady ? 'template' : null);
      $('#appNameInput').value = appBrief.name || '';
      $('#appCategory').value = appBrief.category || '';
      $('#appStyle').value = appBrief.style || '';
      $('#siteStructure').value = appBrief.site_structure || 'multi_page';
      $('#siteStructureHint').textContent = $('#siteStructure').value === 'single_page'
        ? 'Semua bagian tampil memanjang; navigasi menggulir ke bagian yang dipilih.'
        : 'Setiap halaman dibuka terpisah melalui navigasi.';
      customPageChoices = (appBrief.pages || []).filter(page => !CATEGORY_FIELDS[appBrief.category]?.pages.includes(page));
      renderCategoryOptions($('#appCategory').value, appBrief.pages || [], appBrief.features || []);
      restorePaletteUi(payload);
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

  $('#exportFrameworkOptions').addEventListener('click', async event => {
    const button = event.target.closest('[data-framework]');
    const targetProject = projectExportTarget;
    const projectId = targetProject?.id || state.projectId || editingId;
    if (!button || !projectId || !endpoints.exportProject) return;
    const framework = button.dataset.framework;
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
        body: JSON.stringify({ exportHtml: buildMockupHtml(exportState) }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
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
    const plan = u.plan || 'Free';
    $('#setPlanBadge').textContent = String(plan).toLowerCase() === 'free' ? 'Gratis' : plan;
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

  /* ---------- 16. INISIALISASI TAMPILAN ---------- */
  syncControls();
  syncSwatches();
  renderMockup(true);
  updateCount();
  Store.remove('uig_stats');
  route();
  if (location.hash === '#generator' && ['template', 'ai'].includes(pendingGenerationMode)) {
    $('#methodSection [data-generation-mode="' + pendingGenerationMode + '"]')?.click();
  }
})();
