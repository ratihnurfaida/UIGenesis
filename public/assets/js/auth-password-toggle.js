// Setiap tombol hanya mengubah input kata sandi yang ditunjuknya.
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-password-toggle]').forEach(button => {
    const input = document.getElementById(button.dataset.passwordToggle);
    if (!input) return;
    const label = button.dataset.passwordLabel || 'kata sandi';

    // Pertahankan posisi kursor saat tombol diklik dengan pointer.
    button.addEventListener('pointerdown', event => {
      if (event.pointerType === 'mouse' && document.activeElement === input) event.preventDefault();
    });
    button.addEventListener('click', () => {
      const start = input.selectionStart;
      const end = input.selectionEnd;
      const direction = input.selectionDirection;
      const visible = input.type === 'password';
      input.type = visible ? 'text' : 'password';
      if (start !== null && end !== null) input.setSelectionRange(start, end, direction || 'none');
      button.setAttribute('aria-pressed', String(visible));
      button.setAttribute('aria-label', (visible ? 'Sembunyikan ' : 'Tampilkan ') + label);
      // Ikon mata aplikasi diberi garis saat kata sandi terlihat.
      button.innerHTML = visible
        ? icon('eye').replace('</svg>', '<path d="m3 3 18 18"/></svg>')
        : icon('eye');
    });
  });
});
