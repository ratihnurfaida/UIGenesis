{{-- Menampilkan rincian pembayaran langganan. --}}<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Rincian Pembayaran — UIGenesis</title>
  <link rel="stylesheet" href="{{ asset('assets/css/tailwind.css') }}?v={{ filemtime(public_path('assets/css/tailwind.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/subscription-management.css') }}?v={{ filemtime(public_path('assets/css/subscription-management.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/mobile-ux.css') }}?v={{ filemtime(public_path('assets/css/mobile-ux.css')) }}">
</head>
<body class="app-theme manage-page">
  @include('partials.subscription-page-header')
  @php($status = $history->displayStatus($payment))
  <main class="manage-main manage-narrow">
    <div class="manage-title"><p class="manage-eyebrow">Riwayat pembayaran</p><h1>Rincian pembayaran</h1></div>
    <section class="manage-card">
      <div class="manage-card-heading"><h2>Informasi transaksi</h2></div>
      <dl class="manage-facts">
        <div><dt>Referensi</dt><dd>{{ $payment->reference }}</dd></div>
        <div><dt>Tanggal</dt><dd>{{ \Illuminate\Support\Carbon::parse($payment->created_at)->locale('id')->translatedFormat('j F Y, H.i') }}</dd></div>
        <div><dt>Paket</dt><dd>{{ ucfirst($payment->plan_code) }}</dd></div>
        <div><dt>Metode</dt><dd>{{ $history->methodLabel($payment) }}</dd></div>
        <div><dt>Lingkungan</dt><dd>{{ $payment->source === 'local' ? 'Simulasi lokal' : 'Midtrans Sandbox' }}</dd></div>
        <div><dt>Nominal</dt><dd>Rp{{ number_format($payment->amount, 0, ',', '.') }}</dd></div>
        <div><dt>Status</dt><dd><span class="manage-badge badge-{{ in_array($status, ['success','pending','failed','cancelled','expired'], true) ? $status : 'unknown' }}">{{ $history->statusLabel($status) }}</span></dd></div>
      </dl>
      @if($status === 'pending' && \Illuminate\Support\Carbon::parse($payment->expires_at)->lte(now()))
        <p class="manage-note">Batas waktu telah lewat. Buka rincian pembayaran untuk memeriksa status terakhir.</p>
      @endif
      <div class="manage-detail-actions">
        <a class="manage-secondary" href="{{ route('subscription.manage') }}">Kembali ke riwayat</a>
        @if($history->canContinue($payment))
          <a class="manage-primary" href="{{ $history->paymentUrl($payment) }}">{{ \Illuminate\Support\Carbon::parse($payment->expires_at)->lte(now()) ? 'Periksa pembayaran' : 'Lanjutkan pembayaran' }}</a>
        @endif
      </div>
    </section>
  </main>
</body>
</html>
