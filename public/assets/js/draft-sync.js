// Menyinkronkan draft dan memulihkan perubahan lokal.
/* Account-scoped draft recovery and independent autosave queues. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.UIGDraftSync = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const clone = value => JSON.parse(JSON.stringify(value));
  const canonical = value => JSON.stringify(value, function (key, item) {
    return item && !Array.isArray(item) && typeof item === 'object'
      ? Object.fromEntries(Object.keys(item).sort().map(k => [k, item[k]])) : item;
  });
  // Older Laravel requests trimmed strings, converted empty strings to null and
  // decoded empty JSON objects as PHP arrays. Use only for legacy comparison.
  const legacyStored = value => {
    if (typeof value === 'string') {
      const trimmed = value.replace(/^[ \t\n\r\0\x0B]+|[ \t\n\r\0\x0B]+$/g, '');
      return trimmed === '' ? null : trimmed;
    }
    if (Array.isArray(value)) return value.map(legacyStored);
    if (value && typeof value === 'object') {
      const entries = Object.entries(value);
      return entries.length ? Object.fromEntries(entries.map(([k, v]) => [k, legacyStored(v)])) : [];
    }
    return value;
  };
  const legacyEqual = (local, remote) => canonical(local) === canonical(remote)
    || canonical(legacyStored(local)) === canonical(remote);
  // Recovery must preserve meaningful whitespace, empty values and JSON types.
  const sameRecovery = (local, remote) => Boolean(local?.payload && remote?.payload && Number.isInteger(remote.revision)
    && remote.revision >= 1 && (local.projectId || null) === (remote.project_id || null)
    && canonical(local.payload) === canonical(remote.payload));
  const copyPayload = payload => {
    const copy = clone(payload);
    copy.editingId = null;
    if (copy.state) copy.state.projectId = null;
    const brand = copy.state?.brand?.trim();
    const name = copy.appBrief?.name?.trim() || (brand && brand !== 'Nusantara' ? brand : '') || 'Draft';
    copy.appBrief = { ...(copy.appBrief || {}), name: / \(Salinan\)$/.test(name) ? name : name + ' (Salinan)' };
    return copy;
  };
  const uuid = () => {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64; bytes[8] = (bytes[8] & 63) | 128;
    const hex = [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
    return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-' + hex.slice(12, 16) + '-' + hex.slice(16, 20) + '-' + hex.slice(20);
  };
  class DraftError extends Error {
    constructor(kind, message, data = {}) { super(message); this.kind = kind; this.data = data; }
  }
  class DraftSync {
    constructor({ account, storage, locks, request, online = () => true, onStatus = () => {}, onChange = () => {}, delay = 450, makeId = uuid }) {
      if (!account) throw new Error('Account required');
      this.prefix = 'uig:draft:v2:' + encodeURIComponent(account) + ':';
      this.storage = storage; this.locks = locks; this.request = request; this.online = online;
      this.onStatus = onStatus; this.onChange = onChange; this.delay = delay; this.id = makeId;
      this.records = new Map(); this.owned = new Set(); this.releases = new Map();
    }
    async claim(id) {
      if (this.owned.has(id)) return true;
      if (!this.locks) return false;
      return new Promise(resolve => {
        this.locks.request(this.prefix + id, { ifAvailable: true }, lock => {
          if (!lock) { resolve(false); return; }
          this.owned.add(id); resolve(true);
          return new Promise(release => this.releases.set(id, release));
        }).catch(() => resolve(false));
      });
    }
    readRecoveries() {
      const found = [];
      try {
        for (let i = 0; i < this.storage.length; i++) {
          const key = this.storage.key(i);
          if (!key?.startsWith(this.prefix)) continue;
          const value = JSON.parse(this.storage.getItem(key));
          if (value && typeof value.localId === 'string' && key === this.prefix + value.localId) found.push(value);
        }
      } catch (error) { this.onStatus(null, 'storage-error', error); }
      return found;
    }
    async restore() {
      const values = this.readRecoveries();
      const visible = [];
      for (const value of values) {
        if (await this.claim(value.localId)) {
          if (value.waitingForContent && !value.draftId && !value.create) {
            this.release(value.localId);
            continue;
          }
          // Verify retained recoveries before presenting them. Never remove their
          // stored journal, even when the server already contains the same data.
          if (this.online() && !value.manual && !value.pending && !value.create && value.draftId) {
            try {
              const remote = (await this.send('GET', '/' + value.draftId)).draft;
              if (sameRecovery(value, remote) && (!value.revision || remote.revision >= value.revision)) {
                this.release(value.localId);
                continue;
              }
              if (value.recoveryOnly && remote && ['revision', 'legacy', 'unverified', 'recovery'].includes(value.conflict?.type)) {
                value.conflict = { type: 'recovery', draft_id: value.draftId, revision: remote.revision };
              }
            } catch (_) {
              if (value.recoveryOnly && ['revision', 'legacy', 'unverified', 'recovery'].includes(value.conflict?.type)) {
                value.conflict = { type: 'unverified', draft_id: value.draftId, revision: value.revision };
              }
            }
          }
          if (this.online() && value.copiedToDraftId) {
            try {
              const remote = (await this.send('GET', '/' + value.copiedToDraftId)).draft;
              if (sameRecovery({ projectId: null, payload: copyPayload(value.payload) }, remote)) {
                this.release(value.localId);
                continue;
              }
            } catch (_) { /* Keep the source visible if the copy cannot be verified. */ }
          }
          this.records.set(value.localId, value);
          visible.push(value);
          const other = this.findDraft(value.draftId, value);
          if (other && value.dirty && !value.conflict) {
            value.recoveryOnly = true;
            value.conflict = { type: 'local', draft_id: value.draftId };
            this.persist(value);
          } else {
            // Old clients could persist a false revision conflict. A fresh
            // server read can resolve it only when the complete payload matches.
            if (value.conflict?.type === 'revision' && value.draftId && !value.manual
                && !value.recoveryOnly && this.online()) {
              try {
                const remote = (await this.send('GET', '/' + value.draftId)).draft;
                if (remote.revision >= value.revision && (remote.project_id || null) === (value.projectId || null)
                    && canonical(remote.payload) === canonical(value.payload)) {
                  value.revision = remote.revision; value.dirty = false;
                  value.pending = null; value.conflict = null;
                  // Keep the original journal in storage until a later edit.
                } else if (value.pending && !value.pending.request_id
                    && remote.revision === value.pending.revision + 1
                    && (remote.project_id || null) === (value.pending.project_id || null)
                    && legacyEqual(value.pending.payload, remote.payload)) {
                  value.conflict = null;
                }
              } catch (_) { /* Keep the recovery and its conflict for review. */ }
            }
            if (!value.conflict && !value.manual) this.schedule(value);
          }
        }
      }
      return visible;
    }
    release(id) {
      this.owned.delete(id);
      this.releases.get(id)?.(); this.releases.delete(id);
    }
    keepCopy(source) {
      const copy = this.attach(null);
      copy.sourceRecoveryId = source.localId;
      return copy;
    }
    findDraft(id, except = null) {
      if (!id) return null;
      return [...this.records.values()].find(r => r !== except && !r.closed && !r.recoveryOnly
        && String(r.draftId) === String(id)) || null;
    }
    attach(draft) {
      const existing = this.findDraft(draft?.draft_id);
      if (existing) return existing;
      const record = {
        localId: this.id(), draftId: draft?.draft_id || null, projectId: draft?.project_id || null,
        revision: draft?.revision || null, payload: draft?.payload ? clone(draft.payload) : null,
        seq: 0, dirty: false, create: null, pending: null, manual: null, conflict: null
      };
      this.records.set(record.localId, record);
      // Newly generated IDs cannot collide with another tab.
      void this.claim(record.localId);
      return record;
    }
    async openDraft(draft, load) {
      let record = this.findDraft(draft.draft_id);
      if (!record) {
        const latest = load && this.online() ? await load() : draft;
        return this.attach(latest);
      }
      // The canvas may have produced a final change just before reopening.
      if (record.running || record.dirty) {
        if (!record.conflict && !record.manual && this.online()) {
          try { await this.flush(record); }
          catch (error) { if (!['network', 'offline', 'conflict', 'manual'].includes(error.kind)) throw error; }
        }
        if (record.dirty || record.conflict || record.manual || record.running) return record;
      }
      if (record.conflict || record.manual || !load || !this.online()) return record;
      const seq = record.seq;
      const latest = await load();
      // Never replace edits made while the GET was in flight.
      if (record.seq === seq && !record.dirty && !record.running && !record.closed) {
        record.payload = clone(latest.payload); record.revision = latest.revision;
        record.projectId = latest.project_id || null;
      }
      return record;
    }
    async openRecovery(value) {
      if (this.records.has(value.localId)) return this.records.get(value.localId);
      if (await this.claim(value.localId)) {
        if (this.findDraft(value.draftId)) {
          value.recoveryOnly = true;
          value.conflict = { type: 'local', draft_id: value.draftId };
          this.persist(value);
        }
        this.records.set(value.localId, value); return value;
      }
      // Another tab owns the recovery. Keep its copy untouched.
      const copy = clone(value); copy.localId = this.id();
      if (this.findDraft(copy.draftId)) {
        copy.recoveryOnly = true;
        copy.conflict = { type: 'local', draft_id: copy.draftId };
      }
      this.records.set(copy.localId, copy); void this.claim(copy.localId);
      this.persist(copy); return copy;
    }
    persist(record) {
      try {
        if (record.dirty || record.manual || record.conflict) {
          const { running, timer, retryTimer, paused, copyVerified, ...data } = record;
          this.storage.setItem(this.prefix + record.localId, JSON.stringify(data));
        } else this.storage.removeItem(this.prefix + record.localId);
        record.storageFailed = false;
        return true;
      } catch (error) {
        record.storageFailed = true; this.onStatus(record, 'storage-error', error); return false;
      }
    }
    change(record, payload, projectId = record.projectId) {
      if (record.closed) return;
      if (record.payload && canonical(record.payload) === canonical(payload) && record.projectId === projectId) return;
      record.payload = clone(payload); record.projectId = projectId || null;
      record.seq++; record.dirty = true;
      const saved = this.persist(record);
      if (saved) this.onStatus(record, record.conflict ? 'conflict' : record.manual ? 'error' : this.online() ? 'saving' : 'offline');
      this.onChange(record);
      if (!record.manual && !record.conflict) this.schedule(record);
    }
    schedule(record) {
      clearTimeout(record.timer);
      if (record.closed || record.paused || record.waitingForContent || record.conflict || record.manual || !record.dirty || !this.online()) return;
      record.timer = setTimeout(() => { this.flush(record).catch(() => {}); }, this.delay);
    }
    async send(method, path, body) { return this.request(method, path, body); }
    async flush(record) {
      if (!record || record.closed || record.paused || record.waitingForContent) return;
      clearTimeout(record.timer); clearTimeout(record.retryTimer);
      if (record.running) return record.running;
      const run = async () => {
        while (record.dirty && !record.closed && !record.paused) {
          if (record.conflict) throw new DraftError('conflict', 'Konflik penyimpanan — perlu ditinjau', record.conflict);
          if (record.manual) throw new DraftError('manual', 'Penyimpanan proyek perlu dikonfirmasi.');
          if (!this.online()) {
            this.onStatus(record, record.storageFailed ? 'storage-error' : 'offline');
            throw new DraftError('offline', 'Koneksi terputus.');
          }
          this.onStatus(record, 'saving');
          try {
            if (!record.draftId) {
              if (!record.create) {
                record.create = { request_id: this.id(), project_id: record.projectId, payload: clone(record.payload), seq: record.seq };
                this.persist(record);
              }
              const { seq, ...body } = record.create;
              const result = await this.send('POST', '', body);
              record.draftId = result.draft_id; record.revision = result.revision;
              record.projectId = result.project_id || record.projectId;
              record.dirty = record.seq !== seq; record.create = null;
              const source = this.records.get(record.sourceRecoveryId);
              if (source && canonical(body.payload) === canonical(copyPayload(source.payload))) {
                source.copiedToDraftId = record.draftId;
                source.copyVerified = this.persist(source);
                if (source.copyVerified) this.onChange(source);
              }
            } else {
              if (record.pending && !record.pending.request_id) {
                // A journal from an older client has no server receipt. Only
                // acknowledge the immediately following, equivalent revision.
                const remote = (await this.send('GET', '/' + record.draftId)).draft;
                if (remote.revision === record.pending.revision + 1
                    && (remote.project_id || null) === (record.pending.project_id || null)
                    && legacyEqual(record.pending.payload, remote.payload)) {
                  record.revision = remote.revision;
                  // Preserve any original whitespace or types changed by the old server.
                  record.dirty = record.seq !== record.pending.seq || canonical(record.payload) !== canonical(remote.payload);
                  record.pending = null;
                  this.persist(record); this.onChange(record); continue;
                }
                if (remote.revision !== record.pending.revision) {
                  throw new DraftError('conflict', 'Konflik revision.', { type: 'revision', draft_id: record.draftId, revision: remote.revision });
                }
              }
              if (!record.pending) {
                record.pending = { request_id: this.id(), revision: record.revision, payload: clone(record.payload), seq: record.seq, project_id: record.projectId };
                this.persist(record);
              } else if (!record.pending.request_id) {
                record.pending.request_id = this.id(); this.persist(record);
              }
              const { request_id, revision, payload, project_id, seq } = record.pending;
              const result = await this.send('PUT', '/' + record.draftId, { request_id, revision, payload, project_id });
              if (result.current_revision && result.current_revision > result.revision) {
                throw new DraftError('conflict', 'Draft telah berubah.', { type: 'revision', draft_id: record.draftId, revision: result.current_revision });
              }
              record.revision = result.revision; record.dirty = record.seq !== seq; record.pending = null;
            }
            record.retryCount = 0; this.persist(record); this.onChange(record);
          } catch (error) {
            if (error.kind === 'http' && error.data?.status === 404 && record.draftId) {
              error = new DraftError('conflict', 'Draft server tidak ditemukan.', { type: 'missing', draft_id: record.draftId });
            }
            if (error.kind === 'conflict') {
              record.conflict = { ...error.data, type: error.data.type || (error.data.draft_id ? 'linked' : 'request') };
              this.persist(record); this.onStatus(record, 'conflict', error); this.onChange(record);
            } else {
              this.persist(record);
              this.onStatus(record, !this.online() ? (record.storageFailed ? 'storage-error' : 'offline') : 'error', error);
              if (error.kind === 'network' && this.online() && !record.closed) {
                const wait = Math.min(30000, 2000 * 2 ** Math.min(record.retryCount || 0, 4));
                record.retryCount = (record.retryCount || 0) + 1;
                record.retryTimer = setTimeout(() => this.flush(record).catch(() => {}), wait);
              }
            }
            throw error;
          }
        }
        if (!record.closed && !record.paused) this.onStatus(record, 'saved');
      };
      record.running = run();
      try { return await record.running; } finally { record.running = null; }
    }
    reconnect() {
      for (const record of this.records.values()) if (record.dirty && !record.conflict && !record.manual) this.schedule(record);
    }
    retire(record) {
      if (!record) return;
      record.closed = true; clearTimeout(record.timer); clearTimeout(record.retryTimer);
      try { this.storage.removeItem(this.prefix + record.localId); } catch (error) { this.onStatus(record, 'storage-error', error); }
      this.records.delete(record.localId); this.owned.delete(record.localId);
      this.releases.get(record.localId)?.(); this.releases.delete(record.localId);
      this.onChange(record);
    }
  }
  return { DraftSync, DraftError, canonical, clone, uuid, legacyEqual, sameRecovery, copyPayload };
});
