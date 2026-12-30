// Menguji penyalinan informasi pembayaran.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('public/assets/js/payment-ui.js', 'utf8');

function setup(writeText) {
  let click;
  const status = { textContent: '' };
  const button = { dataset: { copyVa: '1234567890123456' }, addEventListener: (_, fn) => { click = fn; } };
  const document = {
    querySelector: selector => selector === '[data-copy-status]' ? status : null,
    querySelectorAll: () => [button]
  };
  vm.runInNewContext(source, { document, navigator: { clipboard: { writeText } } });
  return { click, status };
}

test('copies the displayed virtual account number', async () => {
  let copied;
  const { click, status } = setup(async value => { copied = value; });
  await click();
  assert.equal(copied, '1234567890123456');
  assert.equal(status.textContent, 'Nomor Virtual Account disalin.');
});

test('reports clipboard failure without changing the order', async () => {
  const { click, status } = setup(async () => { throw new Error('Unavailable'); });
  await click();
  assert.match(status.textContent, /secara manual/);
});
