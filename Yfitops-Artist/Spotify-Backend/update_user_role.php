<?php

require_once 'vendor/autoload.php';

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

// Bootstrap Laravel
$app = Application::configure(basePath: __DIR__)
    ->withRouting(
        web: __DIR__.'/routes/web.php',
        api: __DIR__.'/routes/api.php',
        commands: __DIR__.'/routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        //
    })
    ->withExceptions(function (Exceptions $exceptions) {
        //
    })->create();

$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

// Sử dụng DB facade
use Illuminate\Support\Facades\DB;

// Hiển thị tất cả users hiện có
echo "📋 Danh sách users hiện có:\n";
try {
    $users = DB::table('users')->select('user_id', 'email', 'role', 'display_name')->get();
    
    if ($users->isEmpty()) {
        echo "   Không có users nào trong database.\n";
    } else {
        foreach ($users as $u) {
            echo "   - Email: {$u->email}\n";
            echo "     Display Name: " . ($u->display_name ?: 'Chưa có') . "\n";
            echo "     Role: {$u->role}\n";
            echo "     User ID: {$u->user_id}\n\n";
        }
        
        // Cập nhật user đầu tiên thành admin nếu có
        $firstUser = $users->first();
        if ($firstUser) {
            DB::table('users')
                ->where('user_id', $firstUser->user_id)
                ->update(['role' => 'admin']);
                
            echo "✅ Đã cập nhật role của user {$firstUser->email} thành admin\n";
        }
    }
} catch (Exception $e) {
    echo "❌ Lỗi: " . $e->getMessage() . "\n";
} 