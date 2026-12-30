{{-- Menampilkan pilihan paket dalam dialog. --}}<div class="modal-backdrop subscription-backdrop" id="upgradeModal" role="dialog" aria-modal="true" aria-labelledby="upgradeTitle">
  <section class="subscription-panel" tabindex="-1">
    <header class="subscription-header">
      <h2 id="upgradeTitle">Paket Langganan</h2>
      <button type="button" class="subscription-close" data-close aria-label="Tutup paket langganan"><i data-icon="x"></i></button>
    </header>
    <div class="subscription-content">
      <div class="subscription-cards">
        <article class="subscription-card subscription-pro">
          <div class="subscription-card-heading">
            <span class="subscription-icon" aria-hidden="true"><i data-icon="sparkles"></i></span>
            <div><h3>Pro</h3><span class="subscription-badge">Paket individu</span></div>
          </div>
          <p class="subscription-price">Rp49.000 <span>/ 30 hari</span></p>
          <p class="subscription-description">Untuk mahasiswa, desainer, dan individu yang membutuhkan lebih banyak kuota AI serta pilihan format ekspor.</p>
          <p class="subscription-term">Aktif 30 hari sejak pembayaran berhasil.</p>
          <h4>Manfaat</h4>
          <ul class="subscription-benefits">
            <li>Seluruh fitur paket Gratis</li>
            <li>15 kredit pembuatan dan regenerasi desain AI per 30 hari</li>
            <li>Hingga 5 halaman dalam satu kali pembuatan desain AI</li>
            <li>30 revisi elemen menggunakan AI per hari</li>
            <li>12 revisi area menggunakan AI per hari</li>
            <li>15 rekomendasi palet warna AI per hari</li>
            <li>Tambahan format ekspor React dan Next.js</li>
          </ul>
          @if($simulatedSubscription)
            <a class="subscription-action" data-subscription-checkout href="{{ app(\App\Support\SimulatedSubscriptions::class)->paymentUrl($simulatedSubscription) }}">Lihat langganan</a>
          @else
            <a class="subscription-action" data-subscription-checkout href="{{ route('subscription.checkout.pro') }}">Pilih Pro</a>
          @endif
        </article>
        <article class="subscription-card subscription-studio">
          <div class="subscription-card-heading">
            <span class="subscription-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M20 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/><circle cx="10" cy="7" r="4"/></svg></span>
            <div><h3>Studio</h3><span class="subscription-badge">Segera hadir</span></div>
          </div>
          <p class="subscription-price">Rp149.000 <span>/ 30 hari (rancangan)</span></p>
          <p class="subscription-description">Untuk tim kreatif, organisasi, dan pengembang yang mengerjakan desain bersama.</p>
          <h4>Fitur Studio</h4>
          <ul class="subscription-benefits">
            <li>Seluruh manfaat paket Pro</li>
            <li>Kuota AI untuk kebutuhan tim</li>
            <li>Ruang kerja bersama</li>
            <li>Berbagi proyek desain</li>
            <li>Kolaborasi tim</li>
            <li>Pengelolaan anggota dan hak akses</li>
          </ul>
          <button type="button" class="subscription-action subscription-unavailable" data-buy-plan="Studio" disabled>Belum tersedia</button>
        </article>
      </div>
    </div>
  </section>
</div>
