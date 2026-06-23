<?php

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    // Cấu hình cho production với domain cụ thể
    'allowed_origins' => [
        'https://artist.yfitops.online',
        'https://api.artist.yfitops.online',
        // Thêm localhost cho development nếu cần
        // 'http://localhost:5173',
        // 'http://localhost:8000',
    ],

    'allowed_origins_patterns' => [],
    'allowed_methods' => ['*'],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,

    // Phải là true để hoạt động với credentials
    'supports_credentials' => true,
];