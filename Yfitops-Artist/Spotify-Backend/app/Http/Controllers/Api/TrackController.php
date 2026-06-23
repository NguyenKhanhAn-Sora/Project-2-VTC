<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Track;
use App\Models\Artist;
use App\Models\User;
use App\Models\ArtistApplication;
use App\Models\TrackSubmission;
use App\Models\AdminAuditLog;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\File;
use Pion\Laravel\ChunkUpload\Receiver\FileReceiver;
use Pion\Laravel\ChunkUpload\Handler\HandlerFactory;
use App\Models\Album;
use App\Models\Playlist;

class TrackController extends Controller
{
    public function upload(Request $request)
    {
        try {
            // Log thông tin request để debug
            Log::info('Upload Track Request', [
                'data' => $request->all(),
                'request_keys' => array_keys($request->all()),
                'has_genres' => $request->has('genres'),
                'genres_type' => $request->has('genres') ? gettype($request->genres) : 'not_present',
                'form_genres' => $request->genres ?? 'null',
                'file_present' => $request->hasFile('file')
            ]);

            // Validate trường bắt buộc
            if (!$request->title) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Vui lòng nhập tiêu đề bài hát'
                ], 400);
            }

            // Lấy thông tin user đang đăng nhập
            $user = auth()->user();
            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Bạn cần đăng nhập để tải lên bài hát'
                ], 401);
            }

            // Kiểm tra xem user có role artist không
            if (!$user->isArtist()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Bạn cần có quyền nghệ sĩ để tải lên bài hát'
                ], 403);
            }

            // Nhận file thông qua FileReceiver
            $receiver = new FileReceiver('file', $request, HandlerFactory::classFromRequest($request));

            // Kiểm tra xem file có được gửi đúng chunk không
            if (!$receiver->isUploaded()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'File không được upload đúng cách'
                ], 400);
            }

            // Nhận file từ FileReceiver, file sẽ được lưu trong temp path
            $save = $receiver->receive();

            // Kiểm tra xem file đã được upload hoàn tất hay chưa (tất cả các chunk)
            if ($save->isFinished()) {
                // Lấy file đã được lưu
                $file = $save->getFile();
                
                // Validate định dạng file
                $allowedExtensions = ['mp3', 'wav', 'ogg', 'aac', 'flac'];
                $extension = strtolower($file->getClientOriginalExtension());
                
                if (!in_array($extension, $allowedExtensions)) {
                    // Xóa file tạm
                    File::delete($file->getPathname());
                    
                    // Xóa tất cả các file tạm khác có thể liên quan
                    $this->cleanupTempFiles($file->getFilename());
                    
                    return response()->json([
                        'status' => 'error',
                        'message' => 'Định dạng file không được hỗ trợ. Vui lòng sử dụng: ' . implode(', ', $allowedExtensions)
                    ], 400);
                }

                // Tìm artist record liên quan đến user hiện tại
                $artist = null;
                $artistId = null;

                // Tìm artist_id từ bảng artist_applications đã được phê duyệt
                $artistApplication = ArtistApplication::where('user_id', $user->user_id)
                    ->where('status', 'approved')
                    ->latest()
                    ->first();

                if ($artistApplication && $artistApplication->artist_id) {
                    // Đã có artist_id trong application
                    $artistId = $artistApplication->artist_id;
                    $artist = Artist::where('artist_id', $artistId)->first();
                }

                // Nếu không tìm thấy từ application, kiểm tra xem user có liên kết trực tiếp với artist nào không
                if (!$artist) {
                    $artist = Artist::where('user_id', $user->user_id)->first();
                    if ($artist) {
                        $artistId = $artist->artist_id;
                    }
                }

                // Nếu vẫn không tìm thấy, tạo mới artist cho user
                if (!$artist) {
                    // Ưu tiên lấy thông tin từ đơn đăng ký nghệ sĩ đã được phê duyệt
                    if ($artistApplication) {
                        $artistName = $artistApplication->stage_name ?: $artistApplication->full_name;
                    } else {
                        // Nếu không có đơn đăng ký, sử dụng thông tin từ user
                        $artistName = $user->display_name ?: $user->email;
                    }
                    
                    // Đảm bảo name không bao giờ là null
                    if (empty($artistName)) {
                        $artistName = "Artist " . substr($user->user_id, 0, 8);
                    }

                    $artist = Artist::create([
                        'name' => $artistName,
                        'verified' => true,
                        'profile_image_url' => $user->profile_image_url ?? '/img/default-artist.png',
                        'user_id' => $user->user_id
                    ]);
                    $artistId = $artist->artist_id;
                    
                    // Nếu có application đã duyệt nhưng chưa liên kết artist_id, cập nhật lại
                    if ($artistApplication && !$artistApplication->artist_id) {
                        $artistApplication->update(['artist_id' => $artistId]);
                    }
                }

                // Tạo unique filename
                $fileName = Str::uuid() . '.' . $extension;
                
                // Lấy file duration từ request
                $duration = $request->duration ?? 0;
                
                // Đường dẫn cho file audio trên S3
                $audioPath = 'audio/tracks/' . $fileName;
                
                // Thiết lập options cho file âm thanh (không sử dụng ACL)
                $audioOptions = [
                    'ContentType' => $this->getMimeType($extension),
                    'CacheControl' => 'max-age=31536000', // Cache 1 năm
                    'Metadata' => [
                        'title' => $request->title,
                        'duration' => (string)$duration,
                    ]
                ];
                
                // Upload file lên S3
                Storage::disk('s3')->put($audioPath, file_get_contents($file->getPathname()), $audioOptions);
                
                // Lấy URL đầy đủ cho file âm thanh
                $audioUrl = Storage::disk('s3')->url($audioPath);
                
                // Xóa file tạm sau khi upload lên S3
                File::delete($file->getPathname());
                
                // Dọn dẹp tất cả các file tạm thời liên quan
                $this->cleanupTempFiles($file->getFilename());
                
                // Xử lý upload hình ảnh nếu có
                $trackImageUrl = null;
                if ($request->hasFile('trackimage')) {
                    $imageFile = $request->file('trackimage');
                    
                    // Validate định dạng hình ảnh
                    $allowedImageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
                    $imageExtension = strtolower($imageFile->getClientOriginalExtension());
                    
                    if (in_array($imageExtension, $allowedImageExtensions)) {
                        // Tạo unique filename cho ảnh
                        $imageFileName = Str::uuid() . '.' . $imageExtension;
                        
                        // Đường dẫn cho hình ảnh trên S3 - Đã sửa thành /images/tracks
                        $imagePath = 'images/trackimage/' . $imageFileName;
                        
                        // Thiết lập options cho hình ảnh (không sử dụng ACL)
                        $imageOptions = [
                            'ContentType' => $imageFile->getMimeType(),
                            'CacheControl' => 'max-age=31536000', // Cache 1 năm
                            'Metadata' => [
                                'title' => $request->title,
                            ]
                        ];
                        
                        // Upload hình ảnh lên S3
                        Storage::disk('s3')->put($imagePath, file_get_contents($imageFile->getPathname()), $imageOptions);
                        
                        // Lấy URL đầy đủ cho hình ảnh
                        $trackImageUrl = Storage::disk('s3')->url($imagePath);
                    } else {
                        // Không return lỗi, chỉ log và tiếp tục mà không có ảnh
                        Log::warning('Định dạng hình ảnh không hợp lệ', [
                            'extension' => $imageExtension,
                            'allowed' => implode(', ', $allowedImageExtensions)
                        ]);
                    }
                }

                // Tự động tạo mã ISRC nếu không có
                $isrc = $request->isrc;
                if (empty($isrc)) {
                    // Tạo mã ISRC tự động
                    // VN-SPT-YY-NNNNN format
                    $currentYear = date('y'); // 2 số cuối của năm hiện tại
                    $randomDigits = mt_rand(10000, 99999); // 5 chữ số ngẫu nhiên
                    $isrc = "VN-SPT-{$currentYear}-{$randomDigits}";
                }

                // Chuẩn bị danh sách genre names để lưu trong metadata
                $genreNames = [];
                
                // Trường hợp mới: multiple genres từ frontend
                if ($request->has('genres') && is_array($request->genres)) {
                    $genreNames = array_filter($request->genres);
                }
                // Trường hợp genres được gửi theo format genres[0], genres[1]
                else {
                    $allParams = $request->all();
                    foreach ($allParams as $key => $value) {
                        if (preg_match('/^genres\[\d+\]$/', $key) && !empty($value)) {
                            $genreNames[] = $value;
                        }
                    }
                }
                
                // Fallback: single genre
                if (empty($genreNames) && $request->has('genre') && !empty($request->genre)) {
                    $genreNames = [$request->genre];
                }

                // Chuẩn bị featured artists metadata
                $featuredArtists = [];
                if ($request->has('featured_artists') && is_array($request->featured_artists)) {
                    $featuredArtists = $request->featured_artists;
                }

                // Bắt đầu transaction để đảm bảo tính toàn vẹn dữ liệu
                DB::beginTransaction();
                
                // Tạo track submission thay vì track thật
                $submission = TrackSubmission::create([
                    'title' => $request->title,
                    'audio_url' => $audioUrl,
                    'trackimage_url' => $trackImageUrl,
                    'duration' => $duration,
                    'isrc' => $isrc,
                    'explicit' => $request->explicit ? true : false,
                    'artist_id' => $artistId,
                    'submitted_by' => $user->user_id,
                    'submitted_at' => now(),
                    'status' => 'pending',
                    'metadata' => [
                        'genres' => $genreNames,
                        'featured_artists' => $featuredArtists,
                        'upload_source' => 'web_app',
                        'ip_address' => $request->ip(),
                        'user_agent' => $request->userAgent()
                    ]
                ]);

                DB::commit();

                // Đảm bảo dọn dẹp file tạm một lần nữa
                if (isset($file) && $file) {
                    $this->cleanupTempFiles($file->getFilename());
                }

                return response()->json([
                    'status' => 'success',
                    'message' => 'Bài hát đã được gửi thành công và đang chờ admin phê duyệt',
                    'submission' => [
                        'submission_id' => $submission->submission_id,
                        'title' => $submission->title,
                        'duration' => $submission->duration,
                        'audio_url' => $submission->audio_url,
                        'trackimage_url' => $submission->trackimage_url,
                        'artist_name' => $artist->name,
                        'explicit' => $submission->explicit,
                        'isrc' => $submission->isrc,
                        'genres' => $genreNames,
                        'status' => $submission->status,
                        'submitted_at' => $submission->submitted_at
                    ]
                ]);
            }

            // File chưa được upload hoàn tất, trả về tiến trình
            $handler = $save->handler();
            return response()->json([
                'status' => 'pending',
                'done' => $handler->getPercentageDone(),
                'currentChunk' => $handler->getCurrentChunk(),
                'totalChunks' => $handler->getTotalChunks()
            ]);
            
        } catch (\Exception $e) {
            // Log lỗi để debug
            Log::error('Upload Track Error', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'request' => $request->all()
            ]);
            
            // Rollback transaction nếu có lỗi
            if (DB::transactionLevel() > 0) {
                DB::rollBack();
            }
            
            // Dọn dẹp file tạm nếu có
            if (isset($file) && $file) {
                File::delete($file->getPathname());
                $this->cleanupTempFiles($file->getFilename());
            }
            
            return response()->json([
                'status' => 'error',
                'message' => 'Không thể tạo bài hát: ' . $e->getMessage()
            ], 500);
        }
    }
    
    /**
     * Lấy MIME type dựa trên phần mở rộng của file
     */
    private function getMimeType($extension)
    {
        $mimeTypes = [
            'mp3' => 'audio/mpeg',
            'wav' => 'audio/wav',
            'ogg' => 'audio/ogg',
            'aac' => 'audio/aac',
            'flac' => 'audio/flac',
        ];
        
        return $mimeTypes[$extension] ?? 'application/octet-stream';
    }
    
    /**
     * Xóa tất cả các file tạm thời liên quan đến một file upload
     * 
     * @param string $filename Tên file gốc
     * @return void
     */
    private function cleanupTempFiles($filename)
    {
        try {
            // Đường dẫn thư mục tạm
            $tempPath = sys_get_temp_dir();
            $storageTempPath = storage_path('app/tmp');
            $uploadTempPath = storage_path('app/uploads/tmp');
            $chunksPath = storage_path('app/chunks');
            $downloadsPath = $_SERVER['USERPROFILE'] . DIRECTORY_SEPARATOR . 'Downloads';
            
            // Các thư mục cần quét
            $pathsToClean = [
                $tempPath,
                $storageTempPath,
                $uploadTempPath,
                $chunksPath,
                public_path('uploads/tmp'),
                $downloadsPath, // Thêm thư mục Downloads của người dùng
            ];
            
            // Các pattern của file cần tìm và xóa
            $patterns = [
                '*' . $filename . '*.tmp',
                '*' . $filename . '*.part',
                '*' . $filename . '*.cache',
                'php*' . $filename . '*', // Xóa các file tạm PHP có liên quan
                'laravel-chunks-*' . $filename . '*', // Pattern của thư viện pion/laravel-chunk-upload
                'chunk_*' . $filename . '*', // Pattern khác của file chunk
            ];
            
            foreach ($pathsToClean as $path) {
                if (is_dir($path)) {
                    foreach ($patterns as $pattern) {
                        $fullPattern = $path . DIRECTORY_SEPARATOR . $pattern;
                        $files = glob($fullPattern);
                        
                        if ($files) {
                            foreach ($files as $file) {
                                if (is_file($file)) {
                                    @unlink($file);
                                    Log::info('Đã xóa file tạm: ' . $file);
                                }
                            }
                        }
                    }
                    
                    // Ngoài ra, kiểm tra và xóa các file .tmp trong thư mục Downloads
                    if ($path === $downloadsPath) {
                        $allTmpFiles = glob($path . DIRECTORY_SEPARATOR . '*.tmp');
                        foreach ($allTmpFiles as $tmpFile) {
                            // Chỉ xóa các file .tmp được tạo trong 10 phút gần đây
                            if (is_file($tmpFile) && (time() - filemtime($tmpFile) < 600)) {
                                @unlink($tmpFile);
                                Log::info('Đã xóa file .tmp từ thư mục Downloads: ' . $tmpFile);
                            }
                        }
                    }
                }
            }
            
            // Thêm vào đây: xóa các file tạm cũ hơn 1 ngày (không liên quan đến file hiện tại)
            $this->cleanupOldTempFiles();
            
            Log::info('Đã dọn dẹp các file tạm: ' . $filename);
        } catch (\Exception $e) {
            Log::error('Lỗi khi dọn dẹp file tạm: ' . $e->getMessage());
        }
    }
    
    /**
     * Xóa tất cả các file tạm cũ hơn 1 ngày
     */
    private function cleanupOldTempFiles()
    {
        try {
            // Đường dẫn thư mục tạm
            $tempPath = sys_get_temp_dir();
            $storageTempPath = storage_path('app/tmp');
            $uploadTempPath = storage_path('app/uploads/tmp');
            $chunksPath = storage_path('app/chunks');
            $downloadsPath = $_SERVER['USERPROFILE'] . DIRECTORY_SEPARATOR . 'Downloads';
            
            // Các thư mục cần quét
            $pathsToClean = [
                $tempPath,
                $storageTempPath,
                $uploadTempPath,
                $chunksPath,
                public_path('uploads/tmp'),
                $downloadsPath,
            ];
            
            // Thời gian hiện tại trừ đi 1 ngày (86400 giây)
            $oneDayAgo = time() - 86400;
            
            foreach ($pathsToClean as $path) {
                if (is_dir($path)) {
                    $files = new \RecursiveIteratorIterator(
                        new \RecursiveDirectoryIterator($path, \RecursiveDirectoryIterator::SKIP_DOTS),
                        \RecursiveIteratorIterator::CHILD_FIRST
                    );
                    
                    foreach ($files as $file) {
                        if ($file->isFile() && 
                            (strpos($file->getFilename(), '.tmp') !== false || 
                             strpos($file->getFilename(), '.part') !== false || 
                             strpos($file->getFilename(), '.cache') !== false || 
                             strpos($file->getFilename(), 'laravel-chunks-') === 0 ||
                             strpos($file->getFilename(), 'chunk_') === 0 ||
                             strpos($file->getFilename(), 'php') === 0)) {
                                
                            // Nếu file cũ hơn 1 ngày thì xóa
                            if ($file->getMTime() < $oneDayAgo) {
                                @unlink($file->getPathname());
                                Log::info('Đã xóa file tạm cũ: ' . $file->getPathname());
                            }
                        }
                    }
                    
                    // Xóa riêng các file .tmp trong thư mục Downloads (cũ hơn 1 giờ)
                    if ($path === $downloadsPath) {
                        $oneHourAgo = time() - 3600;
                        $downloadTmpFiles = glob($path . DIRECTORY_SEPARATOR . '*.tmp');
                        
                        foreach ($downloadTmpFiles as $tmpFile) {
                            if (is_file($tmpFile) && filemtime($tmpFile) < $oneHourAgo) {
                                @unlink($tmpFile);
                                Log::info('Đã xóa file .tmp cũ từ Downloads: ' . $tmpFile);
                            }
                        }
                    }
                }
            }
            
            Log::info('Đã dọn dẹp các file tạm cũ');
        } catch (\Exception $e) {
            Log::error('Lỗi khi dọn dẹp file tạm cũ: ' . $e->getMessage());
        }
    }
    
    /**
     * Lấy thông tin nghệ sĩ của user đang đăng nhập
     */
    public function getUserArtistInfo(Request $request)
    {
        try {
            $user = auth()->user();
            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Bạn cần đăng nhập để xem thông tin nghệ sĩ'
                ], 401);
            }
            
            // Nếu có artist_id trong request, ưu tiên tìm theo artist_id
            $artistId = $request->input('artist_id');
            $artist = null;
            
            if ($artistId) {
                // Tìm nghệ sĩ theo artist_id
                $artist = Artist::where('artist_id', $artistId)->first();
                
                // Kiểm tra xem user hiện tại có quyền xem thông tin của nghệ sĩ này không
                if ($artist && $artist->user_id != $user->user_id) {
                    // Kiểm tra trong bảng artist_applications xem user có quyền không
                    $hasAccess = ArtistApplication::where('user_id', $user->user_id)
                        ->where('artist_id', $artistId)
                        ->where('status', 'approved')
                        ->exists();
                    
                    if (!$hasAccess) {
                        return response()->json([
                            'status' => 'error',
                            'message' => 'Bạn không có quyền xem thông tin của nghệ sĩ này'
                        ], 403);
                    }
                }
            }
            
            // Nếu không tìm thấy từ artist_id, tiếp tục tìm theo cách thông thường
            if (!$artist) {
                // Tìm artist record liên quan đến user hiện tại
                
                // Tìm artist_id từ bảng artist_applications đã được phê duyệt
                $artistApplication = ArtistApplication::where('user_id', $user->user_id)
                    ->where('status', 'approved')
                    ->latest()
                    ->first();
                
                if ($artistApplication && $artistApplication->artist_id) {
                    // Đã có artist_id trong application
                    $artist = Artist::where('artist_id', $artistApplication->artist_id)->first();
                }
                
                // Nếu không tìm thấy từ application, kiểm tra xem user có liên kết trực tiếp với artist nào không
                if (!$artist) {
                    $artist = Artist::where('user_id', $user->user_id)->first();
                }
            }
            
            // Nếu tìm thấy artist
            if ($artist) {
                return response()->json([
                    'status' => 'success',
                    'artist_id' => $artist->artist_id,
                    'name' => $artist->name,
                    'verified' => $artist->verified,
                    'profile_image_url' => $artist->profile_image_url
                ]);
            }
            
            // Nếu không tìm thấy artist nhưng có application đã duyệt
            if (isset($artistApplication) && $artistApplication) {
                $artistName = $artistApplication->stage_name ?: $artistApplication->full_name;
                
                if (empty($artistName)) {
                    $artistName = $user->display_name ?: $user->email;
                }
                
                if (empty($artistName)) {
                    $artistName = "Artist " . substr($user->user_id, 0, 8);
                }
                
                return response()->json([
                    'status' => 'info',
                    'message' => 'Đã có đơn đăng ký được duyệt, cần tạo hồ sơ nghệ sĩ',
                    'user_id' => $user->user_id,
                    'name' => $artistName,
                    'verified' => true,
                    'profile_image_url' => $user->profile_image_url ?? null,
                    'application_id' => $artistApplication->application_id
                ]);
            }
            
            // Trả về thông tin user nếu không tìm thấy thông tin nghệ sĩ
            return response()->json([
                'status' => 'info',
                'message' => 'Chưa có thông tin nghệ sĩ',
                'user_id' => $user->user_id,
                'name' => $user->display_name ?: $user->email,
                'verified' => false,
                'profile_image_url' => $user->profile_image_url ?? null
            ]);
            
        } catch (\Exception $e) {
            // Log lỗi để debug
            Log::error('Get User Artist Info Error', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'status' => 'error',
                'message' => 'Không thể lấy thông tin nghệ sĩ: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy tracks của nghệ sĩ hiện tại
     */
    public function getArtistTracks(Request $request)
    {
        try {
            $user = auth()->user();
            
            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Người dùng chưa đăng nhập'
                ], 401);
            }
            
            // Tìm nghệ sĩ thông qua application hoặc liên kết trực tiếp
            $artist = null;
            
            if ($user->role === 'artist') {
                $artistApplication = ArtistApplication::where('user_id', $user->user_id)
                    ->where('status', 'approved')
                    ->latest()
                    ->first();
                
                if ($artistApplication && $artistApplication->artist_id) {
                    $artist = Artist::where('artist_id', $artistApplication->artist_id)->first();
                }
                
                if (!$artist) {
                    $artist = Artist::where('user_id', $user->user_id)->first();
            }
            
            if (!$artist) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Không tìm thấy thông tin nghệ sĩ'
                ], 404);
            }
            }

            // Lấy parameters phân trang
            $page = $request->get('page', 1);
            $perPage = $request->get('per_page', 10);
            $search = $request->get('search', '');
            
            // Query tracks của nghệ sĩ với phân trang
            $tracksQuery = Track::whereHas('artists', function($query) use ($artist) {
                $query->where('artists.artist_id', $artist->artist_id);
            })
            ->with(['artists' => function($query) {
                $query->select('artists.artist_id', 'artists.name', 'artists.profile_image_url', 'artist_tracks.role');
            }])
            ->approved();

            // Áp dụng tìm kiếm nếu có
            if (!empty($search)) {
                $tracksQuery->where('title', 'like', "%{$search}%");
            }

            // Phân trang
            $tracks = $tracksQuery->orderBy('created_at', 'desc')->paginate($perPage, ['*'], 'page', $page);
            
            // Định dạng lại dữ liệu
            $formattedTracks = $tracks->getCollection()->map(function($track) {
                $primaryArtist = $track->artists->where('pivot.role', 'primary')->first();
                $featuredArtists = $track->artists->where('pivot.role', 'featured')->values();
                
                return [
                    'id' => $track->track_id,
                    'title' => $track->title,
                    'audio_url' => $track->audio_url,
                    'duration' => $track->duration,
                    'trackimage_url' => $track->trackimage_url,
                    'artistId' => $primaryArtist ? $primaryArtist->artist_id : null,
                    'artistName' => $primaryArtist ? $primaryArtist->name : 'Unknown Artist',
                    'artistImage' => $primaryArtist ? $primaryArtist->profile_image_url : null,
                    'featuredArtists' => $featuredArtists->map(function($artist) {
                        return [
                            'artist_id' => $artist->artist_id,
                            'name' => $artist->name,
                            'role' => $artist->pivot->role
                        ];
                    }),
                    'created_at' => $track->created_at,
                    'firstAdded' => $track->created_at->format('d M Y')
                ];
            });
            
            return response()->json([
                'status' => 'success',
                'tracks' => $formattedTracks,
                'pagination' => [
                    'current_page' => $tracks->currentPage(),
                    'per_page' => $tracks->perPage(),
                    'total' => $tracks->total(),
                    'last_page' => $tracks->lastPage(),
                    'from' => $tracks->firstItem(),
                    'to' => $tracks->lastItem(),
                    'has_more_pages' => $tracks->hasMorePages()
                ]
            ]);
            
        } catch (\Exception $e) {
            Log::error('Get Artist Tracks Error', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'status' => 'error',
                'message' => 'Không thể lấy danh sách bài hát: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy albums của nghệ sĩ hiện tại với phân trang
     */
    public function getArtistAlbums(Request $request)
    {
        try {
            $user = auth()->user();
            
            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Người dùng chưa đăng nhập'
                ], 401);
            }
            
            // Tìm nghệ sĩ thông qua application hoặc liên kết trực tiếp
            $artist = null;
            
            if ($user->role === 'artist') {
                $artistApplication = ArtistApplication::where('user_id', $user->user_id)
                    ->where('status', 'approved')
                    ->latest()
                    ->first();
                
                if ($artistApplication && $artistApplication->artist_id) {
                    $artist = Artist::where('artist_id', $artistApplication->artist_id)->first();
                }
                
                if (!$artist) {
                    $artist = Artist::where('user_id', $user->user_id)->first();
            }
            
            if (!$artist) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Không tìm thấy thông tin nghệ sĩ'
                ], 404);
            }
            }

            // Lấy parameters phân trang
            $page = $request->get('page', 1);
            $perPage = $request->get('per_page', 10);
            $search = $request->get('search', '');
            
            // Query albums của nghệ sĩ với phân trang
            $albumsQuery = Album::where('created_by_artist_id', $artist->artist_id)
                ->with(['tracks' => function($query) {
                    $query->select('tracks.track_id', 'tracks.title', 'tracks.duration', 'tracks.audio_url', 'tracks.trackimage_url');
                }]);

            // Áp dụng tìm kiếm nếu có
            if (!empty($search)) {
                $albumsQuery->where('title', 'like', "%{$search}%");
            }

            // Phân trang
            $albums = $albumsQuery->orderBy('created_at', 'desc')->paginate($perPage, ['*'], 'page', $page);
            
            // Định dạng lại dữ liệu
            $formattedAlbums = $albums->getCollection()->map(function($album) {
                return [
                    'id' => $album->album_id,
                    'title' => $album->title,
                    'release_date' => $album->release_date,
                    'image_url' => $album->album_image_url,
                    'album_type' => $album->album_type,
                    'total_tracks' => $album->total_tracks,
                    'tracks_count' => $album->tracks->count(),
                    'created_at' => $album->created_at,
                    'tracks' => $album->tracks->map(function($track) {
                        return [
                            'id' => $track->track_id,
                            'title' => $track->title,
                            'duration' => $track->duration,
                            'audio_url' => $track->audio_url,
                            'trackimage_url' => $track->trackimage_url
                        ];
                    })
                ];
            });
            
            return response()->json([
                'status' => 'success',
                'data' => $formattedAlbums,
                'pagination' => [
                    'current_page' => $albums->currentPage(),
                    'per_page' => $albums->perPage(),
                    'total' => $albums->total(),
                    'last_page' => $albums->lastPage(),
                    'from' => $albums->firstItem(),
                    'to' => $albums->lastItem(),
                    'has_more_pages' => $albums->hasMorePages()
                ]
            ]);
            
        } catch (\Exception $e) {
            Log::error('Get Artist Albums Error', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'status' => 'error',
                'message' => 'Không thể lấy danh sách album: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy thông tin playlists của nghệ sĩ với phân trang
     */
    public function getArtistPlaylists(Request $request)
    {
        try {
            $user = auth()->user();
            
            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Người dùng chưa đăng nhập'
                ], 401);
            }
            
            // Tìm nghệ sĩ thông qua application hoặc liên kết trực tiếp
            $artist = null;
            
            if ($user->role === 'artist') {
                $artistApplication = ArtistApplication::where('user_id', $user->user_id)
                    ->where('status', 'approved')
                    ->latest()
                    ->first();
                
                if ($artistApplication && $artistApplication->artist_id) {
                    $artist = Artist::where('artist_id', $artistApplication->artist_id)->first();
                }
                
                if (!$artist) {
                    $artist = Artist::where('user_id', $user->user_id)->first();
                }
                
                if (!$artist) {
                    return response()->json([
                        'status' => 'error',
                        'message' => 'Không tìm thấy thông tin nghệ sĩ'
                    ], 404);
                }
            }
            
            // Lấy parameters phân trang
            $page = $request->get('page', 1);
            $perPage = $request->get('per_page', 10);
            $search = $request->get('search', '');
            
            // Query playlists của nghệ sĩ với phân trang
            $playlistsQuery = \App\Models\PlaylistArtist::where('artist_id', $artist->artist_id)
                ->with(['tracks' => function($query) {
                    $query->select('tracks.track_id', 'tracks.title', 'tracks.duration', 'tracks.audio_url', 'tracks.trackimage_url');
                }]);

            // Áp dụng tìm kiếm nếu có
            if (!empty($search)) {
                $playlistsQuery->where('title', 'like', "%{$search}%");
            }

            // Phân trang
            $playlists = $playlistsQuery->orderBy('created_at', 'desc')->paginate($perPage, ['*'], 'page', $page);
            
            // Định dạng lại dữ liệu
            $formattedPlaylists = $playlists->getCollection()->map(function($playlist) {
                return [
                    'id' => $playlist->id,
                    'title' => $playlist->title,
                    'description' => $playlist->description,
                    'image_url' => $playlist->image_url,
                    'created_at' => $playlist->created_at,
                    'tracks_count' => $playlist->tracks->count(),
                    'tracks' => $playlist->tracks->map(function($track) {
                        return [
                            'id' => $track->track_id,
                            'title' => $track->title,
                            'duration' => $track->duration,
                            'audio_url' => $track->audio_url,
                            'trackimage_url' => $track->trackimage_url
                        ];
                    })
                ];
            });
            
            return response()->json([
                'success' => true,
                'data' => $formattedPlaylists,
                'pagination' => [
                    'current_page' => $playlists->currentPage(),
                    'per_page' => $playlists->perPage(),
                    'total' => $playlists->total(),
                    'last_page' => $playlists->lastPage(),
                    'from' => $playlists->firstItem(),
                    'to' => $playlists->lastItem(),
                    'has_more_pages' => $playlists->hasMorePages()
                ]
            ]);
            
        } catch (\Exception $e) {
            Log::error('Get Artist Playlists Error', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Không thể lấy danh sách playlist: ' . $e->getMessage()
            ], 500);
        }
    }
} 