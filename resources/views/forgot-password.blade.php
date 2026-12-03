<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Lupa Password — UIGenesis</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{{ asset('assets/css/style.css') }}">
</head>
<body>
<div class="auth">
  <aside class="auth-art">
    <a href="{{ route('home') }}" class="logo"><span class="logo-mark" aria-hidden="true">G</span><span>UI<b style="color:#b9a8ff">Genesis</b></span></a>
    <div>
      <div class="auth-swatches"><i style="background:#6d4aff"></i><i style="background:#00c2a8"></i><i style="background:#ff7a59"></i><i style="background:#fbfaff"></i><i style="background:#1b1530"></i></div>
      <h2>Atur ulang password akun Anda.</h2>
      <p>Kami akan mengirim tautan pemulihan ke email yang terdaftar.</p>
    </div>
    <p class="auth-quote">Jaga akses ke ruang kreatif UIGenesis Anda.</p>
  </aside>
  <main class="auth-form-wrap">
    <div class="auth-form">
      <h1>Lupa Password?</h1>
      <p>Masukkan email akun Anda. Kami akan mengirim tautan untuk membuat password baru.</p>
      @if (session('status'))<div class="demo-box" role="status" style="margin:0 0 18px;color:var(--ink-2)">{{ session('status') }}@if (config('mail.default') === 'log')<br><small>Mode lokal tidak mengirim email. Cari tautan “Atur ulang password UIGenesis” di storage/logs/laravel.log.</small>@endif</div>@endif
      <form method="POST" action="{{ route('password.email') }}">
        @csrf
        <label class="field"><span>Email</span>
          <div class="input-group"><i data-icon="mail"></i><input class="input" name="email" type="email" value="{{ old('email') }}" placeholder="nama@email.com" autocomplete="email" required></div>
          @error('email')<small class="form-error">{{ $message }}</small>@enderror
        </label>
        <button class="btn btn-primary btn-lg btn-block" type="submit">Kirim tautan reset</button>
      </form>
      <p class="auth-foot"><a href="{{ route('login') }}">← Kembali ke halaman masuk</a></p>
    </div>
  </main>
</div>
<script src="{{ asset('assets/js/app.js') }}"></script>
</body>
</html>
