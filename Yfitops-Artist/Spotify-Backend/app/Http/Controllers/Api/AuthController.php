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
use Illuminate\Support\Facades\URL;
use Illuminate\Foundation\Auth\EmailVerificationRequest;
use Illuminate\Support\Str;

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
            'gender' => 'nullable|string|in:male,female,something else',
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
                'account_type' => 'free',
            ]);

            // Gửi email xác thực ngay sau khi đăng ký
            event(new Registered($user));

            return response()->json([
                'status' => 'success',
                'user' => [
                    'id' => $user->id,
                    'email' => $user->email,
                    'display_name' => $user->display_name,
                    'email_verified_at' => $user->email_verified_at
                ],
                'message' => 'Đăng ký thành công! Vui lòng kiểm tra email của bạn để xác thực tài khoản.',
                'email_verification_required' => true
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
        $tokenName = 'user_' . $user->id . '_' . now()->timestamp;
        $token = $user->createToken($tokenName)->plainTextToken;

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
            return response()->json(['message' => 'Email đã được xác thực.'], 400);
        }

        $request->user()->sendEmailVerificationNotification();

        return response()->json(['message' => 'Đã gửi lại email xác thực!']);
    }

    /**
     * Verify user's email using API.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\JsonResponse|\Illuminate\Http\RedirectResponse
     */
    public function verifyEmail(Request $request)
    {
        try {
            // Tìm người dùng bằng ID
            $user = User::find($request->route('id'));
            
            if (!$user) {
                return redirect(config('app.frontend_url') . '/login?error=' . urlencode('Người dùng không tồn tại.'));
            }
            
            // Kiểm tra chữ ký URL
            if (!URL::hasValidSignature($request)) {
                return redirect(config('app.frontend_url') . '/login?error=' . urlencode('URL xác thực không hợp lệ hoặc đã hết hạn.'));
            }

            // Kiểm tra xem email đã được xác thực chưa
            if ($user->hasVerifiedEmail()) {
                // Nếu đã xác thực rồi, tạo token và chuyển về trang artists.Yfitops/home
                $user->tokens()->delete();
                $tokenName = 'user_' . $user->id . '_' . now()->timestamp;
                $token = $user->createToken($tokenName)->plainTextToken;
                
                return redirect(config('app.frontend_url') . '/artists.Yfitops/home?token=' . $token . '&verified=already');
            }

            // Đánh dấu email là đã xác thực
            $user->markEmailAsVerified();
            
            // Tạo token cho user sau khi xác thực thành công
            $user->tokens()->delete();
            $tokenName = 'user_' . $user->id . '_' . now()->timestamp;
            $token = $user->createToken($tokenName)->plainTextToken;
            
            // Chuyển hướng về trang artists.Yfitops/home với token
            return redirect(config('app.frontend_url') . '/artists.Yfitops/home?token=' . $token . '&verified=success');
        } catch (\Exception $e) {
            Log::error('Lỗi xác thực email: ' . $e->getMessage());
            return redirect(config('app.frontend_url') . '/login?error=' . urlencode('Có lỗi xảy ra khi xác thực email.'));
        }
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
     * Kiểm tra trạng thái xác thực email của người dùng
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
     * Kiểm tra email đã tồn tại trong hệ thống hay chưa
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function checkEmail(Request $request)
    {
        $email = $request->query('email');
        $exists = User::where('email', $email)->exists();
        return response()->json([
            'exists' => $exists,
            'message' => $exists ? 'Email này đã được liên kết với 1 tài khoản khác.' : 'Email này có thể sử dụng.'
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

    /**
     * Lấy thông tin nghệ sĩ của user hiện tại
     * 
     * @return \Illuminate\Http\JsonResponse
     */
    public function getCurrentArtistInfo()
    {
        try {
            // Lấy thông tin user đang đăng nhập
            $user = Auth::user();
            
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Bạn cần đăng nhập để xem thông tin nghệ sĩ'
                ], 401);
            }
            
            // Kiểm tra xem user có phải là nghệ sĩ không
            if ($user->role !== 'artist') {
                return response()->json([
                    'success' => false,
                    'message' => 'Tài khoản của bạn không phải là nghệ sĩ',
                    'isArtist' => false
                ]);
            }
            
            // Log thông tin để debug
            Log::info('Đang lấy thông tin nghệ sĩ', [
                'user_id' => $user->user_id,
                'user_role' => $user->role
            ]);
            
            // Lấy thông tin nghệ sĩ từ bảng artists
            $artist = \App\Models\Artist::where('user_id', $user->user_id)->first();
            
            // Nếu không tìm thấy thông tin nghệ sĩ, kiểm tra từ đơn đăng ký
            if (!$artist) {
                $application = \App\Models\ArtistApplication::where('user_id', $user->user_id)
                    ->where('status', 'approved')
                    ->first();
                    
                if ($application) {
                    // Nếu đã có đơn đăng ký được duyệt nhưng chưa có hồ sơ nghệ sĩ, tạo mới
                    $artist = new \App\Models\Artist();
                    $artist->artist_id = $application->artist_id ?? Str::uuid();
                    $artist->name = $application->stage_name ?: $application->full_name;
                    $artist->bio = 'New artist on Spotify';
                    $artist->verified = true;
                    $artist->profile_image_url = $user->profile_image_url;
                    $artist->user_id = $user->user_id;
                    $artist->save();
                    
                    // Cập nhật artist_id vào application nếu chưa có
                    if (!$application->artist_id) {
                        $application->artist_id = $artist->artist_id;
                        $application->save();
                    }
                    
                    Log::info('Đã tạo hồ sơ nghệ sĩ mới', [
                        'artist_id' => $artist->artist_id,
                        'artist_name' => $artist->name
                    ]);
                } else {
                    return response()->json([
                        'success' => false,
                        'message' => 'Không tìm thấy thông tin nghệ sĩ',
                        'isArtist' => true,
                        'needsSetup' => true
                    ]);
                }
            }
            
            // Lấy thông tin đơn đăng ký được phê duyệt gần nhất
            $application = \App\Models\ArtistApplication::where('user_id', $user->user_id)
                ->where('status', 'approved')
                ->where('artist_id', $artist->artist_id)
                ->latest()
                ->first();
            
            // Trả về thông tin nghệ sĩ
            return response()->json([
                'success' => true,
                'isArtist' => true,
                'artist' => [
                    'artist_id' => $artist->artist_id,
                    'name' => $artist->name,
                    'bio' => $artist->bio,
                    'verified' => $artist->verified,
                    'profile_image_url' => $artist->profile_image_url,
                    'header_image_url' => $artist->header_image_url,
                    'user_id' => $artist->user_id
                ],
                'artist_profile_url' => $application ? $application->artist_profile_url : null
            ]);
            
        } catch (\Exception $e) {
            Log::error('Lỗi khi lấy thông tin nghệ sĩ', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Đã xảy ra lỗi khi lấy thông tin nghệ sĩ: ' . $e->getMessage()
            ], 500);
        }
    }
} 