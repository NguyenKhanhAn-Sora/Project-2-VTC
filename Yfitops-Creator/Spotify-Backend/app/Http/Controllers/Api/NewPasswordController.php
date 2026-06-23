<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Illuminate\Validation\ValidationException;
use Carbon\Carbon;

class NewPasswordController extends Controller
{
    public function store(Request $request)
    {
        $request->validate([
            'token' => ['required'],
            'password' => ['required', 'confirmed', PasswordRule::min(8)
                ->letters()
                ->mixedCase()
                ->numbers()
                ->symbols()
                ->uncompromised()],
        ]);

        // Lấy email từ token
        $tokenData = \DB::table('password_reset_tokens')
            ->where('token', $request->token)
            ->first();

        if (!$tokenData) {
            throw ValidationException::withMessages([
                'token' => ['Mã khôi phục mật khẩu không hợp lệ hoặc đã hết hạn.'],
            ]);
        }

        // Kiểm tra thời gian hết hạn (1 phút)
        $createdAt = Carbon::parse($tokenData->created_at);
        if ($createdAt->addMinutes(1)->isPast()) {
            \DB::table('password_reset_tokens')->where('token', $request->token)->delete();
            return response()->json([
                'status' => false,
                'message' => 'Link đặt lại mật khẩu đã hết hạn, vui lòng gửi lại yêu cầu.'
            ], 400);
        }

        $email = $tokenData->email;
        $user = \App\Models\User::where('email', $email)->first();

        if (!$user) {
            throw ValidationException::withMessages([
                'email' => ['Không tìm thấy người dùng với địa chỉ email này.'],
            ]);
        }

        // Kiểm tra mật khẩu đã tồn tại trong hệ thống chưa
        $allUsers = \App\Models\User::all();
        foreach ($allUsers as $u) {
            if (Hash::check($request->password, $u->password_hash)) {
                throw ValidationException::withMessages([
                    'password' => ['Mật khẩu đã tồn tại trong hệ thống.'],
                ]);
            }
        }

        $user->forceFill([
            'password_hash' => Hash::make($request->password),
        ])->save();

        // Xóa token đã sử dụng để không thể dùng lại link reset password lần thứ 2
        \DB::table('password_reset_tokens')->where('token', $request->token)->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Mật khẩu của bạn đã được đổi thành công!'
        ]);
    }
} 