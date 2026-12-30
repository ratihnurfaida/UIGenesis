// Menguji pemantauan status pembayaran.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const script = fs.readFileSync('public/assets/js/payment-status.js', 'utf8');

function setup(responses) {
  let next = 0;
  const timers = new Map(), events = {}, formEvents = {}, calls = [], redirects = [];
  const button = { disabled: false }, message = { textContent: '' };
  const form = { action: '/manual', querySelector: s => s === 'button' ? button : message,
    addEventListener: (name, fn) => { formEvents[name] = fn; } };
  const dialog = { open: false, addEventListener: (name, fn) => { events['dialog:' + name] = fn; } };
  const document = { hidden: false, querySelector: s => ({
    '.payment-check-status': form, '.payment-dialog': dialog,
    '[data-payment-status-url]': { dataset: { paymentStatusUrl: '/local' } }
  })[s], addEventListener: (name, fn) => { events[name] = fn; } };
  const window = { location: { href: '/payment', replace: url => redirects.push(url) },
    addEventListener: (name, fn) => { events[name] = fn; } };
  const context = { document, window, AbortController,
    setTimeout: (fn, delay) => { const id = ++next; timers.set(id, { fn, delay }); return id; },
    clearTimeout: id => timers.delete(id),
    fetch: async (url, options) => {
      calls.push({ url, options });
      const value = responses.shift();
      if (value instanceof Error) throw value;
      return { ok: true, status: 200, redirected: false, json: async () => value };
    } };
  vm.runInNewContext(script, context);
  async function tick() {
    const timer = [...timers].find(([, value]) => value.delay >= 15000);
    assert.ok(timer, 'scheduled polling'); timers.delete(timer[0]); await timer[1].fn();
  }
  return { tick, timers, events, formEvents, calls, redirects, document, dialog, button };
}

test('polls local status and stops on success', async () => {
  const state = setup([{ status: 'pending' }, { status: 'success' }]);
  await state.tick(); await state.tick();
  assert.deepEqual(state.calls.map(c => c.url), ['/local', '/local']);
  assert.deepEqual(state.redirects, ['/payment']);
  assert.equal(state.timers.size, 0);
});
test('retries connection failures without changing payment state', async () => {
  const state = setup([new Error('offline'), { status: 'expired' }]);
  await state.tick();
  assert.ok([...state.timers.values()].some(t => t.delay === 30000));
  await state.tick(); assert.deepEqual(state.redirects, ['/payment']);
});
test('pauses during dialog and resumes on close of dialog', async () => {
  const state = setup([{ status: 'pending' }]);
  state.dialog.open = true; await state.tick(); assert.equal(state.calls.length, 0);
  state.dialog.open = false; await state.tick(); assert.equal(state.calls[0].url, '/local');
});
test('manual check uses provider route only on user action', async () => {
  const state = setup([{ status: 'success', url: '/payment' }]);
  await state.formEvents.submit({ preventDefault() {} });
  assert.equal(state.calls[0].url, '/manual');
  assert.deepEqual(state.redirects, ['/payment']);
  assert.equal(state.timers.size, 0);
});
