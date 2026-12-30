<?php
// Mengatur sumber gambar desain.

$fallbacks = [
    'coffee' => ['coffee'],
    'fashion' => ['fashion'],
    'fashion-detail' => ['fashion'],
    'travel' => ['travel'],
    'travel-coast' => ['travel'],
    'restaurant' => ['restaurant'],
    'restaurant-table' => ['restaurant'],
    'food' => ['food', 'coffee'],
    'commerce' => ['commerce', 'fashion'],
    'education' => ['education'],
    'wellness' => ['wellness'],
    'portfolio' => ['portfolio'],
    'content' => ['content'],
];

return [
    'search_enabled' => env('OPENVERSE_SEARCH_ENABLED', true),
    'client_id' => env('OPENVERSE_CLIENT_ID'),
    'client_secret' => env('OPENVERSE_CLIENT_SECRET'),
    'cache_store' => env('OPENVERSE_CACHE_STORE', 'file'),
    'cache_seconds' => 86400,
    'failure_cache_seconds' => 300,
    // Conservative local limits; provider limits still apply.
    'requests_per_minute' => 12,
    'requests_per_day' => 120,
    'max_bytes' => 8_000_000,
    // Only add assets with documented permission and attribution here.
    'local_assets' => array_map(static fn (string $name, array $categories): array => [
        'path' => 'assets/licensed-images/'.$name.'.svg',
        'categories' => $categories,
        'creator' => 'UIGenesis',
        'license' => 'Original UIGenesis illustration',
    ], array_keys($fallbacks), array_values($fallbacks)),
];
