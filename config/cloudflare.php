<?php
// Mengatur koneksi Cloudflare.

return [
    'account_id' => env('CLOUDFLARE_ACCOUNT_ID'),
    'api_token' => env('CLOUDFLARE_API_TOKEN'),
    'workers_ai_model' => env('CLOUDFLARE_WORKERS_AI_MODEL', '@cf/google/gemma-4-26b-a4b-it'),
    'workers_ai_image_model' => env('CLOUDFLARE_WORKERS_AI_IMAGE_MODEL', '@cf/black-forest-labs/flux-1-schnell'),
];
