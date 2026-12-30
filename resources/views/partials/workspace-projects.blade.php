{{-- Menampilkan daftar proyek dan draft. --}}<div class="workspace-heading workspace-project-heading">
  <div>
    <h2>Proyek Saya</h2>
    <p>Kelola seluruh proyek dan draft desain Anda.</p>
    <span class="workspace-count" id="workspaceProjectCount" aria-live="polite"></span>
  </div>
  <button type="button" class="workspace-primary" data-workspace-new><i data-icon="plus"></i> Buat Desain</button>
</div>
<div class="workspace-filters">
  <div class="workspace-tabs" role="group" aria-label="Status proyek">
    <button type="button" data-workspace-status="all" aria-pressed="true">Semua <span></span></button>
    <button type="button" data-workspace-status="draft" aria-pressed="false">Draft <span></span></button>
    <button type="button" data-workspace-status="saved" aria-pressed="false">Tersimpan <span></span></button>
  </div>
  <div class="workspace-filter-controls">
    <label class="workspace-search"><i data-icon="search"></i><span class="sr-only">Cari nama proyek</span><input id="projSearch" type="search" placeholder="Cari proyek…"></label>
    <label><span class="sr-only">Metode pembuatan</span><select id="projFilter"><option value="">Semua Metode</option><option value="template">Template</option><option value="ai">AI</option></select></label>
    <label><span class="sr-only">Urutkan proyek</span><select id="workspaceSort"><option value="updated">Terakhir diperbarui</option><option value="newest">Terbaru dibuat</option><option value="oldest">Terlama dibuat</option><option value="name">Nama proyek A–Z</option></select></label>
  </div>
</div>
<div class="workspace-project-grid" id="projGrid" aria-live="polite"></div>
