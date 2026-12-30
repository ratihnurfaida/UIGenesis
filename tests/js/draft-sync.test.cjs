// Menguji sinkronisasi dan pemulihan draft.
const test = require('node:test');
const assert = require('node:assert/strict');
const { DraftSync, DraftError, clone, legacyEqual, sameRecovery, copyPayload } = require('../../public/assets/js/draft-sync.js');

class Storage {
  constructor() { this.items = new Map(); this.fail = false; }
  get length() { return this.items.size; }
  key(i) { return [...this.items.keys()][i] ?? null; }
  getItem(k) { return this.items.get(k) ?? null; }
  setItem(k, v) { if (this.fail) throw new Error('quota'); this.items.set(k, v); }
  removeItem(k) { this.items.delete(k); }
}
class Server {
  constructor() { this.rows = new Map(); this.keys = new Map(); this.updates = new Map(); this.calls = []; this.next = 1; }
  async request(method, path, body) {
    this.calls.push({ method, path, body: body && clone(body) });
    if (method === 'POST') {
      if (this.keys.has(body.request_id)) return clone(this.rows.get(this.keys.get(body.request_id)));
      const row = { draft_id: this.next++, project_id: body.project_id, revision: 1, payload: clone(body.payload) };
      this.rows.set(row.draft_id, row); this.keys.set(body.request_id, row.draft_id); return clone(row);
    }
    const row = this.rows.get(Number(path.slice(1)));
    if (!row) throw new DraftError('http', 'missing', { status: 404 });
    if (method === 'GET') return { draft: clone(row) };
    if (body.request_id && this.updates.has(body.request_id)) {
      const receipt = this.updates.get(body.request_id);
      if (JSON.stringify(receipt.body) !== JSON.stringify(body) || receipt.id !== row.draft_id)
        throw new DraftError('conflict', 'request_id reused', { type: 'request' });
      return { ...clone(receipt.result), current_revision: row.revision };
    }
    if (body.revision !== row.revision) throw new DraftError('conflict', 'stale', { type: 'revision', draft_id: row.draft_id });
    row.payload = clone(body.payload); row.revision++;
    const result = clone(row);
    if (body.request_id) this.updates.set(body.request_id, { id: row.draft_id, body: clone(body), result });
    return { ...result, current_revision: row.revision };
  }
}
function setup(options = {}) {
  let n = 0;
  const storage = options.storage || new Storage(), server = options.server || new Server(), statuses = [];
  const sync = new DraftSync({ account: options.account || 'A', storage, locks: options.locks,
    request: options.request || server.request.bind(server), online: options.online || (() => true),
    onStatus: (_, status) => statuses.push(status), delay: 100000, makeId: () => (options.prefix || 'id') + (++n) });
  return { sync, storage, server, statuses };
}
test('independent drafts and ordered changes during a delayed response', async () => {
  const { sync, server } = setup();
  const a = sync.attach(null), b = sync.attach(null);
  sync.change(a, { state: { text: 'A' } }); sync.change(b, { state: { text: 'B' } });
  await Promise.all([sync.flush(a), sync.flush(b)]);
  assert.notEqual(a.draftId, b.draftId);
  let release, started;
  const gate = new Promise(resolve => release = resolve);
  const original = sync.request;
  sync.request = async (...args) => { if (args[0] === 'PUT' && !started) { started = true; await gate; } return original(...args); };
  sync.change(a, { state: { text: 'A2' } });
  const saving = sync.flush(a);
  sync.change(a, { state: { text: 'A3' } }); release(); await saving;
  assert.equal(server.rows.get(a.draftId).payload.state.text, 'A3');
  assert.equal(server.rows.get(b.draftId).payload.state.text, 'B');
  assert.equal(a.revision, 3);
  sync.retire(a); sync.retire(b);
});
test('lost create and update responses reconcile without duplication', async () => {
  const { sync, server } = setup();
  const original = sync.request;
  let fail = 'POST';
  sync.request = async (...args) => {
    const result = await original(...args);
    if (args[0] === fail) { fail = ''; throw new DraftError('network', 'timeout'); }
    return result;
  };
  const a = sync.attach(null); sync.change(a, { state: { x: 1 } });
  await assert.rejects(sync.flush(a)); await sync.flush(a);
  assert.equal(server.rows.size, 1);
  assert.equal(server.calls[0].body.request_id, server.calls[1].body.request_id);
  fail = 'PUT'; sync.change(a, { state: { x: 2 } });
  await assert.rejects(sync.flush(a)); await sync.flush(a);
  assert.equal(a.revision, 2);
  const puts = server.calls.filter(c => c.method === 'PUT');
  assert.equal(puts.length, 2);
  assert.equal(puts[0].body.request_id, puts[1].body.request_id);
  assert.equal(server.rows.get(a.draftId).revision, 2);
  sync.retire(a);
});
test('two tabs preserve conflicting local changes', async () => {
  const storage = new Storage(), server = new Server();
  const a = setup({ storage, server, prefix: 'a' }), b = setup({ storage, server, prefix: 'b' });
  const first = a.sync.attach(null); a.sync.change(first, { x: 1 }); await a.sync.flush(first);
  const second = b.sync.attach({ ...server.rows.get(first.draftId), payload: { x: 1 } });
  a.sync.change(first, { x: 2 }); b.sync.change(second, { x: 3 });
  await a.sync.flush(first);
  await assert.rejects(b.sync.flush(second), e => e.kind === 'conflict');
  assert.equal(server.rows.get(first.draftId).payload.x, 2);
  assert.equal(second.payload.x, 3); assert.equal(second.conflict.type, 'revision');
  assert.ok(storage.getItem(b.sync.prefix + second.localId));
  a.sync.retire(first); b.sync.retire(second);
});
test('offline recovery is account scoped and syncs after reconnect', async () => {
  const storage = new Storage(); let online = false;
  const a = setup({ storage, online: () => online });
  const record = a.sync.attach(null); a.sync.change(record, { state: { html: '<p>uji</p>' } });
  await assert.rejects(a.sync.flush(record), e => e.kind === 'offline');
  assert.equal(a.sync.readRecoveries().length, 1);
  assert.equal(setup({ storage, account: 'B' }).sync.readRecoveries().length, 0);
  online = true; await a.sync.flush(record);
  assert.equal(a.sync.readRecoveries().length, 0);
  a.sync.retire(record);
});
test('storage failure is reported and never claims offline success', async () => {
  const storage = new Storage(); storage.fail = true;
  const { sync, statuses } = setup({ storage, online: () => false });
  const record = sync.attach(null); sync.change(record, { x: 'large' });
  assert.equal(record.storageFailed, true); assert.ok(statuses.includes('storage-error'));
  assert.ok(!statuses.includes('saved')); await assert.rejects(sync.flush(record));
  sync.retire(record);
});
test('manual journal and conflict block automatic writes', async () => {
  const { sync, server } = setup();
  const record = sync.attach(null); sync.change(record, { x: 1 });
  record.manual = { body: { request_id: 'stable' } }; sync.persist(record);
  await assert.rejects(sync.flush(record), e => e.kind === 'manual');
  assert.equal(server.calls.length, 0); sync.retire(record);
});
test('failed retry retains pending changes and rejects a real conflict', async () => {
  const { sync, server, storage } = setup();
  const record = sync.attach(null); sync.change(record, { x: 1 }); await sync.flush(record);
  server.rows.get(record.draftId).payload = { x: 9 }; server.rows.get(record.draftId).revision++;
  const original = sync.request; let fail = true;
  sync.request = async (...args) => {
    if (args[0] === 'PUT' && fail) { fail = false; throw new DraftError('network', 'timeout'); }
    return original(...args);
  };
  sync.change(record, { x: 2 });
  await assert.rejects(sync.flush(record), e => e.kind === 'network');
  assert.ok(record.pending); assert.ok(storage.getItem(sync.prefix + record.localId));
  await assert.rejects(sync.flush(record), e => e.kind === 'conflict');
  assert.equal(record.conflict.type, 'revision');
  assert.equal(server.rows.get(record.draftId).payload.x, 9); sync.retire(record);
});
test('deleted server draft preserves the local recovery for review', async () => {
  const { sync, server, storage } = setup();
  const record = sync.attach(null); sync.change(record, { x: 1 }); await sync.flush(record);
  server.rows.delete(record.draftId); sync.change(record, { x: 2 });
  await assert.rejects(sync.flush(record), e => e.kind === 'conflict');
  assert.equal(record.conflict.type, 'missing'); assert.equal(record.payload.x, 2);
  assert.ok(storage.getItem(sync.prefix + record.localId)); sync.retire(record);
});

