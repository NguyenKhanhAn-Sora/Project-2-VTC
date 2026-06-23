<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Carbon\Carbon;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\PasswordResetLinkController;
use App\Http\Controllers\Api\NewPasswordController;
use App\Http\Controllers\Api\GoogleAuthController;
use App\Http\Controllers\Api\TrackController;
use App\Http\Controllers\Api\ImageController;
use App\Http\Controllers\Api\MusicController;
use App\Http\Controllers\Api\ArtistApplicationController;
use App\Http\Controllers\Api\PlaylistArtistController;
use App\Http\Controllers\API\AlbumController;
use App\Http\Controllers\Api\ContentModerationController;
use App\Http\Controllers\Api\TrackReportController;
use App\Http\Controllers\Api\AudienceController;
use App\Http\Controllers\Api\ArtistDashboardController;
use App\Http\Controllers\Api\ArtistController;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Auth;


/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "api" middleware group. Make something great!
|
*/

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', function (Request $request) {
        return $request->user();
    });
    
    // Đăng xuất và thu hồi token hiện tại
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    
    // Gửi lại email xác thực
    Route::post('/email/verification-notification', [AuthController::class, 'resendVerificationEmail'])
        ->name('verification.send');
        
    // API lấy thông tin nghệ sĩ của user hiện tại
    Route::get('/user/artist-info', [TrackController::class, 'getUserArtistInfo']);
    
    // API lấy tracks của nghệ sĩ
    Route::get('/artist/tracks', [TrackController::class, 'getArtistTracks']);
    
    // API lấy albums của nghệ sĩ
    Route::get('/artist/albums', [TrackController::class, 'getArtistAlbums']);
    
    // API lấy playlists của nghệ sĩ - Sử dụng TrackController chỉ để tương thích ngược
    Route::get('/artist/playlists', [TrackController::class, 'getArtistPlaylists']);
    
    // API lấy analytics của nghệ sĩ cho Dashboard (endpoint mới)
    Route::get('/artist/dashboard/analytics', [ArtistDashboardController::class, 'getArtistDashboardAnalytics']);
    
    // API lấy real-time listeners của nghệ sĩ
    Route::get('/artist/dashboard/real-time-listeners', [ArtistDashboardController::class, 'getRealTimeListeners']);
    
    // API cập nhật thông tin profile của nghệ sĩ
    Route::post('/artist/profile/update', [ArtistDashboardController::class, 'updateArtistProfile']);
    
    // API cập nhật chỉ bio của nghệ sĩ
    Route::post('/artist/bio/update', [ArtistDashboardController::class, 'updateArtistBio']);
    
    // API lấy analytics của nghệ sĩ (giữ lại để tương thích)
    Route::get('/artist/analytics', [TrackController::class, 'getArtistAnalytics']);
    
    // Notifications - API thông báo cho nghệ sĩ
    Route::get('/artist/notifications', [TrackReportController::class, 'getArtistNotifications']);
Route::get('/artist/notifications/debug', [TrackReportController::class, 'debugNotifications']);
Route::post('/artist/notifications/create-test', [TrackReportController::class, 'createTestData']);
Route::post('/artist/notifications/mark-read', [TrackReportController::class, 'markNotificationAsRead']);

    // Audience Analytics - API thống kê audience cho nghệ sĩ  
    Route::get('/artist/audience/stats', [AudienceController::class, 'getAudienceStats']);
});

// TEMPORARY: Audience API without auth for testing
Route::get('/artist/audience/stats/test', [AudienceController::class, 'getAudienceStats']);

// TEMPORARY: Real-time listeners API without auth for testing
Route::get('/artist/dashboard/real-time-listeners/test', [ArtistDashboardController::class, 'getRealTimeListenersTest']);

// Auth routes
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/check-password', [AuthController::class, 'checkPassword']);
    Route::get('/check-email', [AuthController::class, 'checkEmail']);
    Route::post('/check-display-name', [AuthController::class, 'checkDisplayName']);
    
    // Email verification status
    Route::post('/check-email-verification', [AuthController::class, 'checkEmailVerificationStatus']);
    
    // Google Login Routes
    Route::get('/google', [GoogleAuthController::class, 'redirectToGoogle']);
    Route::get('/google/callback', [GoogleAuthController::class, 'handleGoogleCallback']);
    
    // Email verification routes
    Route::get('/verify-email/{id}/{hash}', [AuthController::class, 'verifyEmail'])
        ->middleware(['signed'])
        ->name('verification.verify');
    
    // Đăng xuất yêu cầu xác thực
    Route::middleware('auth:sanctum')->post('/logout', [AuthController::class, 'logout']);
    
    // Lấy thông tin nghệ sĩ của user hiện tại
    Route::middleware('auth:sanctum')->get('/artist-info', [AuthController::class, 'getCurrentArtistInfo']);
});

