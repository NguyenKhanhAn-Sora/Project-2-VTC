<?php

require_once __DIR__ . '/vendor/autoload.php';

// Bootstrap Laravel
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\User;
use Illuminate\Support\Facades\Hash;

echo "=== KIỂM TRA MẬT KHẨU ADMIN ===" . PHP_EOL . PHP_EOL;

$email = 'admin@yfitops.com';
$testPassword = 'admin123';

// Tìm user admin
$user = User::where('email', $email)->first();

if (!$user) {
    echo "❌ Không tìm thấy user với email: {$email}" . PHP_EOL;
    exit(1);
}

echo "✅ Tìm thấy user:" . PHP_EOL;
echo "- User ID: {$user->user_id}" . PHP_EOL;
echo "- Email: {$user->email}" . PHP_EOL;
echo "- Role: {$user->role}" . PHP_EOL;
echo "- Password Hash: " . substr($user->password_hash, 0, 30) . "..." . PHP_EOL;
echo "- Password Hash Length: " . strlen($user->password_hash) . PHP_EOL . PHP_EOL;

// Test password
echo "🔐 Kiểm tra mật khẩu:" . PHP_EOL;
echo "- Mật khẩu test: {$testPassword}" . PHP_EOL;

$isCorrect = Hash::check($testPassword, $user->password_hash);
echo "- Kết quả: " . ($isCorrect ? "✅ ĐÚNG" : "❌ SAI") . PHP_EOL . PHP_EOL;

if (!$isCorrect) {
    echo "🔧 Đang cập nhật lại mật khẩu..." . PHP_EOL;
    $user->password_hash = Hash::make($testPassword);
    $user->save();
    
    // Test lại
    $isCorrectAfterUpdate = Hash::check($testPassword, $user->password_hash);
    echo "- Kết quả sau khi cập nhật: " . ($isCorrectAfterUpdate ? "✅ ĐÚNG" : "❌ VẪN SAI") . PHP_EOL;
    
    if ($isCorrectAfterUpdate) {
        echo "✅ Đã sửa thành công! Bây giờ bạn có thể đăng nhập với:" . PHP_EOL;
        echo "Email: {$email}" . PHP_EOL;
        echo "Password: {$testPassword}" . PHP_EOL;
    }
} else {
    echo "✅ Mật khẩu đã đúng! Bạn có thể đăng nhập với:" . PHP_EOL;
    echo "Email: {$email}" . PHP_EOL;
    echo "Password: {$testPassword}" . PHP_EOL;
} 