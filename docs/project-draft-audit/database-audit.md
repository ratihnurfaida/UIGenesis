# Audit struktur database

## Status verifikasi

Koneksi read-only melalui konfigurasi Laravel gagal dengan kode 2002. Tidak ada pembacaan tabel aktual yang berhasil. Nama, tipe, constraint, indeks dan aksi hapus di bawah berasal dari migrasi dan query aplikasi. Perbedaan dengan database terpasang, status migrasi, serta indeks aktual belum dapat dipastikan. Periksa information_schema atau SHOW CREATE TABLE dengan akses read-only ketika koneksi tersedia.

## Skema menurut migrasi

ID entitas utama diubah menjadi VARCHAR(32) pada migrasi 2026_12_01_000003. Referensi terkait juga dikonversi. ID draft, versi, halaman proyek dan warna tetap mengikuti definisi awal kecuali migrasi lain mengubahnya. PK berarti primary key, FK berarti foreign key. Kolom nullable ditandai dengan tanda tanya. Timestamps berarti created_at dan updated_at. Indeks FK dapat dibuat otomatis oleh MySQL; keberadaannya perlu diverifikasi pada server.

| Tabel | Fungsi, kolom utama, relasi dan penghapusan menurut migrasi |
| --- | --- |
| users | Akun. PK id string, username/email varchar unik, password varchar, role enum, email_verified_at?, remember_token?, timestamps. Konsolidasi menambah verification_token_hash?, verification_expires_at?, mockups_used uint, plan varchar(20). Menjadi induk proyek dan draft. |
| projects | PK id string, user_id, app_category_id, design_style_id, website_type_id, font_id sebagai FK, name varchar(120), flow_status enum requirements/palette/design/mockup/edit/completed, timestamps. FK induk CASCADE menurut 2026_12_01_000003: addForeignKeys. |
| user_drafts | PK id bigint, user_id string FK users CASCADE, payload JSON, timestamps. Unique user_id awalnya ada lalu diganti indeks biasa pada 2026_12_04. project_id lama dihapus pada 2026_12_10. Relasi proyek sekarang hanya melalui payload. |
| projects_pages | Nama tabel aktual di kode adalah projects_pages. PK id bigint, project_id dan page_option_id FK CASCADE, sort_order ushort, slug varchar(100), ui_schema JSON?, timestamps, unique pasangan proyek/opsi. |
| project_features | PK gabungan project_id dan feature_option_id, keduanya FK CASCADE, timestamps. Hubungan fitur proyek. |
| palettes | PK id string, user_id? FK SET NULL, design_style_id FK CASCADE, name varchar(80), source enum library/ai/custom, timestamps. user_id null juga dipakai palet pustaka. |
| palette_colors | PK id bigint, palette_id FK CASCADE, role enum lima peran, hex_value char(7), timestamps, unique palette_id/role. |
| project_palettes | PK gabungan project_id/palette_id, FK CASCADE, is_selected bool, selected_at datetime?, timestamps. |
| project_versions | PK id bigint, project_id FK CASCADE, version_number uint, created_by_user_id? FK SET NULL, snapshot JSON, note varchar(255)?, created_at timestamp. Unique project_id/version_number. |
| generation_runs | PK id string, user_id FK CASCADE, project_id? FK CASCADE menurut konversi, generation_type enum palette/mockup, provider varchar(50)?, model varchar(100)?, status enum, consumes_quota bool, request_payload JSON, response_payload JSON?, error_message text?, started_at/finished_at datetime?, timestamps. |
| exports | PK id string, user_id dan project_id FK RESTRICT, export_type enum html/json, file_name varchar(150), file_path varchar(255)?, status enum success/failed, created_at timestamp. Restriksi dapat menghalangi penghapusan proyek yang sudah tercatat. |
| activity_logs | PK id bigint, user_id FK RESTRICT, project_id? FK SET NULL, action varchar(80), metadata JSON?, created_at timestamp. |
| app_categories / design_styles / website_types | PK id string, code unik, name varchar(80), is_active bool, timestamps. Style dan jenis situs memiliki description text?. Direferensikan proyek, palet dan opsi. |
| fonts | PK id string, name varchar(80), css_family varchar(120), category varchar(40), is_active bool, timestamps. FK proyek CASCADE pada penghapusan font. |
| page_options / feature_options | PK id string, app_category_id FK CASCADE, code varchar(40), name varchar(80), sort_order ushort, timestamps. Unique kategori/code, page_options juga mendeklarasikan unique code. |
| plans / subscriptions | PK id string. Plan memuat code unik, name, price decimal(10,2), quota_limit uint?, quota_period enum, is_active dan timestamps. Subscription memiliki user_id/plan_id FK CASCADE, status enum, starts_at datetime, ends_at?, timestamps. Kuota aktif di kode memakai users. |
| id_sequences | PK prefix varchar(8), next_value unsigned bigint. ReadableCode mengunci baris saat alokasi ID. |
| sessions / password_reset_tokens / migrations | Infrastruktur sesi dan pemulihan akun serta riwayat migrasi. Sesi relevan untuk identitas uig_user_id dalam payload; migrasi konversi mengosongkan sesi. Skema final dan driver sesi belum terverifikasi. |