// Giữ lại các route cũ để đảm bảo tính tương thích
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::post('/check-password', [AuthController::class, 'checkPassword']);
Route::get('/check-email', [AuthController::class, 'checkEmail']);
Route::post('/check-display-name', [AuthController::class, 'checkDisplayName']);
Route::post('/check-email-verification', [AuthController::class, 'checkEmailVerificationStatus']);

Route::post('/forgot-password', [PasswordResetLinkController::class, 'store'])
    ->middleware('guest')
    ->name('password.email');

Route::get('/reset-password/{token}', function ($token) {
    return response()->json([
        'token' => $token
    ]);
})->middleware('guest')->name('password.reset');

Route::post('/reset-password', [NewPasswordController::class, 'store'])
    ->name('password.update');

// Upload track
Route::post('/upload-song', [TrackController::class, 'upload'])->middleware('auth:sanctum');

// Music routes
Route::get('/songs', [MusicController::class, 'getSongs']);
Route::get('/songs/{id}', [MusicController::class, 'getSongDetails']);

// API endpoints sử dụng MusicController thay vì SpotifyController
Route::get('/artist-interviews', [MusicController::class, 'getArtistTracks']);
Route::get('/search-artist-content', [MusicController::class, 'searchContent']);

// Artist Applications
Route::middleware('auth:sanctum')->group(function () {
    // --- User routes ---
    // Đăng ký trở thành nghệ sĩ
    Route::post('/artist-applications', [App\Http\Controllers\Api\ArtistApplicationController::class, 'store']);
    
    // Lấy danh sách đơn đăng ký của user hiện tại
    Route::get('/user/artist-applications', [App\Http\Controllers\Api\ArtistApplicationController::class, 'getUserApplications']);
    
    // Xác thực URL nghệ sĩ
    Route::post('/verify-artist-url', [App\Http\Controllers\Api\ArtistApplicationController::class, 'verifyArtistUrl']);
    
    // Upload file demo audio
    Route::post('/upload-demo-audio', [App\Http\Controllers\Api\ArtistApplicationController::class, 'uploadDemo']);
    
    // Kiểm tra tính khả dụng của tên nghệ sĩ
    Route::post('/artist-applications/check-name', [App\Http\Controllers\Api\ArtistApplicationController::class, 'checkNameAvailability']);
    
    // Kiểm tra tính khả dụng của email
    Route::post('/artist-applications/check-email', [App\Http\Controllers\Api\ArtistApplicationController::class, 'checkEmailAvailability']);
    
    // Endpoint để tải file âm nhạc
    Route::get('/artist-applications/music/{filename}', [App\Http\Controllers\Api\ArtistApplicationController::class, 'getMusic']);
    
    // --- Admin routes --- (tạm thời bỏ middleware để test)
    // Route::middleware('role:admin')->group(function () {
        // Danh sách đơn đăng ký - Hỗ trợ cả GET và POST
        Route::get('/admin/artist-applications', [App\Http\Controllers\Api\ArtistApplicationController::class, 'index']);
        Route::post('/admin/artist-applications', [App\Http\Controllers\Api\ArtistApplicationController::class, 'index']);
        
        // Chi tiết đơn đăng ký
        Route::get('/admin/artist-applications/{id}', [App\Http\Controllers\Api\ArtistApplicationController::class, 'show']);
        
        // Cập nhật trạng thái đơn đăng ký (duyệt hoặc từ chối)
        Route::patch('/admin/artist-applications/{id}/status', [App\Http\Controllers\Api\ArtistApplicationController::class, 'updateStatus']);
        Route::post('/admin/artist-applications/{id}/status', [App\Http\Controllers\Api\ArtistApplicationController::class, 'updateStatus']);
        
        // Thống kê đơn đăng ký
        Route::get('/admin/artist-applications/stats', [App\Http\Controllers\Api\ArtistApplicationController::class, 'getStats']);
        
        // Lịch sử xét duyệt đơn đăng ký
        Route::get('/admin/approval-history', [App\Http\Controllers\Api\ArtistApplicationController::class, 'getApprovalHistory']);
        
        // Danh sách tất cả nghệ sĩ
        Route::get('/admin/artists', [App\Http\Controllers\Api\ArtistApplicationController::class, 'getAllArtists']);
        
        // Endpoint để test (giữ lại tạm thời cho việc debug)
        Route::get('/test/artist-applications', function() {
            return response()->json([
                'total_applications' => \App\Models\ArtistApplication::count(),
                'pending_applications' => \App\Models\ArtistApplication::where('status', 'pending')->count(),
                'approved_applications' => \App\Models\ArtistApplication::where('status', 'approved')->count(),
                'rejected_applications' => \App\Models\ArtistApplication::where('status', 'rejected')->count(),
                'latest_application' => \App\Models\ArtistApplication::latest()->first()
            ]);
        });
    // });
});

