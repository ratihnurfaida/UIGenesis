{{-- Menampilkan ringkasan workspace. --}}<div class="workspace-heading">
  <h2 id="welcomeText">Selamat datang, {{ $user['name'] }}.</h2>
  <p>Mulai desain baru atau lanjutkan pekerjaan Anda.</p>
</div>
<div class="workspace-start-grid">
  <article class="workspace-start-card">
    <div class="workspace-wireframe" aria-hidden="true">
      <svg viewBox="0 0 120 64" fill="none"><rect x="8" y="5" width="104" height="54" rx="5"/><path d="M8 17h104M39 17v42M48 26h47M48 33h35"/><rect x="48" y="41" width="24" height="10" rx="3" class="wire-accent"/><path d="M17 26h13M17 33h13M17 40h10"/></svg>
    </div>
    <div class="workspace-start-copy">
      <h3>Pilih Template</h3>
      <p>Mulai dari layout website siap pakai dan sesuaikan dengan kebutuhan Anda.</p>
      <button type="button" class="workspace-text-action" data-workspace-mode="template">Pilih Template <span aria-hidden="true">→</span></button>
    </div>
  </article>
  <article class="workspace-start-card">
    <div class="workspace-wireframe" aria-hidden="true">
      <svg viewBox="0 0 120 64" fill="none"><rect x="8" y="5" width="104" height="54" rx="5"/><path d="M8 17h104M18 27h38M18 34h30M18 41h23"/><rect x="68" y="24" width="32" height="26" rx="3" class="wire-accent"/><path d="m53 43 2 5 5 2-5 2-2 5-2-5-5-2 5-2z" class="wire-accent"/></svg>
    </div>
    <div class="workspace-start-copy">
      <h3>Buat dengan AI</h3>
      <p>Wujudkan ide Anda menjadi desain website dengan bantuan AI.</p>
      <button type="button" class="workspace-text-action" data-workspace-mode="ai">Mulai dengan AI <span aria-hidden="true">→</span></button>
    </div>
  </article>
</div>
<section class="workspace-section">
  <div class="workspace-section-heading"><h3>Lanjutkan Desain</h3><a href="#projects">Lihat semua <span aria-hidden="true">→</span></a></div>
  <div class="workspace-project-grid" id="recentList"></div>
</section>
<section class="workspace-section">
  <div class="workspace-section-heading"><h3>Inspirasi Palet Warna</h3><a href="#generator">Buka generator <span aria-hidden="true">→</span></a></div>
  <div class="workspace-palette-grid" id="quickPresets"></div>
</section>
