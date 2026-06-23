<?php

require_once __DIR__ . '/vendor/autoload.php';

// Bootstrap Laravel
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\User;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Hash;

echo "=== TẠO TÀI KHOẢN ADMIN MỚI ===" . PHP_EOL . PHP_EOL;

// Nhập thông tin admin từ command line
echo "Nhập email admin: ";
$email = trim(fgets(STDIN));

if (empty($email) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo "Email không hợp lệ!" . PHP_EOL;
    exit(1);
}

// Kiểm tra email đã tồn tại chưa
$existingUser = User::where('email', $email)->first();
if ($existingUser) {
    echo "Email này đã tồn tại! Hiện tại có role: {$existingUser->role}" . PHP_EOL;
    echo "Bạn có muốn cập nhật thành admin không? (y/n): ";
    $confirm = trim(fgets(STDIN));
    
    if (strtolower($confirm) === 'y' || strtolower($confirm) === 'yes') {
        $existingUser->role = 'admin';
        $existingUser->save();
        echo "✅ Đã cập nhật user {$email} thành admin!" . PHP_EOL;
        exit(0);
    } else {
        echo "Hủy thao tác." . PHP_EOL;
        exit(0);
    }
}

echo "Nhập tên hiển thị: ";
$display_name = trim(fgets(STDIN));

if (empty($display_name)) {
    $display_name = 'Admin User';
}

echo "Nhập mật khẩu (để trống sẽ dùng 'admin123'): ";
$password = trim(fgets(STDIN));

if (empty($password)) {
    $password = 'admin123';
}

try {
    // Tạo user admin mới
    $user = User::create([
        'user_id' => Str::uuid(),
        'email' => $email,
        'password_hash' => Hash::make($password),
        'display_name' => $display_name,
        'role' => 'admin',
        'email_verified_at' => now(),
        'created_at' => now(),
        'updated_at' => now()
    ]);

    echo PHP_EOL . "✅ THÀNH CÔNG! Đã tạo tài khoản admin:" . PHP_EOL;
    echo "- Email: {$user->email}" . PHP_EOL;
    echo "- Tên: {$user->display_name}" . PHP_EOL;
    echo "- Role: {$user->role}" . PHP_EOL;
    echo "- User ID: {$user->user_id}" . PHP_EOL;
    echo "- Mật khẩu: {$password}" . PHP_EOL . PHP_EOL;
    
    echo "📋 THỐNG KÊ TÀI KHOẢN ADMIN:" . PHP_EOL;
    $adminCount = User::where('role', 'admin')->count();
    $adminUsers = User::where('role', 'admin')->get(['email', 'display_name', 'created_at']);
    
    echo "Tổng số admin: {$adminCount}" . PHP_EOL;
    echo "Danh sách admin:" . PHP_EOL;
    foreach ($adminUsers as $admin) {
        echo "  - {$admin->email} ({$admin->display_name}) - Tạo lúc: {$admin->created_at}" . PHP_EOL;
    }
    
} catch (\Exception $e) {
    echo "❌ LỖI: " . $e->getMessage() . PHP_EOL;
    exit(1);
}

echo PHP_EOL . "🎉 Hoàn tất! Bạn có thể đăng nhập với tài khoản admin vừa tạo." . PHP_EOL; 