// Google Auth Status Route
Route::get('/auth/google-status', [GoogleAuthController::class, 'checkGoogleStatus']);



// Admin routes
Route::prefix('admin')->middleware(['auth:sanctum'])->group(function () {
    // Artist application routes
    Route::get('/artist-applications', [ArtistApplicationController::class, 'index']);
    Route::get('/artist-applications/{id}', [ArtistApplicationController::class, 'show']);
    Route::put('/artist-applications/{id}', [ArtistApplicationController::class, 'updateStatus']);
    Route::post('/artist-applications/{id}/status', [ArtistApplicationController::class, 'updateStatus']);
    Route::get('/artist-stats', [ArtistApplicationController::class, 'getStats']);
    
    // Approval history route - Lịch sử xét duyệt
    Route::get('/approval-history', [ArtistApplicationController::class, 'getApprovalHistory']);
    
    // Artists management
    Route::get('/artists', [ArtistApplicationController::class, 'getAllArtists']);
    
    // Content Moderation routes - Mới cho track submissions
    Route::get('/content-moderation', [ContentModerationController::class, 'index']);
    Route::post('/content-moderation/{submissionId}/approve', [ContentModerationController::class, 'approve']);
    Route::post('/content-moderation/{submissionId}/reject', [ContentModerationController::class, 'reject']);
    Route::get('/content-moderation/statistics', [ContentModerationController::class, 'getStatistics']);
    
    // Track & Podcast Management routes
    Route::get('/content', [ContentModerationController::class, 'getContent']);
    Route::post('/content/ban-track', [ContentModerationController::class, 'banTrack']);
    Route::post('/content/ban-podcast', [ContentModerationController::class, 'banPodcast']);
    Route::post('/content/restore-track', [ContentModerationController::class, 'restoreTrack']);
    Route::post('/content/restore-podcast', [ContentModerationController::class, 'restorePodcast']);
    Route::get('/content/ban-history', [ContentModerationController::class, 'getBanHistory']);
    
    // Track approval history
    Route::get('/track-approval-history', [ContentModerationController::class, 'getTrackApprovalHistory']);

    // Track Reports - Quản lý báo cáo vi phạm
    Route::get('/track-reports', [TrackReportController::class, 'getReports']);
    Route::get('/track-reports/{reportId}', [TrackReportController::class, 'getReportDetail']);
    Route::post('/track-reports/ban', [TrackReportController::class, 'banTrack']);
    Route::post('/track-reports/dismiss', [TrackReportController::class, 'dismissReport']);
    Route::post('/track-reports/investigating', [TrackReportController::class, 'markAsInvestigating']);
    
    // Ban Management - Quản lý các track bị ban
    Route::get('/banned-tracks', [TrackReportController::class, 'getBannedTracks']);
    Route::post('/banned-tracks/restore', [TrackReportController::class, 'restoreTrack']);
    
    // Restoration History - Lịch sử khôi phục
    Route::get('/restoration-history', [TrackReportController::class, 'getRestorationHistory']);

    // Admin change password
    Route::post('/change-password', [App\Http\Controllers\Api\AdminController::class, 'changePassword']);
    
    // Test endpoint
    Route::get('/test', function() {
        return response()->json([
            'message' => 'Admin API đang hoạt động',
            'user' => auth()->user()
        ]);
    });
    
    // Debug endpoint for dashboard analytics
    Route::get('/debug-dashboard', function() {
        try {
            $user = auth()->user();
            if (!$user) {
                return response()->json(['error' => 'User not authenticated'], 401);
            }
            
            // Kiểm tra artist
            $artist = DB::table('artists')->where('user_id', $user->id)->first();
            if (!$artist) {
                return response()->json(['error' => 'Artist not found', 'user_id' => $user->id], 404);
            }
            
            // Kiểm tra tracks
            $tracks = DB::table('artist_tracks')->where('artist_id', $artist->id)->pluck('track_id')->toArray();
            
            return response()->json([
                'success' => true,
                'user_id' => $user->id,
                'artist' => $artist,
                'tracks_count' => count($tracks),
                'track_ids' => $tracks
            ]);
        } catch (Exception $e) {
            return response()->json([
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ], 500);
        }
    });

    // Debug endpoint để kiểm tra user role
    Route::get('/check-role', function() {
        $user = auth()->user();
        $admin = null;
        
        if ($user) {
            $admin = \App\Models\Admin::where('email', $user->email)->first();
        }
        
        return response()->json([
            'authenticated' => !!$user,
            'user' => $user ? [
                'user_id' => $user->user_id,
                'email' => $user->email,
                'role' => $user->role,
                'display_name' => $user->display_name
            ] : null,
            'is_admin' => $user && $user->role === 'admin',
            'admin_record' => $admin ? [
                'admin_id' => $admin->admin_id,
                'email' => $admin->email,
                'display_name' => $admin->display_name,
                'role' => $admin->role
            ] : null,
            'admin_found' => !!$admin
        ]);
    });

    // Debug endpoint để kiểm tra tất cả admin records
    Route::get('/debug-admin', function() {
        $user = auth()->user();
        $allAdmins = \App\Models\Admin::all(['admin_id', 'email', 'display_name', 'role']);
        $allUsers = \App\Models\User::where('role', 'admin')->get(['user_id', 'email', 'display_name', 'role']);
        
        return response()->json([
            'current_user' => $user ? [
                'user_id' => $user->user_id,
                'email' => $user->email,
                'role' => $user->role,
                'display_name' => $user->display_name
            ] : null,
            'all_admin_records' => $allAdmins,
            'all_admin_users' => $allUsers,
            'admin_records_count' => $allAdmins->count(),
            'admin_users_count' => $allUsers->count()
        ]);
    });


});

