// Mengatur tampilan dan tindakan pada pembayaran.
(() => {
  const dialog = document.querySelector('.payment-dialog');
  const opener = document.querySelector('[data-cancel-open]');
  if (!dialog || !opener) return;
  opener.addEventListener('click', () => {
    if (!dialog.open) dialog.showModal();
  });
  dialog.querySelector('[data-cancel-dismiss]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => opener.focus({preventScroll: true}));
  dialog.querySelector('form').addEventListener('submit', event => {
    const button = event.currentTarget.querySelector('[type="submit"]');
    if (button.disabled) { event.preventDefault(); return; }
    button.disabled = true;
  });
})();
document.querySelectorAll('[data-copy-va]').forEach(button => {
  button.addEventListener('click', async () => {
    const status = document.querySelector('[data-copy-status]');
    try {
      await navigator.clipboard.writeText(button.dataset.copyVa);
      if (status) status.textContent = 'Nomor Virtual Account disalin.';
    } catch {
      if (status) status.textContent = 'Nomor belum dapat disalin. Silakan salin secara manual.';
    }
  });
});