Tidak ada kolom JSON khusus metode pada projects. Metode dicatat di application.generationMode dalam snapshot atau payload. ui_schema menyimpan sebagian data halaman AI. Relasi draft ke proyek tidak dijamin FK setelah penghapusan kolom lama.

## Bukti batas satu draft

Migrasi awal 2026_12_01_000000:11–15 membuat unique user_id. Migrasi 2026_12_04_000000:10–18 menambahkan indeks biasa dan melepas unique. Terlepas dari apakah migrasi sudah terpasang, UserDraftController:30–50 memilih draft terbaru saat ID tidak cocok dan menghapus semua draft lain. DashboardController:56–61 memakai limit(1). Jadi batas ada pada backend dan tampilan. Status constraint aktual masih perlu diperiksa.

## Deklarasi sumber

Lampiran berikut memuat deklarasi pembuatan tabel dari migrasi awal. Perubahan konversi ID, konsolidasi users, nullable generation_runs, dan perubahan user_drafts dijelaskan di atas. Deklarasi ini bukan hasil introspeksi server.

### 2026_11_24_220454_create_users_table.php:14

~~~php
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('username')->unique();
            $table->string('email')->unique();
            $table->string('password');
            $table->enum('role', ['admin', 'user'])->default('user');
            $table->timestamp('email_verified_at')->nullable();
            $table->rememberToken();
            $table->timestamps();
        });
~~~

### 2026_11_24_225924_create_password_reset_tokens_table.php:14

~~~php
        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });
~~~

### 2026_11_24_230038_create_sessions_table.php:14

~~~php
        Schema::create('sessions', function (Blueprint $table) {
            $table->id()->primary();
            $table->foreignId('user_id')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->timestamp('last_activity')->nullable();
        });
~~~

### 2026_11_24_230525_create_plans_table.php:14