// Thêm route cho API tạo album mới, bắt buộc xác thực
Route::middleware('auth:sanctum')->post('/albums', [AlbumController::class, 'store']);

// Route cho quản lý album
Route::middleware('auth:sanctum')->group(function () {
    // Tạo album mới
    Route::post('/albums', [App\Http\Controllers\API\AlbumController::class, 'store']);
    // Lấy danh sách album của nghệ sĩ
    Route::get('/artist/albums', [App\Http\Controllers\API\AlbumController::class, 'getArtistAlbums']);
    // Upload ảnh album
    Route::post('/artist/albums/upload-image', [App\Http\Controllers\API\AlbumController::class, 'uploadImage']);
    // Cập nhật album
    Route::put('/albums/{id}', [App\Http\Controllers\API\AlbumController::class, 'update']);
    // Xóa album
    Route::delete('/albums/{id}', [App\Http\Controllers\API\AlbumController::class, 'destroy']);
    
    // Tạo playlist mới
    Route::post('/playlists', [App\Http\Controllers\Api\PlaylistArtistController::class, 'store']);
    // Lấy danh sách playlist của nghệ sĩ
    Route::get('/artist/playlists', [App\Http\Controllers\Api\PlaylistArtistController::class, 'getArtistPlaylists']);
    // Upload ảnh playlist
    Route::post('/artist/playlists/upload-image', [App\Http\Controllers\Api\PlaylistArtistController::class, 'uploadImage']);
    // Cập nhật playlist
    Route::put('/playlists/{id}', [App\Http\Controllers\Api\PlaylistArtistController::class, 'update']);
    // Xóa playlist
    Route::delete('/playlists/{id}', [App\Http\Controllers\Api\PlaylistArtistController::class, 'destroy']);
});

// Thêm route để xóa cache API
Route::get('/clear-cache', function() {
    try {
        \Artisan::call('cache:clear');
        \Artisan::call('route:clear');
        \Artisan::call('config:clear');
        \Artisan::call('view:clear');
        
        return response()->json([
            'success' => true,
            'message' => 'Đã xóa cache thành công'
        ]);
    } catch (\Exception $e) {
        return response()->json([
            'success' => false,
            'message' => 'Lỗi khi xóa cache: ' . $e->getMessage()
        ], 500);
    }
});

// Thêm API lấy danh sách genres
Route::get('/genres', [App\Http\Controllers\Api\GenreController::class, 'index']);

// API kiểm tra và tạo mới thể loại nếu chưa có
Route::get('/check-and-seed-genres', [App\Http\Controllers\Api\GenreController::class, 'checkAndSeedGenres']);

