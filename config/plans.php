<?php
// Mengatur kebijakan paket UIGenesis.

return [
    'free' => [
        'price' => 0, 'duration_days' => null, 'generations' => 5, 'max_pages' => 3,
        'daily' => ['element_edit' => 10, 'section_edit' => 4, 'palette' => 5],
        'exports' => ['html', 'laravel'],
    ],
    'pro' => [
        'price' => 49000, 'duration_days' => 30, 'generations' => 15, 'max_pages' => 5,
        'daily' => ['element_edit' => 30, 'section_edit' => 12, 'palette' => 15],
        'exports' => ['html', 'laravel', 'react', 'next'],
    ],
];
