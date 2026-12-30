// Menguji validasi checkout langganan.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('public/assets/js/subscription-checkout.js', 'utf8');

function element(properties = {}) {
  const events = {};
  return Object.assign({
    addEventListener: (name, fn) => { events[name] = fn; },
    setAttribute: () => {},
    fire: (name, event = {}) => events[name]?.(event)
  }, properties);
}

function setup() {
  const name = element({ value: 'Pengguna Uji' });
  const email = element({ value: 'uji@example.invalid', validity: { typeMismatch: false } });
  const qris = element({ value: 'midtrans_qris', checked: true, disabled: false });
  const bank = element({ value: 'midtrans_bank', checked: false, disabled: false });
  const wallet = element({ value: 'wallet', checked: false, disabled: true });
  const select = element({ value: '' });
  const group = { dataset: { providerFor: 'midtrans_bank' }, querySelector: () => select };
  const submit = element({});
  const summary = {};
  const errors = { '#nameError': {}, '#emailError': {} };
  const nodes = { '#billingName': name, '#billingEmail': email, '[type="submit"]': submit, '#selectedMethod': summary, ...errors };
  const form = element({
    dataset: {}, elements: { request_id: { value: 'original' } },
    querySelector: selector => nodes[selector],
    querySelectorAll: selector => selector === '[name="payment_method"]' ? [qris, bank, wallet] : [group]
  });
  const window = element();
  vm.runInNewContext(source, { document: { querySelector: () => form }, window, crypto: { randomUUID: () => 'new' } });
  return { name, email, qris, bank, wallet, select, group, submit, summary, form, window };
}

test('bank selection requires a bank and updates the summary', () => {
  const ui = setup();
  assert.equal(ui.submit.disabled, false);
  assert.equal(ui.group.hidden, true);
  ui.qris.checked = false; ui.bank.checked = true; ui.bank.fire('change');
  assert.equal(ui.group.hidden, false);
  assert.equal(ui.select.required, true);
  assert.equal(ui.submit.disabled, true);
  ui.select.value = 'bni'; ui.select.fire('change');
  assert.equal(ui.submit.disabled, false);
  assert.equal(ui.summary.textContent, 'Transfer Bank / Virtual Account');
  ui.bank.checked = false; ui.qris.checked = true; ui.qris.fire('change');
  assert.equal(ui.group.hidden, true);
  assert.equal(ui.select.disabled, true);
  assert.equal(ui.summary.textContent, 'QRIS');
  assert.equal(ui.wallet.disabled, true);
});

test('invalid billing and repeated submission are prevented', () => {
  const ui = setup();
  ui.name.value = ''; ui.name.fire('input');
  assert.equal(ui.submit.disabled, true);
  let prevented = false;
  ui.form.fire('submit', { preventDefault: () => { prevented = true; } });
  assert.equal(prevented, true);
  ui.name.value = 'Pengguna Uji'; ui.name.fire('input');
  ui.form.fire('submit', { preventDefault: () => {} });
  assert.equal(ui.submit.disabled, true);
  prevented = false;
  ui.form.fire('submit', { preventDefault: () => { prevented = true; } });
  assert.equal(prevented, true);
  ui.window.fire('pageshow');
  assert.equal(ui.submit.disabled, false);
});