// Endpoint debug track_genres
Route::get('/debug/track-genres', [App\Http\Controllers\Api\GenreController::class, 'debugTrackGenres']);

// Endpoint để lấy thể loại của một bài hát
Route::get('/tracks/{trackId}/genres', [App\Http\Controllers\Api\GenreController::class, 'getTrackGenres']);

// Endpoint để thêm thể loại cho một bài hát
Route::post('/tracks/{trackId}/genres', [App\Http\Controllers\Api\GenreController::class, 'addGenresToTrack'])->middleware('auth:sanctum');

// Endpoint để test thể loại
Route::get('/test-genres', function() {
    try {
        $genres = \App\Models\Genre::where('type', 'track')->get();
        \Illuminate\Support\Facades\Log::info('Test Genres API', [
            'count' => $genres->count(),
            'genres' => $genres->toArray()
        ]);
        return response()->json([
            'status' => 'success',
            'count' => $genres->count(),
            'genres' => $genres
        ]);
    } catch (\Exception $e) {
        return response()->json([
            'status' => 'error',
            'message' => $e->getMessage(),
            'trace' => $e->getTraceAsString()
        ], 500);
    }
});

// Endpoint debug để thêm thể loại vào bài hát thủ công
Route::get('/debug/add-genre-to-track/{trackId}/{genreId}', function($trackId, $genreId) {
    try {
        // Kiểm tra xem track và genre tồn tại không
        $track = \App\Models\Track::find($trackId);
        $genre = \App\Models\Genre::find($genreId);
        
        if (!$track) {
            return response()->json([
                'status' => 'error',
                'message' => 'Track không tồn tại: ' . $trackId
            ], 404);
        }
        
        if (!$genre) {
            return response()->json([
                'status' => 'error',
                'message' => 'Genre không tồn tại: ' . $genreId
            ], 404);
        }
        
        // Thực hiện thêm bản ghi track_genres
        \Illuminate\Support\Facades\DB::table('track_genres')->insert([
            'track_id' => $trackId,
            'genre_id' => $genreId
        ]);
        
        // Xác nhận đã thêm thành công
        $check = \Illuminate\Support\Facades\DB::table('track_genres')
            ->where('track_id', $trackId)
            ->where('genre_id', $genreId)
            ->exists();
        
        return response()->json([
            'status' => 'success',
            'message' => 'Đã thêm genre vào track',
            'track_id' => $trackId,
            'track_title' => $track->title,
            'genre_id' => $genreId,
            'genre_name' => $genre->name,
            'verified' => $check
        ]);
    } catch (\Exception $e) {
        \Illuminate\Support\Facades\Log::error('Debug add genre error', [
            'track_id' => $trackId,
            'genre_id' => $genreId,
            'error' => $e->getMessage()
        ]);
        
        return response()->json([
            'status' => 'error',
            'message' => 'Lỗi: ' . $e->getMessage(),
            'trace' => $e->getTraceAsString()
        ], 500);
    }
});

// Thêm API lấy danh sách tất cả nghệ sĩ
Route::get('/artists', function() {
    $artists = \App\Models\Artist::select('artist_id', 'name', 'profile_image_url', 'verified')->get();
    return response()->json([
        'status' => 'success',
        'artists' => $artists
    ]);
});

// Route upload ảnh
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/artist/upload-avatar', [\App\Http\Controllers\Api\ImageController::class, 'uploadAvatarImage']);
    Route::post('/artist/upload-header', [\App\Http\Controllers\Api\ImageController::class, 'uploadHeaderImage']);
    Route::post('/artist/remove-header', [\App\Http\Controllers\Api\ImageController::class, 'removeHeaderImage']);
});

// Endpoint để tạo lại dữ liệu genres (chỉ dùng cho development)
Route::get('/dev/reseed-genres', function() {
    try {
        // Xóa tất cả genres hiện tại
        \App\Models\Genre::truncate();
        
        // Tạo lại genres từ DatabaseSeeder
        $genres = [
            'Pop', 'Rock', 'Hip Hop', 'R&B', 'Electronic', 'Jazz', 'Classical', 'Country', 
            'Folk', 'Latin', 'Metal', 'Reggae', 'Blues', 'Indie', 'Soul', 'Funk', 'Disco',
            'Dance', 'Punk', 'Alternative', 'K-Pop', 'J-Pop', 'Rap', 'Acoustic', 'EDM'
        ];
        
        foreach ($genres as $genreName) {
            \App\Models\Genre::create([
                'genre_id' => \Illuminate\Support\Str::uuid(),
                'name' => $genreName,
                'type' => 'track',
            ]);
        }
        
        $count = \App\Models\Genre::count();
        
        return response()->json([
            'status' => 'success',
            'message' => 'Đã tạo lại ' . $count . ' thể loại nhạc',
            'genres' => \App\Models\Genre::all()
        ]);
    } catch (\Exception $e) {
        return response()->json([
            'status' => 'error',
            'message' => $e->getMessage(),
            'trace' => $e->getTraceAsString()
        ], 500);
    }
});

