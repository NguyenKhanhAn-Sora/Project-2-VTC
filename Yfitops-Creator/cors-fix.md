# Khắc phục lỗi CORS khi sử dụng Laravel Sanctum

Lỗi CORS xuất hiện vì:

1. React đang chạy ở `http://localhost:5173`
2. Laravel đang chạy ở `http://localhost:8000`
3. Cấu hình CORS hiện tại không đúng khi sử dụng `withCredentials: true`

## Bước 1: Sửa cấu hình CORS trong Laravel

Mở file `config/cors.php` trong project Laravel và sửa lại:

```php
<?php

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    // Thay đổi từ '*' sang origin cụ thể
    'allowed_origins' => ['http://localhost:5173'],

    'allowed_origins_patterns' => [],
    'allowed_methods' => ['*'],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,

    // Phải là true để hoạt động với credentials
    'supports_credentials' => true,
];
```

## Bước 2: Cấu hình Sanctum

Kiểm tra file `config/sanctum.php`:

```php
'stateful' => explode(',', env('SANCTUM_STATEFUL_DOMAINS', sprintf(
    '%s%s',
    'localhost,localhost:5173,127.0.0.1,127.0.0.1:5173,::1',
    env('APP_URL') ? ','.parse_url(env('APP_URL'), PHP_URL_HOST) : ''
))),
```

## Bước 3: Thêm domain vào .env trong Laravel

Thêm dòng này vào file `.env` trong Laravel:

```
SANCTUM_STATEFUL_DOMAINS=localhost:5173
SESSION_DOMAIN=localhost
```

## Bước 4: Khởi động lại server Laravel

```bash
php artisan config:cache
php artisan route:cache
php artisan serve
```

## Bước 5: Kiểm tra lại

Nếu vẫn có vấn đề, thử cấu hình middleware trong `app/Http/Kernel.php`:

1. Thêm middleware sau vào mảng `api`:

```php
\Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful::class,
```

2. Đảm bảo middleware CORS được áp dụng trước middleware xác thực.

## Đổi phương pháp xác thực (nếu cần)

Nếu vẫn gặp vấn đề, bạn có thể đổi sang phương pháp Token API đơn giản hơn:

```php
// Trong AuthController (Laravel)
public function login(Request $request)
{
    // Xác thực
    if (Auth::attempt($request->only('login', 'password'))) {
        $user = Auth::user();
        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'user' => $user,
            'token' => $token
        ]);
    }

    return response()->json(['message' => 'Email hoặc mật khẩu không đúng'], 401);
}

// Trong file api.js (React)
api.interceptors.request.use(
    async (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers['Authorization'] = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);
```
