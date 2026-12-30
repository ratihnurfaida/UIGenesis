// Memvalidasi pilihan pembayaran pada checkout.
(() => {
  const form = document.querySelector('#checkoutForm');
  if (!form) return;
  const name = form.querySelector('#billingName');
  const email = form.querySelector('#billingEmail');
  const methods = [...form.querySelectorAll('[name="payment_method"]')];
  const providers = [...form.querySelectorAll('[data-provider-for]')];
  const submit = form.querySelector('[type="submit"]');
  const labels = { midtrans_qris: 'QRIS', midtrans_bank: 'Transfer Bank / Virtual Account', midtrans_wallet: 'Dompet Digital' };
  const touched = new Set();
  const selected = () => methods.find(input => input.checked && !input.disabled)?.value || '';
  let sent = false;
  let submitted = form.dataset.resume === '1';
  // Memperbarui data setelah pemeriksaan akses.
  function update() {
    const method = selected();
    let providerValid = method === 'midtrans_qris';
    for (const group of providers) {
      const active = group.dataset.providerFor === method;
      const select = group.querySelector('select');
      group.hidden = !active;
      select.disabled = !active;
      select.required = active;
      if (active) providerValid = !!select.value;
    }
    const errors = {
      name: name.value.trim().length < 2 ? 'Masukkan nama lengkap minimal 2 karakter.' : '',
      email: !email.value.trim() ? 'Alamat email wajib diisi.' : email.validity.typeMismatch ? 'Masukkan alamat email yang valid.' : ''
    };
    for (const [key, input] of [['name', name], ['email', email]]) {
      const message = form.querySelector('#' + key + 'Error');
      const show = touched.has(key) && !!errors[key];
      message.textContent = errors[key]; message.hidden = !show;
      input.setAttribute('aria-invalid', String(show));
    }
    form.querySelector('#selectedMethod').textContent = labels[method] || 'Belum dipilih';
    submit.disabled = sent || !!(errors.name || errors.email || !method || !providerValid);
  }
  function onChange() {
    // Returning from an order preserves its request ID until the choices change.
    if (submitted) {
      if (globalThis.crypto?.randomUUID) form.elements.request_id.value = crypto.randomUUID();
      submitted = false;
    }
    update();
  }
  for (const [key, input] of [['name', name], ['email', email]]) {
    input.addEventListener('input', onChange);
    input.addEventListener('blur', () => { touched.add(key); update(); });
  }
  methods.forEach(input => input.addEventListener('change', onChange));
  providers.forEach(group => group.querySelector('select').addEventListener('change', onChange));
  form.addEventListener('submit', event => {
    touched.add('name'); touched.add('email'); update();
    if (submit.disabled || sent) { event.preventDefault(); return; }
    sent = true; submitted = true; submit.disabled = true; submit.textContent = 'Membuka pembayaran…';
  });
  window.addEventListener('pageshow', () => { sent = false; submit.textContent = 'Lanjutkan Pembayaran'; update(); });
  update();
})();
