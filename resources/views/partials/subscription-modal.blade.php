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
          <p class="subscription-price">Rp{{ number_format(config('plans.pro.price'), 0, ',', '.') }} <span>/ {{ config('plans.pro.duration_days') }} hari</span></p>
          <p class="subscription-description">Untuk mahasiswa, desainer, dan individu yang ingin membuat lebih banyak desain dengan AI.</p>
          <p class="subscription-term">Aktif {{ config('plans.pro.duration_days') }} hari sejak pembayaran berhasil.</p>
          @include('partials.plan-benefits', ['plan' => 'pro'])
          @if($simulatedSubscription)
            <a class="subscription-action" data-subscription-checkout href="{{ app(\App\Support\SimulatedSubscriptions::class)->paymentUrl($simulatedSubscription) }}">Lihat langganan</a>
          @else
            <a class="subscription-action" data-subscription-checkout href="{{ route('subscription.checkout.pro') }}">Pilih Pro</a>
          @endif
        </article>
        <article class="subscription-card subscription-studio">
          <div class="subscription-card-heading">
            <span class="subscription-icon" aria-hidden="true"><i data-icon="user"></i></span>
            <div><h3>Gratis</h3></div>
          </div>
          <p class="subscription-price">Rp{{ number_format(config('plans.free.price'), 0, ',', '.') }}</p>
          @include('partials.plan-benefits', ['plan' => 'free'])
        </article>
      </div>
    </div>
  </section>
</div>