// Endpoint debug để test và sửa thể loại cho track cụ thể
Route::get('/debug/fix-track-genres/{trackId}', function($trackId) {
    try {
        // Kiểm tra xem track có tồn tại không
        $track = \App\Models\Track::find($trackId);
        
        if (!$track) {
            return response()->json([
                'status' => 'error',
                'message' => 'Track không tồn tại: ' . $trackId
            ], 404);
        }
        
        // Lấy danh sách genres hiện tại
        $currentGenres = \Illuminate\Support\Facades\DB::table('track_genres')
            ->where('track_id', $trackId)
            ->get();
            
        // Kiểm tra cấu trúc bảng track_genres
        $tableStructure = \Illuminate\Support\Facades\DB::select('DESCRIBE track_genres');
        
        // Kiểm tra danh sách các thể loại có sẵn
        $allGenres = \App\Models\Genre::where('type', 'track')->take(10)->get();
        
        // Thử thêm một genre vào track
        $testGenre = \App\Models\Genre::where('type', 'track')->first();
        $insertResult = false;
        $errorMessage = null;
        
        if ($testGenre) {
            try {
                // Xóa liên kết cũ nếu có
                \Illuminate\Support\Facades\DB::table('track_genres')
                    ->where('track_id', $trackId)
                    ->where('genre_id', $testGenre->genre_id)
                    ->delete();
                    
                // Thêm liên kết mới
                $insertResult = \Illuminate\Support\Facades\DB::table('track_genres')->insert([
                    'track_id' => $trackId,
                    'genre_id' => $testGenre->genre_id
                ]);
                
                // Kiểm tra kết quả
                $verifyInsert = \Illuminate\Support\Facades\DB::table('track_genres')
                    ->where('track_id', $trackId)
                    ->where('genre_id', $testGenre->genre_id)
                    ->first();
                    
            } catch (\Exception $e) {
                $errorMessage = $e->getMessage();
                \Illuminate\Support\Facades\Log::error('Error in fix-track-genres endpoint', [
                    'track_id' => $trackId,
                    'genre_id' => $testGenre->genre_id,
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString()
                ]);
            }
        }
        
        // Lấy danh sách genres sau khi thử sửa
        $updatedGenres = \Illuminate\Support\Facades\DB::table('track_genres')
            ->where('track_id', $trackId)
            ->get();
            
        return response()->json([
            'status' => 'success',
            'track_info' => $track,
            'table_structure' => $tableStructure,
            'current_genres' => $currentGenres,
            'updated_genres' => $updatedGenres,
            'available_genres' => $allGenres,
            'test_genre' => $testGenre,
            'insert_result' => $insertResult,
            'error_message' => $errorMessage,
            'verification' => isset($verifyInsert) ? $verifyInsert : null
        ]);
    } catch (\Exception $e) {
        \Illuminate\Support\Facades\Log::error('Debug fix track genres error', [
            'track_id' => $trackId,
            'error' => $e->getMessage(),
            'trace' => $e->getTraceAsString()
        ]);
        
        return response()->json([
            'status' => 'error',
            'message' => 'Lỗi: ' . $e->getMessage(),
            'trace' => $e->getTraceAsString()
        ], 500);
    }
});

