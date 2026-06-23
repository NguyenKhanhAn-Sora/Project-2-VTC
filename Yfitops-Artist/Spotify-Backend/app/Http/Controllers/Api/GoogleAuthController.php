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
use Illuminate\Auth\Events\Registered;
use Illuminate\Support\Facades\Log;

class GoogleAuthController extends Controller
{
    /**
     * Chuyển hướng người dùng đến trang xác thực Google OAuth.
     *
     * @param \Illuminate\Http\Request $request
     * @return \Illuminate\Http\RedirectResponse
     */
    public function redirectToGoogle(Request $request)
    {
        try {
            // Lấy mode từ query parameter (login hoặc signup)
            $mode = $request->input('mode', 'login');
            
            // Lưu mode vào session để sử dụng trong callback
            session(['google_auth_mode' => $mode]);
            
            // Nếu request từ API, trả về URL
            if (request()->expectsJson()) {
                return response()->json([
                    'url' => Socialite::driver('google')->redirect()->getTargetUrl(),
                    'mode' => $mode
                ]);
            }
            
            // Nếu request từ web, redirect trực tiếp
            return Socialite::driver('google')->redirect();
        } catch (Exception $e) {
            Log::error('Lỗi chuyển hướng Google: ' . $e->getMessage());
            if (request()->expectsJson()) {
                return response()->json([
                    'error' => $e->getMessage()
                ], 500);
            }
            return redirect(config('app.frontend_url') . '/login?error=' . urlencode('Không thể kết nối với Google'));
        }
    }

    /**
     * Xử lý callback từ Google OAuth và đăng nhập/đăng ký người dùng.
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse|\Illuminate\Http\RedirectResponse
     */
    public function handleGoogleCallback(Request $request)
    {
        try {
            $googleUser = Socialite::driver('google')->user();
            
            // Lấy mode từ session
            $mode = session('google_auth_mode', 'login');
            
            // Log thông tin để debug
            Log::info('Google user info:', [
                'id' => $googleUser->getId(),
                'email' => $googleUser->getEmail(),
                'name' => $googleUser->getName(),
                'mode' => $mode
            ]);
            
            // Tìm kiếm người dùng trong cơ sở dữ liệu dựa trên email từ Google
            $user = User::where('email', $googleUser->getEmail())->first();
            
            // Nếu người dùng đã tồn tại nhưng không có google_id
            if ($user && empty($user->google_id)) {
                // Email đã tồn tại nhưng không phải tài khoản Google
                return redirect(config('app.frontend_url') . '/login?error=' . urlencode('Email này đã liên kết với 1 tài khoản khác.'));
            }
            
            $isNewUser = false;
            
            // Nếu người dùng không tồn tại, tạo tài khoản mới
            if (!$user) {
                $isNewUser = true;
                $user = User::create([
                    'email' => $googleUser->getEmail(),
                    'password_hash' => Hash::make(Str::random(16)), // Tạo mật khẩu ngẫu nhiên
                    'display_name' => $googleUser->getName() ?? 'User Google',
                    'google_id' => $googleUser->getId(),
                    'profile_image_url' => $googleUser->getAvatar(),
                    'account_type' => 'free',
                ]);
                
                // Đánh dấu email là đã xác thực ngay (vì đã xác thực qua Google)
                $user->markEmailAsVerified();
                
                // Ghi log và kích hoạt sự kiện đăng ký
                Log::info('Đã tạo tài khoản mới với Google', ['user_id' => $user->user_id, 'mode' => $mode]);
                event(new Registered($user));
            } else {
                // Người dùng đã tồn tại và có google_id, cập nhật thông tin nếu cần
                $user->update([
                    'google_id' => $googleUser->getId(),
                    'profile_image_url' => $googleUser->getAvatar() ?: $user->profile_image_url
                ]);
                
                Log::info('Đã cập nhật thông tin người dùng đăng nhập với Google', ['user_id' => $user->user_id, 'mode' => $mode]);
            }
            
            // Đăng nhập người dùng bằng Auth facade
            Auth::login($user);
            
            // Tạo token đăng nhập
            $token = $user->createToken('google-token')->plainTextToken;
            
            // Xác định redirect URL dựa trên mode
            $redirectPath = ($mode === 'signup' || $isNewUser) ? '/auth/google/callback?token=' : '/auth/google/callback?token=';
            
            // Chuyển hướng về frontend với token và thông tin người dùng mới nếu có
            $redirectUrl = config('app.frontend_url') . $redirectPath . $token;
            if ($isNewUser) {
                $redirectUrl .= '&newUser=1';
            }
            if ($mode === 'signup') {
                $redirectUrl .= '&signup=1';
            }
            
            return redirect($redirectUrl);
        } catch (Exception $e) {
            Log::error('Lỗi xử lý callback Google: ' . $e->getMessage());
            return redirect(config('app.frontend_url') . '/login?error=' . urlencode('Đăng nhập bằng Google thất bại: ' . $e->getMessage()));
        }
    }

    /**
     * Kiểm tra trạng thái kết nối Google Auth của người dùng.
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function checkGoogleStatus(Request $request)
    {
        try {
            $user = Auth::user();
            
            if (!$user) {
                return response()->json([
                    'status' => 'not_authenticated',
                    'message' => 'Người dùng chưa đăng nhập'
                ]);
            }
            
            return response()->json([
                'status' => 'success',
                'is_google_linked' => !empty($user->google_id),
                'email' => $user->email,
                'message' => !empty($user->google_id) 
                    ? 'Tài khoản đã liên kết với Google' 
                    : 'Tài khoản chưa liên kết với Google'
            ]);
        } catch (Exception $e) {
            Log::error('Lỗi kiểm tra trạng thái Google Auth: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Đã xảy ra lỗi khi kiểm tra trạng thái Google Auth'
            ], 500);
        }
    }
} 