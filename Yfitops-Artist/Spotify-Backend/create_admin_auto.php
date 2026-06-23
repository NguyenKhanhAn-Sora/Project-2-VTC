<?php

require_once __DIR__ . '/vendor/autoload.php';

// Bootstrap Laravel
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\Admin;
use App\Models\User;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Hash;

echo "=== TẠO TÀI KHOẢN ADMIN TỰ ĐỘNG ===" . PHP_EOL . PHP_EOL;

// Thông tin admin mặc định
$email = 'admin@yfitops.com';
$username = 'admin';
$display_name = 'Admin User';
$password = 'admin123';

// Kiểm tra email đã tồn tại trong bảng admin chưa
$existingAdmin = Admin::where('email', $email)->first();
$existingUser = User::where('email', $email)->first();

if ($existingAdmin) {
    echo "Email {$email} đã tồn tại trong bảng admin!" . PHP_EOL;
    echo "Admin ID: {$existingAdmin->admin_id}" . PHP_EOL;
    
    // Kiểm tra và cập nhật user nếu cần
    if ($existingUser && $existingUser->role !== 'admin') {
        $existingUser->role = 'admin';
        $existingUser->save();
        echo "✅ Đã cập nhật user thành admin!" . PHP_EOL;
    }
    
    echo PHP_EOL . "📋 THỐNG KÊ TÀI KHOẢN ADMIN:" . PHP_EOL;
    $adminCount = Admin::count();
    $adminUsers = Admin::get(['admin_id', 'username', 'email', 'display_name', 'created_at']);
    
    echo "Tổng số admin trong bảng admin: {$adminCount}" . PHP_EOL;
    echo "Danh sách admin:" . PHP_EOL;
    foreach ($adminUsers as $admin) {
        echo "  - {$admin->email} ({$admin->display_name}) - Username: {$admin->username} - Tạo lúc: {$admin->created_at}" . PHP_EOL;
    }
    
    $userAdminCount = User::where('role', 'admin')->count();
    echo PHP_EOL . "Tổng số user admin trong bảng users: {$userAdminCount}" . PHP_EOL;
    
    exit(0);
}

// Kiểm tra username đã tồn tại chưa
$existingUsername = Admin::where('username', $username)->first();
if ($existingUsername) {
    $username = 'admin_' . time(); // Tạo username unique
    echo "Username admin đã tồn tại, sử dụng: {$username}" . PHP_EOL;
}

try {
    // Tạo admin mới trong bảng admin
    $admin = Admin::create([
        'admin_id' => Str::uuid(),
        'username' => $username,
        'email' => $email,
        'password_hash' => Hash::make($password),
        'display_name' => $display_name,
        'role' => 'superadmin',
        'created_at' => now(),
        'updated_at' => now()
    ]);

    echo "✅ THÀNH CÔNG! Đã tạo tài khoản admin trong bảng admin:" . PHP_EOL;
    echo "- Admin ID: {$admin->admin_id}" . PHP_EOL;
    echo "- Username: {$admin->username}" . PHP_EOL;
    echo "- Email: {$admin->email}" . PHP_EOL;
    echo "- Tên: {$admin->display_name}" . PHP_EOL;
    echo "- Role: {$admin->role}" . PHP_EOL;
    echo "- Mật khẩu: {$password}" . PHP_EOL . PHP_EOL;
    
    // Tạo hoặc cập nhật user admin trong bảng users
    if ($existingUser) {
        // Cập nhật user hiện tại thành admin
        $existingUser->role = 'admin';
        $existingUser->password_hash = Hash::make($password);
        $existingUser->save();
        
        echo "✅ Đã cập nhật user hiện tại thành admin trong bảng users:" . PHP_EOL;
        echo "- User ID: {$existingUser->user_id}" . PHP_EOL;
        echo "- Role: {$existingUser->role}" . PHP_EOL . PHP_EOL;
    } else {
        // Tạo user admin mới
        $userAdmin = User::create([
            'user_id' => Str::uuid(),
            'email' => $email,
            'password_hash' => Hash::make($password),
            'display_name' => $display_name,
            'role' => 'admin',
            'email_verified_at' => now(),
            'created_at' => now(),
            'updated_at' => now()
        ]);
        
        echo "✅ Đã tạo user admin mới trong bảng users:" . PHP_EOL;
        echo "- User ID: {$userAdmin->user_id}" . PHP_EOL;
        echo "- Role: {$userAdmin->role}" . PHP_EOL . PHP_EOL;
    }
    
    echo "📋 THỐNG KÊ TÀI KHOẢN ADMIN:" . PHP_EOL;
    $adminCount = Admin::count();
    $adminUsers = Admin::get(['admin_id', 'username', 'email', 'display_name', 'created_at']);
    
    echo "Tổng số admin trong bảng admin: {$adminCount}" . PHP_EOL;
    echo "Danh sách admin:" . PHP_EOL;
    foreach ($adminUsers as $admin) {
        echo "  - {$admin->email} ({$admin->display_name}) - Username: {$admin->username} - Tạo lúc: {$admin->created_at}" . PHP_EOL;
    }
    
    $userAdminCount = User::where('role', 'admin')->count();
    echo PHP_EOL . "Tổng số user admin trong bảng users: {$userAdminCount}" . PHP_EOL;
    
} catch (\Exception $e) {
    echo "❌ LỖI: " . $e->getMessage() . PHP_EOL;
    exit(1);
}

echo PHP_EOL . "🎉 Hoàn tất! Bạn có thể đăng nhập với:" . PHP_EOL;
echo "Email: admin@yfitops.com" . PHP_EOL;
echo "Password: admin123" . PHP_EOL; 