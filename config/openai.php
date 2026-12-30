<?php
// Mengatur koneksi OpenAI.

return [
    'api_key' => env('OPENAI_API_KEY'),
    'mockup_model' => env('OPENAI_MOCKUP_MODEL', 'gpt-6.1-terra'),
    'image_model' => env('OPENAI_IMAGE_MODEL', 'gpt-image-2.6-flare'),
    'image_size' => env('OPENAI_IMAGE_SIZE', '1024x1024'),
    'image_quality' => env('OPENAI_IMAGE_QUALITY', 'low'),
];
