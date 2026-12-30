{{-- Menampilkan pilihan metode pembayaran paket. --}}<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#f8fafc">
  <title>Checkout Pro — UIGenesis</title>
  <link rel="icon" href="{{ asset('assets/images/logo-uigenesis.svg') }}">
  <link rel="stylesheet" href="{{ asset('assets/css/tailwind.css') }}?v={{ filemtime(public_path('assets/css/tailwind.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/checkout-ui.css') }}?v={{ filemtime(public_path('assets/css/checkout-ui.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/payment-simulation.css') }}?v={{ filemtime(public_path('assets/css/payment-simulation.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/mobile-ux.css') }}?v={{ filemtime(public_path('assets/css/mobile-ux.css')) }}">
</head>
<body class="app-theme checkout-page">
  @include('partials.uigenesis-mark')
  <svg xmlns="http://www.w3.org/2000/svg" class="checkout-icons" aria-hidden="true">
    <symbol id="co-back" viewBox="0 0 24 24"><path d="m12 19-7-7 7-7M5 12h15"/></symbol>
    <symbol id="co-qr" viewBox="0 0 24 24"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM18 18h3v3h-3zM21 13v3M13 21h3"/></symbol>
    <symbol id="co-bank" viewBox="0 0 24 24"><path d="m3 9 9-6 9 6H3zM5 19h14M3 22h18M7 10v7M12 10v7M17 10v7"/></symbol>
    <symbol id="co-wallet" viewBox="0 0 24 24"><path d="M20 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h15V8H5a2 2 0 0 1 0-4M20 12h-5a2 2 0 0 0 0 4h5"/></symbol>
    <symbol id="co-file" viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7"/></symbol>
  </svg>
  <header class="checkout-site-header">
    <div class="checkout-header-inner">
      <a class="checkout-brand" href="{{ route('dashboard') }}">
        <svg viewBox="0 0 64 64" aria-hidden="true"><use href="#ug-mark"/></svg><span>UIGenesis</span>
      </a>
      <a class="checkout-back" href="{{ route('dashboard', ['packages' => 1]) }}#overview">
        <svg><use href="#co-back"/></svg> Pilihan paket
      </a>
    </div>
  </header>
  <main class="checkout-main">
    <div class="checkout-title">
      <p class="checkout-eyebrow">Paket Langganan</p>
      <h1>Checkout Pro</h1>
      <p>Lengkapi informasi penagihan dan pilih metode pembayaran.</p>
    </div>
    <noscript><p class="checkout-alert">Aktifkan JavaScript untuk menggunakan formulir checkout.</p></noscript>
    <form id="checkoutForm" method="post" action="{{ route('subscription.payment.store') }}" data-resume="{{ request()->filled('order') ? '1' : '0' }}" novalidate>
      @csrf
      <input type="hidden" name="request_id" value="{{ old('request_id', $requestId) }}">
      @if ($errors->any())<div class="checkout-alert" role="alert">Periksa informasi checkout dan coba lagi.</div>@endif
      <div class="checkout-layout">
        <div class="checkout-fields">
          <section class="checkout-card" aria-labelledby="billingTitle">
            <h2 id="billingTitle">Informasi penagihan</h2>
            <p class="checkout-help">Data ini digunakan untuk checkout dan tidak mengubah profil akun.</p>
            <div class="checkout-field">
              <label for="billingName">Nama lengkap</label>
              <input id="billingName" name="billing_name" type="text" autocomplete="name" maxlength="120" value="{{ old('billing_name', $billingName) }}" aria-describedby="nameError" required>
              <p class="checkout-error" id="nameError" hidden></p>
            </div>
            <div class="checkout-field">
              <label for="billingEmail">Alamat email</label>
              <input id="billingEmail" name="billing_email" type="email" autocomplete="email" maxlength="254" value="{{ old('billing_email', $billingEmail) }}" aria-describedby="emailError" required>
              <p class="checkout-error" id="emailError" hidden></p>
            </div>
          </section>
          <fieldset class="checkout-card checkout-methods">
            <legend>Metode pembayaran</legend>
            <p class="checkout-help">Pilih satu metode untuk melanjutkan.</p>
            @if ($midtransEnabled || $midtransBankEnabled || $midtransWalletEnabled)
              <p class="checkout-help">Pembayaran berlangsung di lingkungan pengujian Midtrans Sandbox.</p>
            @endif
            @php
              $paymentOptions = [
                ['midtrans_qris', 'QRIS', 'co-qr', $midtransEnabled],
                ['midtrans_bank', 'Transfer Bank / Virtual Account', 'co-bank', $midtransBankEnabled],
                ['midtrans_wallet', 'Dompet Digital', 'co-wallet', $midtransWalletEnabled],
              ];
              $visibleProviders = $midtransBankEnabled ? ['midtrans_bank' => $midtransBanks] : [];
              if ($midtransWalletEnabled) $visibleProviders['midtrans_wallet'] = $midtransWallets;
            @endphp
            @foreach ($paymentOptions as $method)
              <label class="checkout-method">
                <input type="radio" name="payment_method" value="{{ $method[0] }}" @disabled(!$method[3]) @checked($method[3] && old('payment_method', $selectedMethod) === $method[0]) required>
                <span class="checkout-method-icon" aria-hidden="true"><svg><use href="#{{ $method[2] }}"/></svg></span>
                <span>{{ $method[1] }}</span>
                @unless ($method[3]) <span class="checkout-help">Belum tersedia</span> @endunless
              </label>
            @endforeach
            @foreach ($visibleProviders as $methodKey => $options)
              <div class="checkout-field" data-provider-for="{{ $methodKey }}" @if(old('payment_method', $selectedMethod) !== $methodKey) hidden @endif>
                <label for="provider-{{ $methodKey }}">{{ in_array($methodKey, ['bank', 'midtrans_bank'], true) ? 'Pilihan bank' : 'Penyedia dompet digital' }}</label>
                <select id="provider-{{ $methodKey }}" name="provider" @disabled(old('payment_method', $selectedMethod) !== $methodKey)>
                  <option value="">Pilih {{ in_array($methodKey, ['bank', 'midtrans_bank'], true) ? 'bank' : 'penyedia' }}</option>
                  @foreach ($options as $key => $label)
                    <option value="{{ $key }}" @selected(old('provider', $selectedProvider) === $key)>{{ $label }}</option>
                  @endforeach
                </select>
              </div>
            @endforeach
          </fieldset>
        </div>
        <aside class="checkout-card checkout-summary" aria-labelledby="summaryTitle">
          <div class="checkout-summary-heading"><span class="checkout-method-icon"><svg><use href="#co-file"/></svg></span><h2 id="summaryTitle">Ringkasan langganan</h2></div>
          <dl>
            <div><dt>Paket</dt><dd>UIGenesis Pro</dd></div>
            <div><dt>Harga</dt><dd>Rp{{ number_format(config('plans.pro.price'), 0, ',', '.') }}</dd></div>
            <div><dt>Masa aktif</dt><dd>{{ config('plans.pro.duration_days') }} hari sejak pembayaran terverifikasi</dd></div>
            <div><dt>Kuota AI</dt><dd>{{ config('plans.pro.generations') }} mockup</dd></div>
            <div><dt>Metode</dt><dd id="selectedMethod">Belum dipilih</dd></div>
          </dl>
          <div class="checkout-total"><span>Total pembayaran</span><strong>Rp{{ number_format(config('plans.pro.price'), 0, ',', '.') }}</strong></div>
          <p class="checkout-help">Total sebelum biaya tambahan yang belum ditentukan.</p>
          <button class="checkout-submit" type="submit" disabled>Lanjutkan Pembayaran</button>
        </aside>
      </div>
    </form>
  </main>
  <script src="{{ asset('assets/js/subscription-checkout.js') }}?v={{ filemtime(public_path('assets/js/subscription-checkout.js')) }}" defer></script>
</body>
</html>



