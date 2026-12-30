<?php
// Mengatur pilihan provider dan sumber gambar AI.

return [
    // Paid image generation requires both explicit configuration and an explicit request.
    'legacy_image_generation_enabled' => env('AI_LEGACY_IMAGE_GENERATION_ENABLED', false),
    'mockup_image_source' => env('MOCKUP_IMAGE_SOURCE', 'openverse'),
    'mockup_text_provider' => env('MOCKUP_TEXT_PROVIDER', 'cloudflare'),
    'mockup_image_provider' => env('MOCKUP_IMAGE_PROVIDER', 'cloudflare'),
    // Optional verified USD rates per million tokens, keyed by provider then exact model.
    // Leave empty when a tariff is unavailable. No cost is inferred.
    'tariffs' => [],
    // Planning estimates only. These values do not deduct credits or define a subscription policy.
    'credit_estimates' => ['mockup_base' => 5, 'additional_page' => 2, 'page_regenerate' => 3,
        'element_edit' => 1, 'section_edit' => 3, 'palette' => 1],
];