// Endpoint để sửa thể loại cho track
Route::post('/fix-track-genres', function(\Illuminate\Http\Request $request) {
    try {
        $trackId = $request->input('track_id');
        $genreIds = $request->input('genre_ids');
        
        if (!$trackId) {
            return response()->json([
                'status' => 'error',
                'message' => 'Thiếu track_id'
            ], 400);
        }
        
        if (!is_array($genreIds)) {
            $genreIds = [$genreIds];
        }
        
        // Kiểm tra xem track có tồn tại không
        $track = \App\Models\Track::find($trackId);
        if (!$track) {
            return response()->json([
                'status' => 'error',
                'message' => 'Track không tồn tại: ' . $trackId
            ], 404);
        }
        
        // Xóa tất cả các liên kết hiện tại
        \Illuminate\Support\Facades\DB::table('track_genres')
            ->where('track_id', $trackId)
            ->delete();
            
        // Thêm các liên kết mới
        $successCount = 0;
        $errors = [];
        
        foreach ($genreIds as $genreId) {
            if (empty($genreId)) continue;
            
            // Kiểm tra xem genre có tồn tại không
            $genre = \App\Models\Genre::find($genreId);
            if (!$genre) {
                $errors[] = "Genre không tồn tại: " . $genreId;
                continue;
            }
            
            try {
                \Illuminate\Support\Facades\DB::table('track_genres')->insert([
                    'track_id' => $trackId,
                    'genre_id' => $genreId
                ]);
                $successCount++;
            } catch (\Exception $e) {
                $errors[] = "Lỗi khi thêm genre {$genreId}: " . $e->getMessage();
            }
        }
        
        // Lấy danh sách genres sau khi cập nhật
        $updatedGenres = \Illuminate\Support\Facades\DB::table('track_genres')
            ->join('genres', 'track_genres.genre_id', '=', 'genres.genre_id')
            ->where('track_genres.track_id', $trackId)
            ->select('genres.genre_id', 'genres.name')
            ->get();
            
        return response()->json([
            'status' => 'success',
            'message' => "Đã cập nhật {$successCount} thể loại cho track",
            'track_id' => $trackId,
            'errors' => $errors,
            'genres' => $updatedGenres
        ]);
    } catch (\Exception $e) {
        \Illuminate\Support\Facades\Log::error('Fix track genres error', [
            'error' => $e->getMessage(),
            'trace' => $e->getTraceAsString(),
            'request' => $request->all()
        ]);
        
        return response()->json([
            'status' => 'error',
            'message' => 'Lỗi: ' . $e->getMessage()
        ], 500);
    }
});

// Admin routes
Route::prefix('admin')->middleware(['auth:sanctum'])->group(function () {
    Route::get('/artists', [App\Http\Controllers\Api\AdminController::class, 'getArtistsAndCreators']);
    Route::get('/artists/{id}', [App\Http\Controllers\Api\AdminController::class, 'getArtistDetail']);
    
    // Dashboard statistics routes
    Route::get('/dashboard-stats', [App\Http\Controllers\Api\AdminController::class, 'getDashboardStats']);
    Route::get('/revenue-chart', [App\Http\Controllers\Api\AdminController::class, 'getRevenueChart']);
    Route::get('/user-age-distribution', [App\Http\Controllers\Api\AdminController::class, 'getUserAgeDistribution']);
    Route::get('/user-growth-chart', [App\Http\Controllers\Api\AdminController::class, 'getUserGrowthChart']);
    
    // Content moderation routes
    Route::get('/content', [App\Http\Controllers\Api\ContentModerationController::class, 'getContent']);
    Route::post('/content/ban-track', [App\Http\Controllers\Api\ContentModerationController::class, 'banTrack']);
    Route::post('/content/ban-podcast', [App\Http\Controllers\Api\ContentModerationController::class, 'banPodcast']);
    Route::post('/content/restore-track', [App\Http\Controllers\Api\ContentModerationController::class, 'restoreTrack']);
    Route::post('/content/restore-podcast', [App\Http\Controllers\Api\ContentModerationController::class, 'restorePodcast']);
    Route::get('/content/ban-history', [App\Http\Controllers\Api\ContentModerationController::class, 'getBanHistory']);
});

// Test endpoint không cần authentication
Route::get('/test-api', function() {
    return response()->json([
        'success' => true,
        'message' => 'API đang hoạt động',
        'timestamp' => now()
    ]);
});

// Debug endpoint để test authentication
Route::middleware('auth:sanctum')->get('/debug/user-info', function (Request $request) {
    $user = Auth::user();
    $artist = DB::table('artists')->where('user_id', $user->user_id)->first();
    
    return response()->json([
        'success' => true,
        'user' => [
            'user_id' => $user->user_id,
            'email' => $user->email,
            'display_name' => $user->display_name,
            'role' => $user->role
        ],
        'artist' => $artist ? [
            'artist_id' => $artist->artist_id,
            'name' => $artist->name,
            'user_id' => $artist->user_id
        ] : null
    ]);
});

// Artist Dashboard Analytics
Route::middleware('auth:sanctum')->get('/artist/dashboard/analytics', [ArtistDashboardController::class, 'getArtistDashboardAnalytics']);

