// Memantau perubahan status pembayaran.
(() => {
  const form = document.querySelector('.payment-check-status');
  const statusUrl = document.querySelector('[data-payment-status-url]')?.dataset.paymentStatusUrl;
  const dialog = document.querySelector('.payment-dialog');
  let timer;
  let polling = false;
  let activeRequest;
  let stopped = false;
  let delay = 15000;

  const stop = () => {
    stopped = true;
    clearTimeout(timer);
    activeRequest?.abort();
  };
  const schedule = () => {
    clearTimeout(timer);
    if (statusUrl && !stopped && !document.hidden) timer = setTimeout(checkLocal, delay);
  };
  async function checkLocal() {
    if (stopped || document.hidden || polling) return;
    if (dialog?.open || form?.querySelector('button')?.disabled) { schedule(); return; }
    polling = true;
    activeRequest = new AbortController();
    const timeout = setTimeout(() => activeRequest?.abort(), 10000);
    try {
      const response = await fetch(statusUrl, {
        headers: { Accept: 'application/json' }, cache: 'no-store', credentials: 'same-origin',
        signal: activeRequest.signal
      });
      if (response.redirected || [401, 403, 404].includes(response.status)) { stop(); return; }
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (['success', 'failed', 'cancelled', 'expired'].includes(result.status)) {
        stop();
        if (!dialog?.open) window.location.replace(window.location.href);
        else dialog.addEventListener('close', () => window.location.replace(window.location.href), { once: true });
        return;
      }
      delay = 15000;
    } catch {
      delay = Math.min(delay * 2, 60000);
    } finally {
      clearTimeout(timeout);
      activeRequest = null;
      polling = false;
      schedule();
    }
  }

  if (form) form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button');
    const message = form.querySelector('[role="status"]');
    if (button.disabled) return;
    button.disabled = true;
    clearTimeout(timer);
    activeRequest?.abort();
    message.textContent = 'Memeriksa status…';
    try {
      const response = await fetch(form.action, { headers: { Accept: 'application/json' }, cache: 'no-store' });
      if (!response.ok || response.redirected) throw new Error();
      const result = await response.json();
      stop();
      window.location.replace(result.url);
    } catch {
      message.textContent = 'Status belum dapat diperiksa. Silakan coba lagi.';
      button.disabled = false;
      schedule();
    }
  });
  document.addEventListener('visibilitychange', schedule);
  window.addEventListener('pagehide', stop, { once: true });
  schedule();
})();
