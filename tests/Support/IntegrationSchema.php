<?php

namespace Tests\Support;

use Illuminate\Support\Facades\DB;

final class IntegrationSchema
{
    public static function create(): void
    {
        // Tabel pendukung sintetis mengikuti kolom yang dipakai layanan bisnis.
        $tables = [
            'CREATE TABLE users (id varchar(32) PRIMARY KEY, email_verified_at datetime NULL, mockups_used int NOT NULL DEFAULT 0) ENGINE=InnoDB',
            'CREATE TABLE plans (id varchar(32) PRIMARY KEY, code varchar(32), name varchar(80) NULL, price decimal(12,2), quota_limit int NULL, quota_period varchar(20) NULL, is_active boolean, created_at datetime NULL, updated_at datetime NULL) ENGINE=InnoDB',
            'CREATE TABLE subscriptions (id varchar(32) PRIMARY KEY, user_id varchar(32), plan_id varchar(32), simulated_payment_reference varchar(64) UNIQUE NULL, midtrans_qris_reference varchar(64) UNIQUE NULL, midtrans_bank_reference varchar(64) UNIQUE NULL, midtrans_wallet_reference varchar(64) UNIQUE NULL, status varchar(20), starts_at datetime, ends_at datetime, created_at datetime, updated_at datetime) ENGINE=InnoDB',
            'CREATE TABLE id_sequences (prefix varchar(8) PRIMARY KEY, next_value int NOT NULL) ENGINE=InnoDB',
            'CREATE TABLE app_categories (id varchar(32) PRIMARY KEY, code varchar(40), name varchar(120), is_active boolean, created_at datetime, updated_at datetime) ENGINE=InnoDB',
            'CREATE TABLE design_styles (id varchar(32) PRIMARY KEY, code varchar(40) NOT NULL UNIQUE, name varchar(80) NOT NULL, description text, is_active boolean, created_at datetime, updated_at datetime) ENGINE=InnoDB',
            'CREATE TABLE website_types (id varchar(32) PRIMARY KEY, code varchar(40), name varchar(120), description text, is_active boolean, created_at datetime, updated_at datetime) ENGINE=InnoDB',
            'CREATE TABLE fonts (id varchar(32) PRIMARY KEY, name varchar(80), css_family varchar(80), category varchar(40), is_active boolean, created_at datetime, updated_at datetime) ENGINE=InnoDB',
            'CREATE TABLE projects (id varchar(32) PRIMARY KEY, user_id varchar(32), app_category_id varchar(32) NULL, design_style_id varchar(32) NULL, website_type_id varchar(32) NULL, font_id varchar(32) NULL, name varchar(120), flow_status varchar(24), created_at datetime, updated_at datetime) ENGINE=InnoDB',
            'CREATE TABLE user_drafts (id bigint unsigned AUTO_INCREMENT PRIMARY KEY, user_id varchar(32) NOT NULL, payload json NOT NULL, created_at datetime, updated_at datetime, INDEX (user_id)) ENGINE=InnoDB',
            'CREATE TABLE activity_logs (id bigint unsigned AUTO_INCREMENT PRIMARY KEY, user_id varchar(32), project_id varchar(32) NULL, action varchar(80), metadata json, created_at datetime) ENGINE=InnoDB',
            'CREATE TABLE project_versions (id bigint unsigned AUTO_INCREMENT PRIMARY KEY, project_id varchar(32), version_number int, created_by_user_id varchar(32) NULL, snapshot json, note varchar(255), created_at datetime, UNIQUE(project_id, version_number)) ENGINE=InnoDB',
            'CREATE TABLE generation_runs (id varchar(32) PRIMARY KEY, user_id varchar(32), project_id varchar(32) NULL, generation_type varchar(20), consumes_quota boolean, status varchar(20), started_at datetime NULL, created_at datetime) ENGINE=InnoDB',
            'CREATE TABLE exports (id varchar(32) PRIMARY KEY, project_id varchar(32)) ENGINE=InnoDB',
            'CREATE TABLE palettes (id varchar(32) PRIMARY KEY, user_id varchar(32) NULL, design_style_id varchar(32), name varchar(80), source varchar(20), created_at datetime, updated_at datetime) ENGINE=InnoDB',
            'CREATE TABLE palette_colors (palette_id varchar(32), role varchar(20), hex_value varchar(7), created_at datetime, updated_at datetime) ENGINE=InnoDB',
            'CREATE TABLE project_palettes (project_id varchar(32), palette_id varchar(32), is_selected boolean, selected_at datetime, created_at datetime, updated_at datetime) ENGINE=InnoDB',
            'CREATE TABLE page_options (id varchar(32) PRIMARY KEY, app_category_id varchar(32), code varchar(40), name varchar(80), sort_order int, created_at datetime, updated_at datetime) ENGINE=InnoDB',
            'CREATE TABLE projects_pages (project_id varchar(32), page_option_id varchar(32), sort_order int, slug varchar(100), ui_schema json NULL, created_at datetime, updated_at datetime) ENGINE=InnoDB',
            'CREATE TABLE feature_options (id varchar(32) PRIMARY KEY, app_category_id varchar(32), code varchar(40), name varchar(80), sort_order int, created_at datetime, updated_at datetime) ENGINE=InnoDB',
            'CREATE TABLE project_features (project_id varchar(32), feature_option_id varchar(32), created_at datetime, updated_at datetime) ENGINE=InnoDB',
            'CREATE TABLE simulated_payment_orders (reference varchar(64) PRIMARY KEY, user_id varchar(32), request_id varchar(64) UNIQUE, plan_code varchar(20), amount int, duration_days int, billing_name varchar(100), billing_email varchar(100), method varchar(30), provider varchar(30) NULL, status varchar(20), expires_at datetime, resolved_at datetime NULL, created_at datetime, updated_at datetime) ENGINE=InnoDB',
        ];
        foreach ($tables as $sql) DB::statement($sql);
        // Kolom autentikasi dan riwayat generasi mengikuti kebutuhan controller.
        DB::statement('ALTER TABLE users ADD username varchar(180) NULL, ADD email varchar(255) NULL UNIQUE, ADD password varchar(255) NULL, ADD plan varchar(20) NULL, ADD verification_token_hash varchar(64) NULL, ADD verification_expires_at datetime NULL, ADD created_at datetime NULL, ADD updated_at datetime NULL');
        DB::statement('CREATE TABLE password_reset_tokens (email varchar(255) PRIMARY KEY, token varchar(255), created_at datetime NULL) ENGINE=InnoDB');
        DB::statement('ALTER TABLE generation_runs ADD provider varchar(50) NULL, ADD model varchar(100) NULL, ADD request_payload json NULL, ADD response_payload json NULL, ADD error_message text NULL, ADD finished_at datetime NULL, ADD updated_at datetime NULL');
        // Ikuti aturan penghapusan relasi proyek pada skema aplikasi.
        foreach ([
            'project_versions' => 'CASCADE',
            'projects_pages' => 'CASCADE',
            'project_features' => 'CASCADE',
            'project_palettes' => 'CASCADE',
            'generation_runs' => 'CASCADE',
            'exports' => 'RESTRICT',
            'activity_logs' => 'SET NULL',
        ] as $table => $rule) {
            DB::statement("ALTER TABLE $table ADD CONSTRAINT {$table}_project_test_fk FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE $rule");
        }
        foreach (['midtrans_qris_orders', 'midtrans_bank_orders', 'midtrans_wallet_orders'] as $table) {
            $provider = match ($table) {
                'midtrans_bank_orders' => ', bank varchar(8)',
                'midtrans_wallet_orders' => ', provider varchar(16)',
                default => '',
            };
            DB::statement("CREATE TABLE $table (reference varchar(64) PRIMARY KEY, user_id varchar(32), request_id varchar(64) NULL, billing_name varchar(100) NULL, billing_email varchar(100) NULL, amount int, currency char(3), status varchar(20), created_at datetime, updated_at datetime NULL, resolved_at datetime NULL, expires_at datetime, qr_url text NULL, redirect_url text NULL, va_number varchar(32) NULL $provider) ENGINE=InnoDB");
        }
        // Gunakan migrasi aplikasi untuk tabel AI dan relasi draft yang sedang diuji.
        foreach ([
            '2026_12_17_000000_add_multiple_draft_links_and_revision',
            '2026_12_23_000000_create_ai_request_usage_tables',
            '2026_12_23_000001_add_measurement_fields_to_ai_usage_events',
            '2026_12_23_000002_create_mockup_quota_reservations',
            '2026_12_28_000000_create_ai_budget_accounts',
        ] as $migration) {
            (require dirname(__DIR__, 2).'/database/migrations/'.$migration.'.php')->up();
        }
    }
}
