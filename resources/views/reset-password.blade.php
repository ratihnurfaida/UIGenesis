<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Password Baru — UIGenesis</title>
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
      <h2>Buat password baru.</h2>
      <p>Pilih password yang mudah Anda ingat dan tidak digunakan di tempat lain.</p>
    </div>
    <p class="auth-quote">Satu langkah lagi untuk kembali ke ruang kreatif Anda.</p>
  </aside>
  <main class="auth-form-wrap">
    <div class="auth-form">
      <h1>Password Baru</h1>
      <p>Atur password baru untuk akun <strong>{{ $email }}</strong>.</p>
      <form method="POST" action="{{ route('password.update') }}">
        @csrf
        <input type="hidden" name="email" value="{{ $email }}">
        <input type="hidden" name="token" value="{{ $token }}">
        <label class="field"><span>Password baru</span>
          <div class="input-group"><i data-icon="key"></i><input class="input" name="password" type="password" placeholder="Minimal 8 karakter" autocomplete="new-password" required></div>
          @error('password')<small class="form-error">{{ $message }}</small>@enderror
        </label>
        <label class="field"><span>Konfirmasi password</span>
          <div class="input-group"><i data-icon="key"></i><input class="input" name="password_confirmation" type="password" placeholder="Ulangi password baru" autocomplete="new-password" required></div>
        </label>
        <button class="btn btn-primary btn-lg btn-block" type="submit">Simpan password baru</button>
      </form>
      <p class="auth-foot"><a href="{{ route('login') }}">← Kembali ke halaman masuk</a></p>
    </div>
  </main>
</div>
<script src="{{ asset('assets/js/app.js') }}"></script>
</body>
</html>