test('reopening the same draft waits for its queue and repeated edits use one revision stream', async () => {
  const { sync, server } = setup();
  const record = sync.attach(null); sync.change(record, { text: 'awal' }); await sync.flush(record);
  let release, started;
  const gate = new Promise(resolve => release = resolve);
  const original = sync.request;
  sync.request = async (...args) => {
    if (args[0] === 'PUT' && !started) { started = true; await gate; }
    return original(...args);
  };
  sync.change(record, { text: 'pertama' });
  const saving = sync.flush(record);
  const opening = sync.openDraft({ draft_id: record.draftId }, async () => (await original('GET', '/' + record.draftId)).draft);
  sync.change(record, { text: 'kedua' }); release();
  await saving;
  const reopened = await opening;
  assert.equal(reopened, record); assert.equal(reopened.revision, 3);
  sync.change(reopened, { text: 'ketiga' }); await sync.flush(reopened);
  assert.equal(server.rows.get(record.draftId).payload.text, 'ketiga');
  assert.deepEqual(server.calls.filter(c => c.method === 'PUT').map(c => c.body.revision), [1, 2, 3]);
  sync.retire(record);
});

test('a lost update followed by another tab never adopts the newer revision', async () => {
  const { sync, server } = setup();
  const record = sync.attach(null); sync.change(record, { text: 'awal' }); await sync.flush(record);
  const original = sync.request; let lose = true;
  sync.request = async (...args) => {
    const result = await original(...args);
    if (args[0] === 'PUT' && lose) { lose = false; throw new DraftError('network', 'lost'); }
    return result;
  };
  sync.change(record, { text: 'lokal' }); await assert.rejects(sync.flush(record));
  const row = server.rows.get(record.draftId); row.payload = { text: 'tab lain' }; row.revision++;
  await assert.rejects(sync.flush(record), e => e.kind === 'conflict');
  assert.equal(row.payload.text, 'tab lain'); assert.equal(record.payload.text, 'lokal');
  assert.ok(record.conflict); sync.retire(record);
});

