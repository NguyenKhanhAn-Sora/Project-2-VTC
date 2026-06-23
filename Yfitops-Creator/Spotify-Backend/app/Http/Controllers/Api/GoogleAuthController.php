<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;

class GoogleAuthController extends Controller
{
    /**
     * Chuyển hướng người dùng đến trang xác thực Google OAuth.
     *
     * @return \Illuminate\Http\RedirectResponse
     */
    public function redirectToGoogle()
    {
        // Nếu request từ API, trả về URL
        if (request()->expectsJson()) {
            return response()->json([
                'url' => Socialite::driver('google')->redirect()->getTargetUrl()
            ]);
        }
        
        // Nếu request từ web, redirect trực tiếp
        return Socialite::driver('google')->redirect();
    }

    /**
     * Xử lý callback từ Google OAuth và đăng nhập người dùng.
     *
     * @return \Illuminate\Http\JsonResponse|\Illuminate\Http\RedirectResponse
     */
    public function handleGoogleCallback()
    {
        try {
            $googleUser = Socialite::driver('google')->user();
            
            // Tìm kiếm người dùng trong cơ sở dữ liệu dựa trên email từ Google
            $user = User::where('email', $googleUser->getEmail())->first();
            
            // Nếu người dùng không tồn tại, tạo tài khoản mới
            if (!$user) {
                $user = User::create([
                    'email' => $googleUser->getEmail(),
                    'password_hash' => Hash::make(Str::random(16)), // Tạo mật khẩu ngẫu nhiên
                    'display_name' => $googleUser->getName(),
                    'google_id' => $googleUser->getId(),
                    'profile_image_url' => $googleUser->getAvatar(),
                    'account_type' => 'free',
                ]);
            } else {
                // Cập nhật thông tin Google ID nếu user đã tồn tại nhưng chưa liên kết với Google
                if (empty($user->google_id)) {
                    $user->update([
                        'google_id' => $googleUser->getId(),
                        'profile_image_url' => $googleUser->getAvatar()
                    ]);
                }
            }
            
            // Đăng nhập người dùng bằng Auth facade
            Auth::login($user);
            
            // Tạo token đăng nhập
            $token = $user->createToken('google-token')->plainTextToken;
            
            // Chuyển hướng về frontend với token
            return redirect(config('app.frontend_url') . '/auth/google/callback?token=' . $token);
        } catch (Exception $e) {
            return redirect(config('app.frontend_url') . '/login?error=' . $e->getMessage());
        }
    }
} 