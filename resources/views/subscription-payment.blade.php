{{-- Menampilkan status pembayaran langganan. --}}<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{{ !empty($isMidtransWallet) ? 'Pembayaran Dompet Digital Sandbox' : (!empty($isMidtransBank) ? 'Pembayaran Virtual Account Sandbox' : (!empty($isMidtrans) ? 'Pembayaran QRIS Sandbox' : 'Pembayaran Simulasi')) }} — UIGenesis</title>
  <link rel="icon" href="{{ asset('assets/images/logo-uigenesis.svg') }}">
  <link rel="stylesheet" href="{{ asset('assets/css/tailwind.css') }}?v={{ filemtime(public_path('assets/css/tailwind.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/checkout-ui.css') }}?v={{ filemtime(public_path('assets/css/checkout-ui.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/payment-simulation.css') }}?v={{ filemtime(public_path('assets/css/payment-simulation.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/mobile-ux.css') }}?v={{ filemtime(public_path('assets/css/mobile-ux.css')) }}">
</head>
<body class="app-theme checkout-page payment-page">
  @php
    $isMidtrans = $isMidtrans ?? false;
    $isMidtransBank = $isMidtransBank ?? false;
    $isMidtransWallet = $isMidtransWallet ?? false;
    $routePrefix = $isMidtransWallet ? 'subscription.midtrans-wallet.' : ($isMidtransBank ? 'subscription.midtrans-bank.' : ($isMidtrans ? 'subscription.midtrans.' : 'subscription.payment.'));
    $showRoute = $routePrefix.'show';
    $statusRoute = $routePrefix.'status';
    $cancelRoute = $routePrefix.'cancel';
    $statusSource = $isMidtransWallet ? 'wallet' : ($isMidtransBank ? 'bank' : ($isMidtrans ? 'qris' : 'local'));
  @endphp
  @include('partials.uigenesis-mark')
  <header class="checkout-site-header">
    <div class="checkout-header-inner">
      <a class="checkout-brand" href="{{ route('dashboard') }}"><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#ug-mark"/></svg>UIGenesis</a>
      @if ($order->status !== 'success')
        <a class="checkout-back" href="{{ $hasActiveSubscription ? route('dashboard') : route('subscription.checkout.pro', ['order' => $order->reference]) }}">← {{ $hasActiveSubscription ? 'Dashboard' : 'Kembali ke checkout' }}</a>
      @endif
    </div>
  </header>
  <main class="checkout-main payment-main"
    @if ($order->status === 'pending')
      data-payment-status-url="{{ route('subscription.local-status', ['source' => $statusSource, 'reference' => $order->reference]) }}"
    @endif>
    @if (session('paymentError'))
      <p class="checkout-alert" role="alert">{{ session('paymentError') }}</p>
    @endif
    @if ($order->status === 'success')
      <section class="checkout-card payment-success" aria-labelledby="successTitle">
        <span class="payment-success-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>
        </span>
        <h1 id="successTitle">Pembayaran Berhasil</h1>
        <p class="payment-success-intro">
          @if ($subscription && $subscription['status'] === 'active')
            Paket Pro {{ $isMidtrans ? 'Sandbox' : 'simulasi' }} telah aktif.
          @elseif ($subscription)
            Masa aktif Pro {{ $isMidtrans ? 'Sandbox' : 'simulasi lokal' }} telah berakhir.
          @else
            Pembayaran simulasi tercatat tanpa aktivasi langganan baru.
          @endif
        </p>
        <dl class="payment-facts">
          <div><dt>Paket</dt><dd>UIGenesis Pro</dd></div>
          <div><dt>Metode</dt><dd>{{ $methods[$order->method] }}{{ $order->provider ? ' · '.$providers[$order->method][$order->provider] : '' }}</dd></div>
          @if ($subscription)
            <div><dt>Tanggal aktivasi</dt><dd>{{ \Illuminate\Support\Carbon::parse($subscription['starts_at'])->locale('id')->translatedFormat('j F Y') }}</dd></div>
            <div><dt>Tanggal berakhir</dt><dd>{{ \Illuminate\Support\Carbon::parse($subscription['ends_at'])->locale('id')->translatedFormat('j F Y') }}</dd></div>
            <div><dt>Sisa masa aktif</dt><dd>{{ $subscription['remaining_days'] }} hari</dd></div>
          @endif
          <div><dt>Masa aktif</dt><dd>{{ $order->duration_days }} hari</dd></div>
          <div class="payment-facts-total"><dt>{{ $isMidtrans ? 'Total Sandbox' : 'Total simulasi' }}</dt><dd>Rp{{ number_format($order->amount, 0, ',', '.') }}</dd></div>
        </dl>
        <p class="payment-disclaimer">{{ $isMidtrans ? 'Pembayaran Sandbox' : 'Simulasi tanpa transfer uang' }}. Kuota AI tetap mengikuti ketentuan akun.</p>
        <details class="payment-details">
          <summary>Rincian transaksi lengkap</summary>
          <dl class="payment-facts">
            <div><dt>ID Pesanan</dt><dd>{{ $order->reference }}</dd></div>
            <div><dt>Nama penagihan</dt><dd>{{ $order->billing_name }}</dd></div>
            <div><dt>Email</dt><dd>{{ $order->billing_email }}</dd></div>
            <div><dt>Status</dt><dd>{{ $statuses[$order->status] }}</dd></div>
          </dl>
        </details>
        <a class="payment-primary" href="{{ route('dashboard') }}">Kembali ke Dashboard</a>
      </section>
    @else
      <div class="checkout-title">
        <p class="checkout-eyebrow">{{ $isMidtrans ? 'Midtrans Sandbox' : 'Pembayaran simulasi' }}</p>
        <h1>{{ $order->status === 'pending' ? 'Pembayaran Pro' : $statuses[$order->status] }}</h1>
        <p>{{ $isMidtransWallet ? 'Dompet digital ini menggunakan lingkungan pengujian Midtrans Sandbox.' : ($isMidtransBank ? 'Virtual Account ini menggunakan lingkungan pengujian Midtrans Sandbox.' : ($isMidtrans ? 'QRIS ini menggunakan lingkungan pengujian Sandbox.' : 'Tidak ada uang yang ditransfer melalui simulasi ini.')) }}</p>
      </div>
      <div class="checkout-layout payment-layout">
        <section class="checkout-card payment-instructions" @if ($order->status === 'pending') aria-labelledby="paymentTitle" @else aria-label="Status pembayaran" @endif>
          <span class="payment-status status-{{ $order->status }}" role="status">{{ $statuses[$order->status] }}</span>
          <div class="payment-amount"><span>Total pembayaran {{ $isMidtrans ? 'Sandbox' : 'simulasi' }}</span><strong>Rp{{ number_format($order->amount, 0, ',', '.') }}</strong></div>
          @if ($order->status === 'pending')
            <h2 id="paymentTitle">{{ $methods[$order->method] }}</h2>
            @if ($isMidtransWallet)
              <p>Dompet digital <strong>{{ $providers['wallet'][$order->provider] }}</strong></p>
              @if ($order->qr_url)
                <div class="{{ $order->redirect_url ? 'wallet-qr-with-link' : '' }}">
                  <img class="midtrans-qr" src="{{ $order->qr_url }}" alt="Kode QR {{ $providers['wallet'][$order->provider] }} Midtrans Sandbox" referrerpolicy="no-referrer">
                  <p>Uji kode melalui <a href="https://simulator.sandbox.midtrans.com/v2/qris/index" target="_blank" rel="noopener noreferrer">simulator QRIS Midtrans</a> menggunakan alamat gambar QR.</p>
                </div>
              @endif
              @if ($order->redirect_url)
                <a class="payment-secondary wallet-payment-link {{ $order->qr_url ? 'wallet-link-with-qr' : '' }}" href="{{ $order->redirect_url }}" target="_blank" rel="noopener noreferrer">Buka pembayaran {{ $providers['wallet'][$order->provider] }}</a>
              @elseif (!$order->qr_url)
                <p>Petunjuk pembayaran belum tersedia. Periksa status sebelum membuat pesanan baru.</p>
              @endif
              <p>Gunakan simulator Midtrans Sandbox. Jangan melakukan pembayaran melalui aplikasi dompet digital sungguhan.</p>
            @elseif ($order->method === 'qris')
              @if ($isMidtrans)
                @if ($order->qr_url)
                  <img class="midtrans-qr" src="{{ $order->qr_url }}" alt="Kode QRIS Midtrans Sandbox" referrerpolicy="no-referrer">
                @else
                  <p>QRIS belum tersedia. Periksa status pembayaran sebelum memulai pesanan lain.</p>
                @endif
              @else
              <div class="simulation-qr" aria-label="Ilustrasi QR simulasi, tidak dapat digunakan untuk pembayaran">
                <svg viewBox="0 0 120 120" aria-hidden="true">
                  @for ($y = 0; $y < 12; $y++)
                    @for ($x = 0; $x < 12; $x++)
                      @if ((($x * 7 + $y * 11 + $x * $y * 3) % 7) < 3)
                        <rect x="{{ $x * 10 }}" y="{{ $y * 10 }}" width="9" height="9" fill="currentColor"/>
                      @endif
                    @endfor
                  @endfor
                </svg>
                <strong>SIMULASI</strong>
              </div>
              <p>Ilustrasi QR ini tidak dapat digunakan untuk transaksi nyata.</p>
              @endif
            @elseif ($isMidtransBank)
              <p>Bank <strong>{{ $providers['bank'][$order->provider] }}</strong></p>
              @if ($order->va_number)
                <div class="simulation-code"><span>Nomor Virtual Account</span><strong>{{ $order->va_number }}</strong></div>
                <button class="payment-secondary" type="button" data-copy-va="{{ $order->va_number }}">Salin nomor Virtual Account</button>
                <span data-copy-status role="status" aria-live="polite"></span>
                @php
                  $bankSimulators = [
                    'bca' => 'https://simulator.sandbox.midtrans.com/bca/va/index',
                    'bni' => 'https://simulator.sandbox.midtrans.com/bni/va/index',
                    'bri' => 'https://simulator.sandbox.midtrans.com/openapi/va/index?bank=bri',
                  ];
                @endphp
                <p>Gunakan <a class="checkout-back" href="{{ $bankSimulators[$order->provider] }}" target="_blank" rel="noopener noreferrer">simulator resmi {{ $providers['bank'][$order->provider] }}</a> untuk menguji pembayaran. Jangan transfer melalui bank sungguhan.</p>
              @else
                <p>Nomor Virtual Account belum tersedia. Periksa status pembayaran sebelum memulai pesanan lain.</p>
              @endif
            @elseif ($order->method === 'bank')
              <p>Bank simulasi · <strong>{{ $providers['bank'][$order->provider] }}</strong></p>
              <div class="simulation-code"><span>Nomor virtual account simulasi</span><strong>SIM-{{ strtoupper($order->provider) }}-{{ substr($order->reference, -8) }}</strong></div>
              <p>Nomor ini hanya contoh. Jangan melakukan transfer ke rekening mana pun.</p>
            @else
              <p>Penyedia simulasi · <strong>{{ $providers['wallet'][$order->provider] }}</strong></p>
              <p>Sistem pengujian memproses simulasi. Tidak perlu membuka dompet digital atau memasukkan data pribadi.</p>
            @endif
            <div class="payment-actions">
              <form class="payment-check-status" method="get" action="{{ route($statusRoute, ['reference' => $order->reference]) }}">
                <button class="payment-primary" type="submit">Periksa Status Pembayaran</button>
                <span role="status" aria-live="polite"></span>
              </form>
              <button class="payment-cancel" type="button" data-cancel-open>Batalkan pembayaran</button>
            </div>
            <dialog class="payment-dialog" aria-labelledby="cancelTitle" aria-describedby="cancelDescription">
              <h2 id="cancelTitle">Batalkan pembayaran?</h2>
              <p id="cancelDescription">Pesanan {{ $isMidtrans ? 'Sandbox' : 'simulasi' }} ini akan dibatalkan.</p>
              <div class="payment-dialog-actions">
                <button class="payment-secondary" type="button" data-cancel-dismiss autofocus>Batal</button>
                <form method="post" action="{{ route($cancelRoute, ['reference' => $order->reference]) }}">
                  @csrf
                  <button class="payment-danger" type="submit">Batalkan pembayaran</button>
                </form>
              </div>
            </dialog>
          @else
            <p>Simulasi telah selesai. Tidak ada langganan baru yang diaktifkan untuk pesanan ini.</p>
            <a class="payment-secondary" href="{{ route('dashboard') }}">Kembali ke Dashboard</a>
            @unless ($hasActiveSubscription)
              <a class="checkout-back" href="{{ route('subscription.checkout.pro') }}">Mulai checkout baru</a>
            @endunless
          @endif
        </section>
        <aside class="checkout-card checkout-summary" aria-labelledby="orderTitle">
          <h2 id="orderTitle">Rincian pesanan</h2>
          <dl class="payment-facts">
            <div><dt>ID Pesanan</dt><dd>{{ $order->reference }}</dd></div>
            <div><dt>Paket</dt><dd>UIGenesis Pro</dd></div>
            <div><dt>Metode Pembayaran</dt><dd>{{ $methods[$order->method] }}</dd></div>
            @if ($order->provider)
              <div><dt>Penyedia</dt><dd>{{ $providers[$order->method][$order->provider] }}</dd></div>
            @endif
            <div><dt>Status Pembayaran</dt><dd>{{ $statuses[$order->status] }}</dd></div>
            @if ($order->status === 'pending')
              <div><dt>Batas pembayaran</dt><dd>{{ \Illuminate\Support\Carbon::parse($order->expires_at)->locale('id')->translatedFormat('j F Y H:i') }} WIB</dd></div>
            @endif
          </dl>
          <details class="payment-details">
            <summary>Data penagihan</summary>
            <dl class="payment-facts">
              <div><dt>Nama</dt><dd>{{ $order->billing_name }}</dd></div>
              <div><dt>Email</dt><dd>{{ $order->billing_email }}</dd></div>
            </dl>
          </details>
        </aside>
      </div>
    @endif
  </main>
  <script src="{{ asset('assets/js/payment-status.js') }}?v={{ filemtime(public_path('assets/js/payment-status.js')) }}" defer></script>
  <script src="{{ asset('assets/js/payment-ui.js') }}?v={{ filemtime(public_path('assets/js/payment-ui.js')) }}" defer></script>
</body>
</html>
