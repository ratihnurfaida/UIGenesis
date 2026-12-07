<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Buat Akun — UIGenesis</title>
  <meta name="description" content="Buat akun UIGenesis untuk menyimpan palet warna dan mengembangkan ide desain menjadi mockup UI.">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{{ asset('assets/css/style.css') }}">
</head>
<body>
<div class="auth">
  <aside class="auth-art">
    <div class="auth-brand-row">
      <a class="auth-back-link" href="{{ route('home') }}" aria-label="Kembali ke landing page" title="Kembali ke landing page">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
      </a>
      <a href="{{ route('home') }}" class="logo"><span class="logo-mark" aria-hidden="true">G</span><span>UI<b>Genesis</b></span></a>
    </div>
    <div>
      <div class="auth-swatches"><i style="background:#7b61f6"></i><i style="background:#f48eb9"></i><i style="background:#76bde9"></i><i style="background:#67c391"></i><i style="background:#f5df78"></i></div>
      <h2>Mulai buat mockup website sesuai kebutuhanmu.</h2>
      <p>Pilih template siap pakai atau isi kebutuhan aplikasi agar AI menyusun mockup untukmu.</p>
    </div>
    <p class="auth-quote">Sesuaikan warna, font, dan tampilan mockup sebelum menyimpan atau mengekspor hasilnya.</p>
  </aside>

  <main class="auth-form-wrap">
    <div class="auth-form">
      <h1>Buat akun gratis</h1>
      <p>Daftar dengan email aktif. Kamu perlu memverifikasi email sebelum masuk.</p>

      <form method="POST" action="{{ route('register.store') }}">
        @csrf
        <label class="field"><span>Username</span>
          <div class="input-group"><i data-icon="user"></i><input class="input" name="username" type="text" value="{{ old('username') }}" placeholder="Contoh: Nadia Putri Fatimah" autocomplete="username" maxlength="80" required></div>
          @error('username')<small class="form-error">{{ $message }}</small>@enderror
        </label>
        <label class="field"><span>Email</span>
          <div class="input-group"><i data-icon="mail"></i><input class="input" name="email" type="email" value="{{ old('email') }}" placeholder="nama@email.com" autocomplete="email" required></div>
          @error('email')<small class="form-error">{{ $message }}</small>@enderror
        </label>
        <label class="field"><span>Password</span>
          <div class="input-group"><i data-icon="key"></i><input class="input" id="password" name="password" type="password" placeholder="Minimal 8 karakter" autocomplete="new-password" minlength="8" required style="padding-right:44px"><button type="button" class="pw-toggle" data-toggle="password" aria-label="Tampilkan password"><i data-icon="eye"></i></button></div>
          <small style="color:var(--muted);font-size:12px">Gunakan minimal 8 karakter agar akunmu lebih aman.</small>
          @error('password')<small class="form-error">{{ $message }}</small>@enderror
        </label>
        <label class="field"><span>Konfirmasi password</span>
          <div class="input-group"><i data-icon="key"></i><input class="input" id="password_confirmation" name="password_confirmation" type="password" placeholder="Ulangi password" autocomplete="new-password" minlength="8" required style="padding-right:44px"><button type="button" class="pw-toggle" data-toggle="password_confirmation" aria-label="Tampilkan konfirmasi password"><i data-icon="eye"></i></button></div>
        </label>
        <button class="btn btn-primary btn-lg btn-block" type="submit">Buat Akun</button>
      </form>

      <p class="auth-foot">Sudah punya akun? <a href="{{ route('login') }}">Masuk di sini</a><br><a href="{{ route('home') }}">← Kembali ke beranda</a></p>
    </div>
  </main>
</div>
<script src="{{ asset('assets/js/app.js') }}"></script>
<script>
  document.querySelectorAll('[data-toggle]').forEach(button => button.addEventListener('click', () => {
    const input = document.getElementById(button.dataset.toggle);
    input.type = input.type === 'password' ? 'text' : 'password';
  }));
</script>
</body>
</html>
