<?php

require_once __DIR__ . '/vendor/autoload.php';

// Bootstrap Laravel
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make(\Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\User;
use Laravel\Sanctum\PersonalAccessToken;

echo "=== KIỂM TRA TOKEN VÀ USER HIỆN TẠI ===" . PHP_EOL . PHP_EOL;

// Lấy tất cả tokens
$tokens = PersonalAccessToken::with('tokenable')->get();

echo "📋 Danh sách tokens:" . PHP_EOL;
foreach ($tokens as $token) {
    $user = $token->tokenable;
    if ($user) {
        echo "- Token: " . substr($token->token, 0, 20) . "..." . PHP_EOL;
        echo "  User: {$user->email} (Role: {$user->role})" . PHP_EOL;
        echo "  Created: {$token->created_at}" . PHP_EOL;
        echo "  Last used: " . ($token->last_used_at ?? 'Never') . PHP_EOL . PHP_EOL;
    }
}

// Lấy tất cả users admin
echo "👥 Danh sách admin users:" . PHP_EOL;
$adminUsers = User::where('role', 'admin')->get();
foreach ($adminUsers as $user) {
    echo "- {$user->email} (ID: {$user->user_id})" . PHP_EOL;
    echo "  Password hash: " . substr($user->password_hash, 0, 30) . "..." . PHP_EOL;
    echo "  Created: {$user->created_at}" . PHP_EOL . PHP_EOL;
} 