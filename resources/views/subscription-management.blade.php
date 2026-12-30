{{-- Menampilkan informasi dan riwayat langganan. --}}<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Langganan dan Pembayaran — UIGenesis</title>
  <link rel="stylesheet" href="{{ asset('assets/css/tailwind.css') }}?v={{ filemtime(public_path('assets/css/tailwind.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/subscription-management.css') }}?v={{ filemtime(public_path('assets/css/subscription-management.css')) }}">
  <link rel="stylesheet" href="{{ asset('assets/css/mobile-ux.css') }}?v={{ filemtime(public_path('assets/css/mobile-ux.css')) }}">
</head>
<body class="app-theme manage-page">
  @include('partials.subscription-page-header')
  <main class="manage-main">
    <div class="manage-title"><p class="manage-eyebrow">Akun UIGenesis</p><h1>Langganan dan pembayaran</h1><p>Kelola informasi paket dan lihat riwayat pembayaran Anda.</p></div>
    <div class="manage-overview">
    <section class="manage-card manage-plan-card" aria-labelledby="planTitle">
      <div class="manage-card-heading">
        <h2 id="planTitle">Paket saat ini</h2>
        <span class="manage-badge badge-success">{{ $subscription['status'] === 'Gratis' ? 'Aktif' : $subscription['status'] }}</span>
      </div>
      <p class="manage-plan">{{ $subscription['plan'] }}</p>
      @if(strtolower($subscription['plan']) === 'pro')
        <p class="manage-price">Rp{{ number_format(config('plans.pro.price'), 0, ',', '.') }} <span>/ {{ config('plans.pro.duration_days') }} hari</span></p>
      @endif
      @include('partials.plan-benefits', ['plan' => $subscription['plan'] === 'Pro' ? 'pro' : 'free'])
      <dl class="manage-facts">
        @if($subscription['start'])
          <div><dt>Tanggal aktivasi</dt><dd>{{ \Illuminate\Support\Carbon::parse($subscription['start'])->locale('id')->translatedFormat('j F Y') }}</dd></div>
          <div><dt>Tanggal berakhir</dt><dd>{{ \Illuminate\Support\Carbon::parse($subscription['end'])->locale('id')->translatedFormat('j F Y') }}</dd></div>
        @endif
      </dl>
      @if($subscription['start'] && $subscription['end'])
        @php
          $startTime = \Illuminate\Support\Carbon::parse($subscription['start'])->timestamp;
          $endTime = \Illuminate\Support\Carbon::parse($subscription['end'])->timestamp;
          $remainingPercent = max(0, min(100, (int) ceil(100 * ($endTime - now()->timestamp) / max(1, $endTime - $startTime))));
        @endphp
        <div class="manage-progress">
          <div class="manage-progress-label"><span>Sisa masa aktif</span><strong>{{ $subscription['remaining'] }} hari</strong></div>
          <progress max="100" value="{{ $remainingPercent }}" aria-label="Sisa masa aktif"></progress>
        </div>
      @endif
      @if($subscription['previous_expired'])
        <p class="manage-note">
          Langganan {{ ucfirst($subscription['previous_expired']->code) }} {{ $subscription['previous_source'] === 'sandbox' ? 'Sandbox' : 'simulasi lokal' }} sebelumnya telah kedaluwarsa. Paket Gratis tetap mengikuti kuota akun.
        </p>
        <dl class="manage-facts" aria-label="Langganan sebelumnya">
          @if($subscription['previous_expired']->starts_at)
            <div><dt>Aktivasi sebelumnya</dt><dd>{{ \Illuminate\Support\Carbon::parse($subscription['previous_expired']->starts_at)->locale('id')->translatedFormat('j F Y') }}</dd></div>
          @endif
          @if($subscription['previous_expired']->ends_at)
            <div><dt>Berakhir sebelumnya</dt><dd>{{ \Illuminate\Support\Carbon::parse($subscription['previous_expired']->ends_at)->locale('id')->translatedFormat('j F Y') }}</dd></div>
          @endif
          <div><dt>Sisa masa aktif sebelumnya</dt><dd>0 hari</dd></div>
        </dl>
        @if($subscription['plan'] === 'Gratis')
          <div class="manage-detail-actions"><a class="manage-primary" href="{{ route('subscription.checkout.pro') }}">Beli Pro kembali</a></div>
        @endif
      @endif
    </section>
    <section class="manage-card manage-ai-card" aria-labelledby="aiTitle">
      <div class="manage-card-heading"><h2 id="aiTitle">Penggunaan AI</h2></div>
      @if($subscription['quota_limit'] !== null)
        @php
          $quota = max(0, (int) $subscription['quota_limit']);
          $used = max(0, (int) $subscription['quota_used']);
          $remainingQuota = max(0, $quota - $used);
        @endphp
        <p class="manage-plan">{{ $remainingQuota }} <span class="manage-unit">mockup tersisa</span></p>
        <div class="manage-progress">
          <div class="manage-progress-label"><span>Kuota terpakai</span><strong>{{ min($used, $quota) }} dari {{ $quota }}</strong></div>
          <progress max="{{ max(1, $quota) }}" value="{{ min($used, $quota) }}" aria-label="Penggunaan kuota AI"></progress>
        </div>
      @else
        <p class="manage-plan">Tanpa batas</p>
        <p class="manage-note">Kuota AI mengikuti ketentuan akun.</p>
      @endif
    </section>
    </div>
    <section class="manage-card manage-history" aria-labelledby="historyTitle">
      <div class="manage-card-heading"><h2 id="historyTitle">Riwayat pembayaran</h2></div>
      @if($payments && $payments->count())
        <div class="manage-table-wrap">
          <table class="manage-table">
            <thead><tr><th>Tanggal</th><th>Paket dan metode</th><th>Nominal</th><th>Status</th><th><span class="manage-sr">Tindakan</span></th></tr></thead>
            <tbody>
            @foreach($payments as $payment)
              @php($status = $history->displayStatus($payment))
              <tr>
                <td data-label="Tanggal">{{ \Illuminate\Support\Carbon::parse($payment->created_at)->locale('id')->translatedFormat('j M Y') }}</td>
                <td data-label="Paket dan metode"><strong>{{ ucfirst($payment->plan_code) }}</strong><small>{{ $history->methodLabel($payment) }}</small></td>
                <td data-label="Nominal">Rp{{ number_format($payment->amount, 0, ',', '.') }}</td>
                <td data-label="Status"><span class="manage-badge badge-{{ in_array($status, ['success','pending','failed','cancelled','expired'], true) ? $status : 'unknown' }}">{{ ['success' => 'Berhasil', 'pending' => 'Menunggu Pembayaran', 'failed' => 'Gagal', 'cancelled' => 'Dibatalkan', 'expired' => 'Kedaluwarsa'][$status] ?? $history->statusLabel($status) }}</span></td>
                <td class="manage-actions"><a href="{{ route('subscription.history.detail', ['source' => $payment->source, 'reference' => $payment->reference]) }}">Lihat Rincian</a></td>
              </tr>
            @endforeach
            </tbody>
          </table>
        </div>
        @if($payments->hasPages())
          <nav class="manage-pagination" aria-label="Halaman riwayat">
            @if($payments->previousPageUrl())<a href="{{ $payments->previousPageUrl() }}">← Sebelumnya</a>@endif
            <span>Halaman {{ $payments->currentPage() }} dari {{ $payments->lastPage() }}</span>
            @if($payments->nextPageUrl())<a href="{{ $payments->nextPageUrl() }}">Berikutnya →</a>@endif
          </nav>
        @endif
      @else
        <p class="manage-empty">Belum ada riwayat pembayaran untuk akun ini.</p>
      @endif
    </section>
  </main>
</body>
</html>
