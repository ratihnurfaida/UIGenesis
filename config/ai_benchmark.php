<?php
// Mengatur tarif dan batas pengukuran AI.

// Standard USD rates per million tokens. Verify again before a paid run.
return [
    'openai_text' => ['model' => 'gpt-6.1-terra',
    'input' => 1.0,
    'guard_input' => 1.25,
    'cached_input' => 0.05,
    'output' => 5.0,
        'source' => 'https://developers.openai.com/api/docs/models/gpt-6.1-terra'],
    'openai_image' => ['model' => 'gpt-image-2.6-flare', 'text_input' => 5.0, 'image_input' => 8.0,
        'image_output' => 30.0, 'source' => 'https://developers.openai.com/api/docs/models/gpt-image-2.6-flare'],
    'cloudflare_text' => ['model' => '@cf/google/gemma-4-26b-a4b-it', 'input' => 0.10, 'output' => 0.30,
        'source' => 'https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/'],
];