test('legacy comparison and pending journals preserve original text on resync', async () => {
  assert.ok(legacyEqual({ text: '  judul  ', empty: '', locks: {} }, { text: 'judul', empty: null, locks: [] }));
  assert.ok(!legacyEqual({ text: 'judul baru' }, { text: 'judul lain' }));
  const { sync, server } = setup();
  const record = sync.attach(null); sync.change(record, { text: 'awal' }); await sync.flush(record);
  record.revision = 1; record.seq = 1; record.dirty = true;
  record.payload = { text: '  judul  ', empty: '', locks: {} };
  record.pending = { revision: 1, payload: clone(record.payload), project_id: null, seq: 1 };
  const row = server.rows.get(record.draftId);
  row.revision = 2; row.payload = { text: 'judul', empty: null, locks: [] };
  await sync.flush(record);
  assert.equal(row.revision, 3); assert.deepEqual(row.payload, record.payload);
  sync.retire(record);
});

test('restored false conflict is verified without deleting its journal; divergent data stays blocked', async () => {
  const { sync, server, storage } = setup();
  const first = sync.attach(null); sync.change(first, { text: 'tersimpan' }); await sync.flush(first);
  const second = sync.attach(null); sync.change(second, { text: 'server' }); await sync.flush(second);
  const journal = { localId: 'legacy-a', draftId: first.draftId, projectId: null, revision: 1,
    payload: { text: 'tersimpan' }, seq: 1, dirty: true, conflict: { type: 'revision' } };
  const divergent = { ...journal, localId: 'legacy-b', draftId: second.draftId, payload: { text: 'lokal' } };
  storage.setItem(sync.prefix + journal.localId, JSON.stringify(journal));
  storage.setItem(sync.prefix + divergent.localId, JSON.stringify(divergent));
  const restored = setup({ storage, server, prefix: 'restored' }).sync;
  restored.claim = async () => true;
  const values = await restored.restore();
  assert.equal(values.length, 1); assert.equal(values[0].conflict.type, 'revision');
  assert.ok(storage.getItem(sync.prefix + journal.localId));
  assert.ok(storage.getItem(sync.prefix + divergent.localId));
  sync.retire(first); sync.retire(second);
});

test('recovery comparison preserves whitespace, types and ownership', () => {
  const local = { projectId: null, payload: { text: ' judul ', locks: {} } };
  const remote = { project_id: null, revision: 2, payload: clone(local.payload) };
  assert.ok(sameRecovery(local, remote));
  assert.ok(!sameRecovery(local, { ...remote, project_id: 'PRJ-000001' }));
  assert.ok(!sameRecovery(local, { ...remote, payload: { text: 'judul', locks: [] } }));
  assert.ok(!sameRecovery({}, {}));
});

test('copy keeps the original recovery and restores only the verified copy card', async () => {
  const { sync, server, storage } = setup();
  const original = sync.attach(null);
  const payload = { editingId: 'PRJ-000001', state: { projectId: 'PRJ-000001', brand: 'workesd' }, appBrief: { name: 'workesd' } };
  original.payload = clone(payload); original.dirty = true; original.recoveryOnly = true;
  original.conflict = { type: 'recovery' }; sync.persist(original);
  const copy = sync.keepCopy(original); sync.change(copy, copyPayload(payload), null);
  await sync.flush(copy);
  assert.equal(server.rows.get(copy.draftId).payload.appBrief.name, 'workesd (Salinan)');
  assert.equal(server.rows.get(copy.draftId).payload.state.projectId, null);
  assert.ok(storage.getItem(sync.prefix + original.localId));
  assert.deepEqual(original.payload, payload);
  assert.equal(copyPayload(copyPayload(payload)).appBrief.name, 'workesd (Salinan)');
  const restored = setup({ storage, server }).sync;
  restored.claim = async () => true;
  assert.equal((await restored.restore()).length, 0);
  assert.ok(storage.getItem(sync.prefix + original.localId));
  server.rows.get(copy.draftId).payload.appBrief.name = 'berubah';
  const changed = setup({ storage, server }).sync;
  changed.claim = async () => true;
  assert.equal((await changed.restore()).length, 1);
  sync.retire(copy); sync.retire(original);
});