~~~php
        Schema::create('plans', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('name', 80);
            $table->decimal('price', 10, 2);
            $table->unsignedInteger('quota_limit')->nullable();
            $table->enum('quota_period', ['lifetime', 'monthly', 'unlimited']);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
~~~

### 2026_11_24_231332_create_app_categories_table.php:14

~~~php
        Schema::create('app_categories', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('name', 80);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
~~~

### 2026_11_24_231639_create_design_styles_table.php:14

~~~php
        Schema::create('design_styles', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('name', 80);
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
~~~

### 2026_11_24_231743_create_page_options_table.php:14

~~~php
        Schema::create('page_options', function (Blueprint $table) {
            $table->id();
            $table->foreignId('app_category_id')->constrained('app_categories')->onDelete('cascade');
            $table->string('code', 40)->unique();
            $table->string('name', 80);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
            $table->unique(['app_category_id', 'code']);
        });
~~~

### 2026_11_24_232007_create_feature_options_table.php:14

~~~php
        Schema::create('feature_options', function (Blueprint $table) {
            $table->id();
            $table->foreignId('app_category_id')->constrained('app_categories')->onDelete('cascade');
            $table->string('code', 40);
            $table->string('name', 80);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
            $table->unique(['app_category_id', 'code']);
        });
~~~

### 2026_11_24_232458_create_website_types_table.php:14

~~~php
        Schema::create('website_types', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('name', 80);
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
~~~

### 2026_11_24_232725_create_fonts_table.php:14

~~~php
        Schema::create('fonts', function (Blueprint $table) {
            $table->id();
            $table->string('name', 80);
            $table->string('css_family', 120);
            $table->string('category', 40);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
~~~

### 2026_11_24_232926_create_projects_table.php:14

~~~php
        Schema::create('projects', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('app_category_id')->constrained('app_categories')->onDelete('cascade');
            $table->foreignId('design_style_id')->constrained('design_styles')->onDelete('cascade');
            $table->foreignId('website_type_id')->constrained('website_types')->onDelete('cascade');
            $table->foreignId('font_id')->constrained('fonts')->onDelete('cascade');
            $table->string('name', 120);
            $table->enum('flow_status', ['requirements',
                'palette',
                'design',
                'mockup',
                'edit',
                'completed'])->default('requirements');
            $table->timestamps();
        });
~~~

### 2026_11_24_233246_create_project_pages_table.php:14

~~~php
        Schema::create('projects_pages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained('projects')->onDelete('cascade');
            $table->foreignId('page_option_id')->constrained('page_options')->onDelete('cascade');
            $table->unsignedSmallInteger('sort_order');
            $table->string('slug', 100);
            $table->json('ui_schema')->nullable();
            $table->timestamps();
            $table->unique(['project_id', 'page_option_id']);
        });
~~~

### 2026_11_24_233612_create_project_features_table.php:14

~~~php
        Schema::create('project_features', function (Blueprint $table) {
            $table->foreignId('project_id')->constrained('projects')->onDelete('cascade');
            $table->foreignId('feature_option_id')->constrained('feature_options')->onDelete('cascade');
            $table->primary(['project_id', 'feature_option_id']);
            $table->timestamps();
        });
~~~

### 2026_11_24_233613_create_palettes_table.php:12

~~~php
        Schema::create('palettes', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->foreignId('design_style_id')
                ->constrained('design_styles')
                ->cascadeOnDelete();

            $table->string('name', 80);
            $table->enum('source', ['library', 'ai', 'custom']);
            $table->timestamps();
        });
~~~

### 2026_11_24_233614_create_palette_colors_table.php:14

~~~php
        Schema::create('palette_colors', function (Blueprint $table) {
            $table->id();
            $table->foreignId('palette_id')->constrained('palettes')->onDelete('cascade');
            $table->enum('role', ['primary', 'secondary', 'accent', 'background', 'text']);
            $table->char('hex_value', 7);
            $table->unique(['palette_id', 'role']);
            $table->timestamps();
        });
~~~

### 2026_11_24_233616_create_project_palettes_table.php:14

~~~php
        Schema::create('project_palettes', function (Blueprint $table) {
            $table->foreignId('project_id')->constrained('projects')->onDelete('cascade');
            $table->foreignId('palette_id')->constrained('palettes')->onDelete('cascade');
            $table->boolean('is_selected')->default(false);
            $table->datetime('selected_at')->nullable();
            $table->primary(['project_id', 'palette_id']);
            $table->timestamps();
        });
~~~

### 2026_11_24_233617_create_subscriptions_table.php:14

~~~php
        Schema::create('subscriptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('plan_id')->constrained('plans')->onDelete('cascade');
            $table->enum('status', ['active', 'expired', 'canceled']);
            $table->dateTime('starts_at');
            $table->dateTime('ends_at')->nullable();
            $table->timestamps();
        });
~~~

### 2026_11_24_233618_create_generation_runs_table.php:14

~~~php
        Schema::create('generation_runs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('project_id')->constrained('projects')->onDelete('cascade');
            $table->enum('generation_type', ['palette', 'mockup']);
            $table->string('provider', 50)->nullable();
            $table->string('model', 100)->nullable();
            $table->enum('status', ['queued', 'success', 'completed', 'failed'])->default('queued');
            $table->boolean('consumes_quota')->default(false);
            $table->json('request_payload');
            $table->json('response_payload')->nullable();
            $table->text('error_message')->nullable();
            $table->dateTime('started_at')->nullable();
            $table->dateTime('finished_at')->nullable();
            $table->timestamps();
        });
~~~

### 2026_11_24_233619_create_project_versions_table.php:12

~~~php
        Schema::create('project_versions', function (Blueprint $table) {
            $table->id();

            $table->foreignId('project_id')
                ->constrained('projects')
                ->cascadeOnDelete();

            $table->unsignedInteger('version_number');

            $table->foreignId('created_by_user_id')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->json('snapshot');

            $table->string('note', 255)->nullable();

            $table->timestamp('created_at')->useCurrent();

            $table->unique(['project_id', 'version_number']);
        });
~~~

### 2026_11_24_233620_create_exports_table.php:12

~~~php
        Schema::create('exports', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->constrained('users');

            $table->foreignId('project_id')
                ->constrained('projects');

            $table->enum('export_type', [
                'html',
                'json'
            ]);

            $table->string('file_name', 150);

            $table->string('file_path', 255)->nullable();

            $table->enum('status', [
                'success',
                'failed'
            ]);

            $table->timestamp('created_at')->useCurrent();
        });
~~~

### 2026_11_24_233621_create_activity_logs_table.php:12

~~~php
        Schema::create('activity_logs', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->constrained('users');

            $table->foreignId('project_id')
                ->nullable()
                ->constrained('projects')
                ->nullOnDelete();

            $table->string('action', 80);

            $table->json('metadata')->nullable();

            $table->timestamp('created_at')->useCurrent();
        });
~~~

### 2026_12_01_000000_create_user_drafts_table.php:11

~~~php
        Schema::create('user_drafts', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained('users')->cascadeOnDelete();
            $table->json('payload');
            $table->timestamps();
        });
~~~
