<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Auth;
use Illuminate\Auth\Events\Registered;
use Illuminate\Support\Facades\Notification;
use App\Notifications\VerifyEmail;
use Illuminate\Support\Facades\Log;

class AuthController extends Controller
{
    /**
     * Register a new user.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function register(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|string|email|max:100|unique:users',
            'password' => 'required|string|min:8',
            'display_name' => 'nullable|string|max:100',
            'date_of_birth' => 'nullable|date',
            'country' => 'nullable|string|max:2',
            'gender' => 'nullable|in:male,female,something else',
            'role' => 'nullable|in:user,artist,admin',
        ]);

        if ($validator->fails()) {
            return response()->json($validator->errors(), 422);
        }

        try {
            $user = User::create([
                'email' => $request->email,
                'password_hash' => Hash::make($request->password),
                'display_name' => $request->display_name,
                'date_of_birth' => $request->date_of_birth,
                'country' => $request->country,
                'gender' => $request->gender,
                'role' => $request->role ?? 'user',
                'account_type' => 'free',
            ]);

            // Bỏ qua việc gửi email xác thực tạm thời
            // $user->sendEmailVerificationNotification();
            
            // Đánh dấu email đã được xác thực để không cần xác thực email
            $user->markEmailAsVerified();

            $token = $user->createToken('auth_token')->plainTextToken;

            return response()->json([
                'status' => 'success',
                'access_token' => $token,
                'token_type' => 'Bearer',
                'user' => $user,
                'message' => 'Đăng ký thành công!'
            ], 201);
        } catch (\Exception $e) {
            // Log lỗi để debug
            Log::error('Lỗi đăng ký: ' . $e->getMessage());
            
            return response()->json([
                'status' => 'error',
                'message' => 'Đăng ký không thành công: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Authenticate a user and return a token.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function login(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'login' => 'required|string',
            'password' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json($validator->errors(), 422);
        }

        // Kiểm tra xem đầu vào là email hay không
        $loginField = 'email';
        
        // Lấy thông tin người dùng
        $user = User::where($loginField, $request->login)->first();
        
        if (!$user) {
            return response()->json(['message' => 'Không tìm thấy tài khoản với thông tin đăng nhập này'], 401);
        }
        
        // Xác thực thủ công 
        if (!Hash::check($request->password, $user->password_hash)) {
            Log::info('Mật khẩu không chính xác', [
                'input' => $request->password,
                'stored_hash' => $user->password_hash
            ]);
            return response()->json(['message' => 'Mật khẩu không chính xác'], 401);
        }
        
        // Thu hồi các token trước đó và tạo token mới
        $user->tokens()->delete();
        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'access_token' => $token,
            'token_type' => 'Bearer',
            'user' => $user
        ]);
    }

    /**
     * Resend email verification notification.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function resendVerificationEmail(Request $request)
    {
        if ($request->user()->hasVerifiedEmail()) {
            return response()->json(['message' => 'Email already verified.'], 400);
        }

        $request->user()->sendEmailVerificationNotification();

        return response()->json(['message' => 'Verification link sent!']);
    }

    /**
     * Verify user's email.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function verifyEmail(Request $request)
    {
        if (!$request->hasValidSignature()) {
            return response()->json(['message' => 'Invalid/Expired url provided.'], 401);
        }

        if ($request->user()->hasVerifiedEmail()) {
            return response()->json(['message' => 'Email already verified.'], 400);
        }

        $request->user()->markEmailAsVerified();

        return response()->json(['message' => 'Email verified successfully.']);
    }

    /**
     * Logout the user and revoke the token
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function logout(Request $request)
    {
        // Thu hồi token hiện tại
        $request->user()->currentAccessToken()->delete();
        
        return response()->json([
            'message' => 'Đăng xuất thành công'
        ]);
    }

    /**
     * Kiểm tra xem mật khẩu đã tồn tại trong hệ thống hay chưa
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function checkPassword(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'password' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json($validator->errors(), 422);
        }

        // Kiểm tra mật khẩu trong hệ thống
        $password = $request->password;
        $passwordExists = false;
        
        // Lấy tất cả người dùng để kiểm tra mật khẩu
        // LƯU Ý: Trong môi trường thực tế, cần cân nhắc về hiệu suất nếu có nhiều người dùng
        $users = User::all();
        foreach ($users as $user) {
            if (Hash::check($password, $user->password_hash)) {
                $passwordExists = true;
                break;
            }
        }
        
        return response()->json([
            'exists' => $passwordExists,
            'message' => $passwordExists ? 'Mật khẩu đã tồn tại trong hệ thống' : 'Mật khẩu có thể sử dụng'
        ]);
    }

    /**
     * Kiểm tra xem email đã tồn tại trong hệ thống hay chưa
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function checkEmail(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|string|email',
        ]);

        if ($validator->fails()) {
            return response()->json($validator->errors(), 422);
        }

        $emailExists = User::where('email', $request->email)->exists();
        
        return response()->json([
            'exists' => $emailExists,
            'message' => $emailExists ? 'Email đã tồn tại trong hệ thống' : 'Email có thể sử dụng'
        ]);
    }

    /**
     * Change user password
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function changePassword(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'user_id' => 'required|string|exists:users,user_id',
            'current_password' => 'required|string',
            'new_password' => 'required|string|min:8',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $user = User::where('user_id', $request->user_id)->first();

            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'User not found'
                ], 404);
            }

            // Verify current password
            if (!Hash::check($request->current_password, $user->password_hash)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Current password is incorrect'
                ], 400);
            }

            // Update password
            $user->password_hash = Hash::make($request->new_password);
            $user->updated_at = now();
            $user->save();

            return response()->json([
                'success' => true,
                'message' => 'Password updated successfully'
            ], 200);

        } catch (\Exception $e) {
            Log::error('Password change error: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Failed to update password'
            ], 500);
        }
    }

    /**
     * Kiểm tra trạng thái xác thực email
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function checkEmailVerificationStatus(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
        ]);

        if ($validator->fails()) {
            return response()->json($validator->errors(), 422);
        }

        $user = User::where('email', $request->email)->first();

        if (!$user) {
            return response()->json(['message' => 'Người dùng không tồn tại.'], 404);
        }

        return response()->json([
            'email_verified' => $user->hasVerifiedEmail(),
            'email_verified_at' => $user->email_verified_at,
            'message' => $user->hasVerifiedEmail() ? 'Email đã được xác thực.' : 'Email chưa được xác thực.'
        ]);
    }

    /**
     * Kiểm tra xem tên hiển thị đã tồn tại trong hệ thống hay chưa
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function checkDisplayName(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'display_name' => 'required|string|min:1',
        ]);

        if ($validator->fails()) {
            return response()->json($validator->errors(), 422);
        }

        $exists = User::where('display_name', $request->display_name)->exists();

        return response()->json([
            'exists' => $exists,
            'message' => $exists ? 'Tên hiển thị đã được sử dụng' : 'Tên hiển thị khả dụng'
        ]);
    }
}