// Test endpoint for debugging (no auth required)
Route::get('/test/audience', function () {
    return response()->json([
        'success' => true,
        'message' => 'API is working!',
        'timestamp' => now(),
        'test_data' => [
            'listeners_gender_data' => [
                ['name' => 'Male', 'value' => 60, 'color' => '#59C2EB', 'absolute_count' => 3],
                ['name' => 'Female', 'value' => 40, 'color' => '#4169E1', 'absolute_count' => 2],
                ['name' => 'Something else', 'value' => 0, 'color' => '#8B6B94', 'absolute_count' => 0],
                ['name' => 'Not specified', 'value' => 0, 'color' => '#333', 'absolute_count' => 0],
            ]
        ]
    ]);
});

// Test audience endpoint for Vanh (no auth required)
Route::get('/test/audience/vanh', function () {
    try {
        $artist = DB::table('artists')->where('name', 'like', '%vanh%')->first();
        if (!$artist) {
            return response()->json(['error' => 'Artist not found'], 404);
        }
        
        $tracks = DB::table('artist_tracks')->where('artist_id', $artist->artist_id)->pluck('track_id');
        $startDate = Carbon::now()->subDays(7)->startOfDay();
        
        $recentUsers = DB::table('user_recently_played')
            ->whereIn('content_id', $tracks)
            ->where('content_type', 'track')
            ->where('played_at', '>=', $startDate)
            ->distinct()
            ->pluck('user_id');

        $historyUsers = DB::table('user_playback_history')
            ->whereIn('content_id', $tracks)
            ->where('content_type', 'track')
            ->where('played_at', '>=', $startDate)
            ->distinct()
            ->pluck('user_id');

        $allUsers = $recentUsers->merge($historyUsers)->unique();
        
        $genderCounts = DB::table('users')
            ->whereIn('user_id', $allUsers)
            ->select(
                DB::raw("
                    CASE 
                        WHEN gender = 'male' THEN 'Male'
                        WHEN gender = 'female' THEN 'Female'
                        WHEN gender = 'something else' THEN 'Something else'
                        WHEN gender IS NULL THEN 'Not specified'
                        ELSE 'Not specified'
                    END as gender_group
                "),
                DB::raw('COUNT(*) as count')
            )
            ->groupBy('gender_group')
            ->get();

        $totalListeners = $genderCounts->sum('count');
        
        $genderData = [
            ['name' => 'Male', 'value' => 0, 'color' => '#59C2EB', 'absolute_count' => 0],
            ['name' => 'Female', 'value' => 0, 'color' => '#4169E1', 'absolute_count' => 0],
            ['name' => 'Something else', 'value' => 0, 'color' => '#8B6B94', 'absolute_count' => 0],
            ['name' => 'Not specified', 'value' => 0, 'color' => '#333', 'absolute_count' => 0],
        ];

        foreach ($genderCounts as $gender) {
            $percentage = $totalListeners > 0 ? round(($gender->count / $totalListeners) * 100, 1) : 0;
            
            for ($i = 0; $i < count($genderData); $i++) {
                if ($genderData[$i]['name'] === $gender->gender_group) {
                    $genderData[$i]['value'] = $percentage;
                    $genderData[$i]['absolute_count'] = $gender->count;
                    break;
                }
            }
        }
        
        return response()->json([
            'success' => true,
            'data' => [
                'artist' => $artist->name,
                'total_listeners' => $totalListeners,
                'listeners_gender_data' => $genderData
            ]
        ]);
        
    } catch (Exception $e) {
        return response()->json(['error' => $e->getMessage()], 500);
    }
});

// User routes (không yêu cầu role cụ thể)
Route::middleware(['auth:sanctum'])->group(function () {
    Route::post('/user/listening-status', [ArtistController::class, 'updateListeningStatus']);
});

// Debug endpoint để clear tất cả listening status
Route::get('/debug/clear-all-listening', function() {
    try {
        $affected = DB::table('user_playback_state')->update([
            'current_content_id' => null,
            'content_type' => null,
            'is_playing' => false,
            'updated_at' => now()
        ]);

        return response()->json([
            'success' => true,
            'message' => "Cleared listening status for {$affected} users",
            'affected_rows' => $affected
        ]);
    } catch (\Exception $e) {
        return response()->json([
            'success' => false,
            'error' => $e->getMessage()
        ], 500);
    }
});

// Artist routes
Route::middleware(['auth:sanctum', 'role:artist'])->group(function () {
    Route::get('/artist/real-time-listeners', [ArtistController::class, 'getRealTimeListeners']);
    // ... other artist routes ...
});


