<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Notifications\ResetPassword;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Carbon\Carbon;

class PasswordResetLinkController extends Controller
{
    public function store(Request $request)
    {
        $request->validate([
            'email' => ['required', 'email'],
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user) {
            throw ValidationException::withMessages([
                'email' => ['Email tài khoản không tồn tại.'],
            ]);
        }

        // Kiểm tra token cũ còn hiệu lực không (1 phút)
        $oldToken = DB::table('password_reset_tokens')->where('email', $request->email)->first();
        if ($oldToken) {
            $createdAt = Carbon::parse($oldToken->created_at);
            if ($createdAt->addMinutes(1)->isFuture()) {
                throw ValidationException::withMessages([
                    'email' => ['Bạn vừa yêu cầu đặt lại mật khẩu, vui lòng kiểm tra email hoặc đợi 1 phút để gửi lại.'],
                ]);
            } else {
                // Hết hạn thì xóa token cũ
                DB::table('password_reset_tokens')->where('email', $request->email)->delete();
            }
        }

        // Tạo token thủ công
        $token = Str::random(64);
        // Lưu token mới với thời gian hiệu lực 1 phút
        DB::table('password_reset_tokens')->insert([
            'email' => $request->email,
            'token' => $token,
            'created_at' => now(),
        ]);

        // Gửi email thông báo
        $user->notify(new ResetPassword($token));

        return response()->json([
            'status' => 'success',
            'message' => 'Chúng tôi đã gửi email khôi phục mật khẩu!'
        ]);
    }
} 