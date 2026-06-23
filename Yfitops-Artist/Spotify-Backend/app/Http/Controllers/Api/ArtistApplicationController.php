<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\ArtistApplication;
use App\Models\User;
use App\Models\Artist;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use Pion\Laravel\ChunkUpload\Receiver\FileReceiver;
use Pion\Laravel\ChunkUpload\Handler\HandlerFactory;
use Illuminate\Support\Facades\DB;

class ArtistApplicationController extends Controller
{
    /**
     * Gửi đơn đăng ký trở thành nghệ sĩ
     */
    public function store(Request $request)
    {
        Log::info('Artist application received with data: ' . json_encode($request->all()));
        
        $validator = Validator::make($request->all(), [
            'fullName' => 'required|string|max:100',
            'stageName' => 'nullable|string|max:100',
            'genre' => 'required|string|max:50',
            'email' => 'required|email|max:100',
            'phone' => 'required|string|max:20',
            'social' => 'nullable|string',
            'demoaudioUrl' => 'nullable|string|max:500',
        ]);

        if ($validator->fails()) {
            Log::error('Validation failed: ' . json_encode($validator->errors()));
            return response()->json([
                'message' => 'Thông tin không hợp lệ',
                'errors' => $validator->errors()
            ], 422);
        }

        DB::beginTransaction();
        
        try {
            // Lấy demoaudioUrl từ request
            $demoaudioUrl = $request->input('demoaudioUrl');
            Log::info('demoaudioUrl from request: ' . ($demoaudioUrl ?? 'null'));

            // Nếu không có demoaudioUrl mà có file musicFile thì upload trực tiếp
            if (empty($demoaudioUrl) && $request->hasFile('musicFile')) {
                try {
                    $file = $request->file('musicFile');
                    $extension = $file->getClientOriginalExtension();
                    $fileName = time() . '_' . Str::slug(pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME)) . '.' . $extension;
                    $s3FilePath = 'audio/demotracks/' . $fileName;

                    // Upload file trực tiếp lên S3 mà không chỉ định ACL
                    Storage::disk('s3')->put($s3FilePath, file_get_contents($file));

                    // Lấy URL đầy đủ của file trên S3
                    $demoaudioUrl = Storage::disk('s3')->url($s3FilePath);
                    
                    Log::info('File uploaded to S3 successfully: ' . $demoaudioUrl);
                } catch (\Exception $e) {
                    Log::error('S3 upload error in store method: ' . $e->getMessage());
                    throw new \Exception('Không thể tải lên file demo audio: ' . $e->getMessage());
                }
            }

            // Tạo UUID mới
            $applicationId = (string) Str::uuid();
            
            // Chuẩn bị dữ liệu để insert
            $insertData = [
                'application_id' => $applicationId,
                'user_id' => Auth::id(),
                'full_name' => $request->fullName,
                'genre' => $request->genre,
                'email' => $request->email,
                'phone' => $request->phone,
                'status' => 'pending',
                'created_at' => now(),
                'updated_at' => now()
            ];
            
            // Thêm các trường tùy chọn nếu có
            if ($request->stageName) {
                $insertData['stage_name'] = $request->stageName;
            }
            
            if ($request->social) {
                $insertData['social_media'] = $request->social;
            }
            
            // Thêm URL demo audio nếu có
            if (!empty($demoaudioUrl)) {
                $insertData['demoaudio_url'] = $demoaudioUrl;
                Log::info('Adding demoaudio_url to insert data: ' . $demoaudioUrl);
            }
            
            // Insert vào database
            Log::info('Inserting data into artist_applications: ' . json_encode($insertData));
            DB::table('artist_applications')->insert($insertData);
            
            // Lấy dữ liệu vừa insert để kiểm tra và trả về
            $application = DB::table('artist_applications')->where('application_id', $applicationId)->first();
            Log::info('Inserted application data: ' . json_encode($application));
            
            // Kiểm tra xem demoaudio_url có được lưu đúng không
            if ((empty($application->demoaudio_url) || is_null($application->demoaudio_url)) && !empty($demoaudioUrl)) {
                Log::warning('demoaudio_url not saved correctly. Trying to update directly.');
                DB::table('artist_applications')
                    ->where('application_id', $applicationId)
                    ->update(['demoaudio_url' => $demoaudioUrl]);
                    
                $application = DB::table('artist_applications')->where('application_id', $applicationId)->first();
                Log::info('Updated application data: ' . json_encode($application));
            }
            
            DB::commit();

            return response()->json([
                'message' => 'Đơn đăng ký đã được gửi thành công',
                'application' => $application
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Lỗi khi tạo đơn đăng ký: ' . $e->getMessage());
            Log::error($e->getTraceAsString());
            return response()->json([
                'message' => 'Đã xảy ra lỗi khi gửi đơn đăng ký',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Xử lý upload file demo audio theo chunks
     */
    public function uploadDemo(Request $request)
    {
        try {
            Log::info('Upload demo request received');
            
            // Tạo file receiver
            $receiver = new FileReceiver('musicFile', $request, HandlerFactory::classFromRequest($request));

            // Kiểm tra xem có upload file không
            if ($receiver->isUploaded() === false) {
                Log::error('No file uploaded');
                return response()->json([
                    'message' => 'No file uploaded',
                    'status' => 'error'
                ], 400);
            }

            // Nhận file
            $save = $receiver->receive();
            
            // Kiểm tra xem quá trình upload đã hoàn thành chưa
            if ($save->isFinished()) {
                Log::info('File upload finished, preparing to upload to S3');
                
                // Lấy file tạm thời
                $file = $save->getFile();
                
                // Tạo tên file an toàn
                $fileName = time() . '_' . Str::slug(pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME)) . '.' . $file->getClientOriginalExtension();
                $s3FilePath = 'audio/demotracks/' . $fileName;
                
                try {
                    Log::info('Uploading file to S3: ' . $s3FilePath);
                    
                    // Upload file lên S3 mà không chỉ định ACL
                    Storage::disk('s3')->put($s3FilePath, file_get_contents($file->getRealPath()));
                    
                    // Xóa file tạm sau khi upload
                    unlink($file->getRealPath());
                    
                    // Tạo URL
                    $url = Storage::disk('s3')->url($s3FilePath);
                    
                    Log::info('File successfully uploaded to S3: ' . $url);
                    
                    return response()->json([
                        'message' => 'Upload completed',
                        'status' => 'success',
                        'demoaudio_url' => $url,
                        'filename' => $fileName
                    ]);
                } catch (\Exception $e) {
                    Log::error('S3 upload error: ' . $e->getMessage());
                    return response()->json([
                        'message' => 'S3 upload error: ' . $e->getMessage(),
                        'status' => 'error'
                    ], 500);
                }
            }
            
            // Nếu đang chunking, trả về phần trăm
            $handler = $save->handler();
            return response()->json([
                'message' => 'Chunk uploaded successfully',
                'status' => 'chunking',
                'percentage' => ($handler->getPercentageDone() ?? 0)
            ]);
            
        } catch (\Exception $e) {
            Log::error('Error in uploadDemo: ' . $e->getMessage());
            return response()->json([
                'message' => 'Error processing upload: ' . $e->getMessage(),
                'status' => 'error'
            ], 500);
        }
    }

    /**
     * Lấy đơn đăng ký của người dùng hiện tại
     */
    public function getUserApplications()
    {
        $applications = ArtistApplication::where('user_id', Auth::id())
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'applications' => $applications
        ]);
    }

    /**
     * Lấy danh sách tất cả đơn đăng ký (cho Admin)
     */
    public function index(Request $request)
    {
        try {
            // Lấy các tham số từ request
            $status = $request->input('status', 'pending');
            $perPage = $request->input('perPage', 10);
            $page = $request->input('page', 1);
            $search = $request->input('search', '');
            
            // Log yêu cầu
            Log::info('Admin fetching artist applications', [
                'status' => $status,
                'page' => $page,
                'perPage' => $perPage,
                'search' => $search,
                'user_id' => Auth::id() ? Auth::id() : 'guest',
                'user_email' => Auth::user() ? Auth::user()->email : 'unknown'
            ]);
            
            // Debug: đếm tổng số đơn đăng ký
            $totalApplications = ArtistApplication::count();
            $pendingApplications = ArtistApplication::where('status', 'pending')->count();
            
            Log::info('Application counts before filtering', [
                'total' => $totalApplications,
                'pending' => $pendingApplications
            ]);
            
            // Tạo query
            $query = ArtistApplication::with('user');
            
            // Filter theo status
            if ($status && $status !== 'all') {
                $query->where('status', $status);
            }
            
            // Tìm kiếm theo tên hoặc email
            if ($search) {
                $query->where(function($q) use ($search) {
                    $q->where('full_name', 'like', "%{$search}%")
                      ->orWhere('email', 'like', "%{$search}%")
                      ->orWhere('stage_name', 'like', "%{$search}%");
                });
            }
            
            // Sắp xếp mới nhất trước
            $query->orderBy('created_at', 'desc');
            
            Log::info('Query SQL', [
                'sql' => $query->toSql(),
                'bindings' => $query->getBindings()
            ]);
            
            // Thực hiện truy vấn trước để lấy tổng số
            $totalCount = $query->count();
            Log::info('Total filtered count', ['count' => $totalCount]);
            
            // Phân trang
            $applications = $query->paginate($perPage, ['*'], 'page', $page);
            
            // Debug: log số lượng kết quả trả về
            Log::info('Query results', [
                'count' => $applications->count(),
                'total' => $applications->total(),
                'current_page' => $applications->currentPage(),
                'last_page' => $applications->lastPage()
            ]);
            
            // Nếu không có kết quả, thử lấy tất cả để debug
            if ($applications->count() === 0) {
                $allApplications = ArtistApplication::select('application_id', 'user_id', 'full_name', 'status', 'created_at')->get();
                Log::info('All available applications:', ['count' => $allApplications->count(), 'data' => $allApplications]);
            }
            
            // Modify response để thêm thông tin về file audio
            $applications->getCollection()->transform(function ($application) {
                // Kiểm tra nếu có demoaudio_url
                if ($application->demoaudio_url) {
                    // Đảm bảo URL hợp lệ 
                    if (filter_var($application->demoaudio_url, FILTER_VALIDATE_URL)) {
                        $application->has_demo_audio = true;
                    } else {
                        // Nếu chỉ có tên file, tạo URL đầy đủ
                        $application->demoaudio_url = Storage::disk('s3')->url('audio/demotracks/' . $application->demoaudio_url);
                        $application->has_demo_audio = true;
                    }
                } else {
                    $application->has_demo_audio = false;
                }
                
                return $application;
            });
            
            // Đảm bảo trả về định dạng chuẩn
            return response()->json([
                'data' => $applications->items(),
                'total' => $applications->total(),
                'per_page' => $applications->perPage(),
                'current_page' => $applications->currentPage(),
                'last_page' => $applications->lastPage(),
                'from' => $applications->firstItem(),
                'to' => $applications->lastItem(),
                'debug' => [
                    'status_filter' => $status,
                    'total_before_filter' => $totalApplications,
                    'pending_before_filter' => $pendingApplications,
                    'total_after_filter' => $totalCount
                ]
            ]);
        } catch (\Exception $e) {
            Log::error('Error in admin applications list: ' . $e->getMessage());
            Log::error($e->getTraceAsString());
            return response()->json([
                'message' => 'Đã xảy ra lỗi khi lấy danh sách đơn đăng ký',
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ], 500);
        }
    }

    /**
     * Xem chi tiết đơn đăng ký (cho Admin)
     */
    public function show($id)
    {
        try {
            Log::info('Admin viewing application details: ' . $id);
            
            // Lấy thông tin đơn đăng ký kèm theo thông tin người dùng
            $application = ArtistApplication::with('user')->findOrFail($id);
            
            // Kiểm tra và xử lý demoaudio_url
            if ($application->demoaudio_url) {
                // Kiểm tra xem URL đã đủ hợp lệ chưa
                if (!filter_var($application->demoaudio_url, FILTER_VALIDATE_URL)) {
                    // Nếu chỉ là tên file, tạo URL đầy đủ
                    $application->demoaudio_url = Storage::disk('s3')->url('audio/demotracks/' . $application->demoaudio_url);
                }
                Log::info('Demo audio URL: ' . $application->demoaudio_url);
                $application->has_demo_audio = true;
            } else {
                Log::info('No demo audio URL found for application: ' . $id);
                $application->has_demo_audio = false;
            }
            
            return response()->json($application);
        } catch (\Exception $e) {
            Log::error('Error in application details: ' . $e->getMessage());
            return response()->json([
                'message' => 'Không tìm thấy đơn đăng ký hoặc có lỗi xảy ra',
                'error' => $e->getMessage()
            ], 404);
        }
    }

    /**
     * Phê duyệt hoặc từ chối đơn đăng ký (cho Admin)
     */
    public function updateStatus(Request $request, $id)
    {
        try {
            Log::info('Admin updating application status', [
                'application_id' => $id,
                'request_data' => $request->all(),
                'admin_user_id' => Auth::id()
            ]);
            
            $validator = Validator::make($request->all(), [
                'status' => 'required|in:approved,rejected',
                'admin_notes' => 'nullable|string|max:500'
            ]);
    
            if ($validator->fails()) {
                Log::error('Validation failed when updating application status', [
                    'errors' => $validator->errors()
                ]);
                return response()->json([
                    'message' => 'Thông tin không hợp lệ',
                    'errors' => $validator->errors()
                ], 422);
            }

            DB::beginTransaction();
            
            // Tìm đơn đăng ký
            $application = ArtistApplication::findOrFail($id);
            Log::info('Found application', [
                'application_id' => $application->application_id,
                'current_status' => $application->status
            ]);
            
            // Tìm user
            $user = User::findOrFail($application->user_id);
            Log::info('Found user', [
                'user_id' => $user->user_id,
                'current_role' => $user->role
            ]);
    
            // Cập nhật trạng thái đơn
            $application->status = $request->status;
            $application->admin_notes = $request->admin_notes;
            $application->reviewed_at = now();
            $application->reviewed_by = Auth::id();
    
            if ($request->status === 'approved') {
                // Tạo profile URL theo định dạng mới yfitops.online/artist/profile/{id}
                $uuid = Str::uuid();
                $profileUrl = 'yfitops.online/artist/profile/' . $uuid;
                $application->artist_profile_url = $profileUrl;
    
                // Cập nhật role của user thành artist
                $previousRole = $user->role;
                $user->role = 'artist';
                $user->save();
                
                Log::info('Updated user role', [
                    'user_id' => $user->id,
                    'previous_role' => $previousRole,
                    'new_role' => $user->role
                ]);
    
                // Tạo hoặc cập nhật hồ sơ nghệ sĩ
                $artist = Artist::firstOrNew(['user_id' => $user->id]);
                $artist->artist_id = $artist->artist_id ?? (string) Str::uuid();
                $artist->name = $application->stage_name ?: $application->full_name;
                $artist->bio = 'New artist on Spotify';
                $artist->verified = true;
                
                // Lưu thông tin nghệ sĩ
                $artist->save();
                
                // Liên kết application với artist_id
                $application->artist_id = $artist->artist_id;
                
                Log::info('Artist profile created/updated', [
                    'artist_id' => $artist->artist_id, 
                    'name' => $artist->name,
                    'profile_url' => $profileUrl,
                    'application_id' => $application->application_id
                ]);

                // Gửi email thông báo phê duyệt
                try {
                    // Đặt dữ liệu cho email
                    $emailData = [
                        'name' => $user->display_name ?: $application->full_name,
                        'artist_profile_url' => $profileUrl,
                        'admin_notes' => $request->admin_notes ?: 'Đơn đăng ký của bạn đã được phê duyệt. Bạn hiện đã có thể sử dụng tài khoản nghệ sĩ.'
                    ];
                    
                    // Gửi email sử dụng mailable
                    Mail::to($user->email)->send(new \App\Mail\ArtistApproved($emailData));
                    
                    Log::info('Approval email sent to: ' . $user->email, [
                        'application_id' => $application->application_id
                    ]);
                } catch (\Exception $e) {
                    // Ghi log lỗi nhưng vẫn tiếp tục xử lý
                    Log::error('Failed to send approval email: ' . $e->getMessage(), [
                        'application_id' => $application->application_id,
                        'email' => $user->email
                    ]);
                }
            } else {
                // Gửi email thông báo từ chối
                try {
                    // Đặt dữ liệu cho email
                    $emailData = [
                        'name' => $user->display_name ?: $application->full_name,
                        'admin_notes' => $request->admin_notes ?: 'Đơn đăng ký của bạn đã bị từ chối. Vui lòng xem ghi chú để biết thêm chi tiết.'
                    ];
                    
                    // Gửi email sử dụng mailable
                    Mail::to($user->email)->send(new \App\Mail\ArtistRejected($emailData));
                    
                    Log::info('Rejection email sent to: ' . $user->email, [
                        'application_id' => $application->application_id
                    ]);
                } catch (\Exception $e) {
                    // Ghi log lỗi nhưng vẫn tiếp tục xử lý
                    Log::error('Failed to send rejection email: ' . $e->getMessage(), [
                        'application_id' => $application->application_id,
                        'email' => $user->email
                    ]);
                }
                
                Log::info('Application rejected', [
                    'application_id' => $application->application_id,
                    'reason' => $request->admin_notes
                ]);
            }
    
            $application->save();
            
            DB::commit();
            
            // Trả về thông tin đã cập nhật
            $updatedApplication = ArtistApplication::with('user')->findOrFail($id);
    
            return response()->json([
                'message' => 'Đã cập nhật trạng thái đơn đăng ký thành công',
                'application' => $updatedApplication
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Error updating application status: ' . $e->getMessage());
            Log::error($e->getTraceAsString());
            return response()->json([
                'message' => 'Đã xảy ra lỗi khi cập nhật trạng thái đơn đăng ký',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Kiểm tra URL hồ sơ nghệ sĩ
     */
    public function verifyArtistUrl(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'url' => 'required|string'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'URL không hợp lệ',
                'errors' => $validator->errors()
            ], 422);
        }

        $url = $request->url;
        $user = Auth::user();
        
        if (!$user) {
            return response()->json([
                'verified' => false,
                'message' => 'Bạn cần đăng nhập để xác thực URL nghệ sĩ'
            ], 401);
        }
        
        Log::info('Verifying artist URL', [
            'url' => $url,
            'user_id' => $user->id,
            'user_role' => $user->role
        ]);
        
        // Kiểm tra URL trong đơn đăng ký đã được phê duyệt
        $application = ArtistApplication::where('artist_profile_url', $url)
            ->where('status', 'approved')
            ->first();

        if (!$application) {
            Log::warning('URL không tồn tại hoặc chưa được phê duyệt', ['url' => $url]);
            return response()->json([
                'verified' => false,
                'message' => 'URL không tồn tại hoặc chưa được phê duyệt'
            ]);
        }
        
        // Kiểm tra xem người dùng có quyền truy cập đơn đăng ký này không
        // Cho phép truy cập nếu:
        // 1. Người dùng là chủ đơn đăng ký
        // 2. Người dùng là admin
        // 3. Người dùng có role là artist và đơn đăng ký được gán cho họ
        // 4. Người dùng có role là artist và có artist_id khớp với artist_id trong đơn
        
        $hasAccess = false;
        
        // Trường hợp 1 & 2: User là chủ đơn đăng ký hoặc là admin
        if ($user->id == $application->user_id || $user->role == 'admin') {
            $hasAccess = true;
        } 
        // Trường hợp 3 & 4: User có role artist
        else if ($user->role == 'artist') {
            // Kiểm tra thông tin artist
            $artist = Artist::where('user_id', $user->id)->first();
            
            if ($artist && $application->artist_id && $artist->artist_id == $application->artist_id) {
                $hasAccess = true;
            }
        }
        
        if (!$hasAccess) {
            Log::warning('Người dùng không có quyền truy cập URL này', [
                'url' => $url,
                'user_id' => $user->id,
                'user_role' => $user->role,
                'application_user_id' => $application->user_id,
                'application_artist_id' => $application->artist_id
            ]);
            
            return response()->json([
                'verified' => false,
                'message' => 'Bạn không có quyền truy cập URL này'
            ]);
        }
        
        // Lấy thông tin nghệ sĩ từ application
        $artist = Artist::where('artist_id', $application->artist_id)->first();
        
        if (!$artist) {
            // Nếu không tìm thấy artist, kiểm tra thông tin user
            $appUser = User::find($application->user_id);
            
            if (!$appUser) {
                Log::error('Không tìm thấy thông tin nghệ sĩ', ['application_id' => $application->application_id]);
                return response()->json([
                    'verified' => false,
                    'message' => 'Không tìm thấy thông tin nghệ sĩ'
                ]);
            }
            
            // Tạo hồ sơ nghệ sĩ nếu chưa có
            $artist = Artist::create([
                'artist_id' => Str::uuid(),
                'name' => $application->stage_name ?: $application->full_name,
                'bio' => 'Artist on Spotify',
                'verified' => true,
                'profile_image_url' => $appUser->profile_image_url,
                'user_id' => $user->id // Sử dụng user_id của người đang đăng nhập có role artist
            ]);
            
            // Cập nhật artist_id vào application
            $application->artist_id = $artist->artist_id;
            $application->save();
            
            Log::info('Created new artist profile', ['artist_id' => $artist->artist_id]);
        }
        
        // Lưu thông tin artist_id vào session
        session(['artist_id' => $artist->artist_id]);
        
        Log::info('URL xác thực thành công', [
            'url' => $url,
            'artist_id' => $artist->artist_id,
            'user_id' => $user->id
        ]);
        
        return response()->json([
            'verified' => true,
            'artist_id' => $artist->artist_id,
            'name' => $artist->name,
            'profile_image_url' => $artist->profile_image_url,
            'user_id' => $artist->user_id,
            'message' => 'URL xác thực thành công'
        ]);
    }

    /**
     * Phục vụ file âm nhạc demo từ S3
     * Method này dùng để tương thích với code cũ
     */
    public function getMusic($filename)
    {
        try {
            // Kiểm tra đường dẫn file trên S3
            $s3FilePath = 'audio/demotracks/' . $filename;
            
            // Kiểm tra file có tồn tại trên S3 không
            if (!Storage::disk('s3')->exists($s3FilePath)) {
                Log::error('File not found on S3: ' . $s3FilePath);
                return response()->json(['message' => 'File không tồn tại'], 404);
            }
            
            // Generate URL để redirect
            $url = Storage::disk('s3')->url($s3FilePath);
            
            // Redirect đến URL của file trên S3
            return redirect()->away($url);
            
        } catch (\Exception $e) {
            Log::error('Error serving music file: ' . $e->getMessage());
            return response()->json(['message' => 'Lỗi khi phục vụ file'], 500);
        }
    }

    /**
     * Lấy thống kê số lượng đơn đăng ký (cho Admin)
     */
    public function getStats()
    {
        try {
            $stats = [
                'total' => ArtistApplication::count(),
                'pending' => ArtistApplication::where('status', 'pending')->count(),
                'approved' => ArtistApplication::where('status', 'approved')->count(),
                'rejected' => ArtistApplication::where('status', 'rejected')->count(),
                'today' => ArtistApplication::whereDate('created_at', today())->count(),
                'this_week' => ArtistApplication::whereBetween('created_at', [now()->startOfWeek(), now()->endOfWeek()])->count(),
                'this_month' => ArtistApplication::whereMonth('created_at', now()->month)
                                               ->whereYear('created_at', now()->year)
                                               ->count(),
                'latest' => ArtistApplication::with('user:user_id,name,email')
                                            ->latest()
                                            ->take(5)
                                            ->get(['application_id', 'user_id', 'full_name', 'stage_name', 'status', 'created_at'])
            ];
            
            return response()->json([
                'stats' => $stats
            ]);
        } catch (\Exception $e) {
            Log::error('Error fetching application stats: ' . $e->getMessage());
            return response()->json([
                'message' => 'Đã xảy ra lỗi khi lấy thống kê đơn đăng ký',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy lịch sử xét duyệt đơn đăng ký nghệ sĩ (cho Admin)
     */
    public function getApprovalHistory(Request $request)
    {
        try {
            // Lấy các tham số từ request
            $status = $request->input('status', 'all');
            $perPage = $request->input('perPage', 10);
            $page = $request->input('page', 1);
            $search = $request->input('search', '');
            $dateFrom = $request->input('dateFrom');
            $dateTo = $request->input('dateTo');
            
            // Log yêu cầu để debug
            Log::info('Admin fetching approval history', [
                'status' => $status,
                'page' => $page,
                'perPage' => $perPage,
                'search' => $search,
                'dateFrom' => $dateFrom,
                'dateTo' => $dateTo,
                'admin_id' => Auth::id()
            ]);
            
            // Tạo query - chỉ lấy những đơn đã được xét duyệt (có reviewed_at)
            $query = ArtistApplication::with(['user', 'reviewer'])
                ->whereNotNull('reviewed_at');
            
            // Lọc theo trạng thái
            if ($status && $status !== 'all') {
                $query->where('status', $status);
            }
            
            // Lọc theo ngày xét duyệt
            if ($dateFrom) {
                $query->whereDate('reviewed_at', '>=', $dateFrom);
            }
            
            if ($dateTo) {
                $query->whereDate('reviewed_at', '<=', $dateTo);
            }
            
            // Tìm kiếm theo tên hoặc email
            if ($search) {
                $query->where(function($q) use ($search) {
                    $q->where('full_name', 'like', "%{$search}%")
                      ->orWhere('email', 'like', "%{$search}%")
                      ->orWhere('stage_name', 'like', "%{$search}%")
                      ->orWhereHas('user', function($userQuery) use ($search) {
                          $userQuery->where('name', 'like', "%{$search}%")
                                  ->orWhere('email', 'like', "%{$search}%")
                                  ->orWhere('display_name', 'like', "%{$search}%");
                      });
                });
            }
            
            // Sắp xếp theo ngày xét duyệt mới nhất
            $query->orderBy('reviewed_at', 'desc');
            
            // Log câu truy vấn để debug
            Log::info('SQL query for approval history:', [
                'sql' => $query->toSql(),
                'bindings' => $query->getBindings()
            ]);
            
            // Thực hiện truy vấn với phân trang
            $applications = $query->paginate($perPage, ['*'], 'page', $page);
            
            // Kiểm tra kết quả
            Log::info('Query results:', [
                'count' => $applications->count(),
                'total' => $applications->total()
            ]);
            
            // Định dạng kết quả trả về
            $formattedApplications = $applications->map(function ($application) {
                $userName = $application->user 
                    ? ($application->user->display_name ?: $application->user->name)
                    : $application->full_name;
                    
                $reviewerName = $application->reviewer 
                    ? ($application->reviewer->display_name ?: $application->reviewer->name)
                    : 'Unknown';
                
                return [
                    'application_id' => $application->application_id,
                    'user_id' => $application->user_id,
                    'email' => $application->email,
                    'user_name' => $userName,
                    'full_name' => $application->full_name,
                    'stage_name' => $application->stage_name,
                    'genre' => $application->genre,
                    'status' => $application->status,
                    'status_text' => $application->status === 'approved' ? 'Đã duyệt' : 'Từ chối',
                    'created_at' => $application->created_at->format('d/m/Y H:i:s'),
                    'reviewed_at' => $application->reviewed_at->format('d/m/Y H:i:s'),
                    'reviewer_name' => $reviewerName,
                    'admin_notes' => $application->admin_notes,
                    'has_demo_audio' => !empty($application->demoaudio_url),
                    'demoaudio_url' => $application->demoaudio_url
                ];
            });
            
            return response()->json([
                'data' => $formattedApplications,
                'total' => $applications->total(),
                'per_page' => $applications->perPage(),
                'current_page' => $applications->currentPage(),
                'last_page' => $applications->lastPage(),
                'from' => $applications->firstItem(),
                'to' => $applications->lastItem()
            ]);
            
        } catch (\Exception $e) {
            Log::error('Error fetching approval history: ' . $e->getMessage());
            Log::error($e->getTraceAsString());
            return response()->json([
                'message' => 'Đã xảy ra lỗi khi lấy lịch sử xét duyệt',
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ], 500);
        }
    }
    
    /**
     * Lấy danh sách tất cả nghệ sĩ (cho Admin)
     */
    public function getAllArtists(Request $request)
    {
        try {
            // Lấy các tham số từ request
            $perPage = $request->input('perPage', 10);
            $page = $request->input('page', 1);
            $search = $request->input('search', '');
            $sortBy = $request->input('sortBy', 'created_at');
            $sortOrder = $request->input('sortOrder', 'desc');
            
            Log::info('Admin fetching artists list', [
                'page' => $page,
                'perPage' => $perPage,
                'search' => $search,
                'sortBy' => $sortBy,
                'sortOrder' => $sortOrder,
                'user_id' => Auth::id() ? Auth::id() : 'guest'
            ]);
            
            // Tạo query lấy danh sách nghệ sĩ từ bảng artists
            $query = Artist::with(['user:user_id,email,created_at']);
            
            // Tìm kiếm theo tên nghệ sĩ
            if ($search) {
                $query->where('name', 'like', "%{$search}%");
            }
            
            // Sắp xếp kết quả
            if ($sortBy && in_array($sortBy, ['name', 'created_at'])) {
                $query->orderBy($sortBy, $sortOrder === 'asc' ? 'asc' : 'desc');
            } else {
                $query->orderBy('created_at', 'desc');
            }
            
            // Thực hiện truy vấn với phân trang
            $artists = $query->paginate($perPage, ['*'], 'page', $page);
            
            // Định dạng kết quả trả về
            $artists->getCollection()->transform(function ($artist) {
                // Đếm số lượng bài hát của nghệ sĩ
                $trackCount = $artist->tracks()->count();
                
                // Định dạng lại thông tin trả về
                return [
                    'artist_id' => $artist->artist_id,
                    'name' => $artist->name,
                    'bio' => $artist->bio,
                    'verified' => $artist->verified,
                    'profile_image_url' => $artist->profile_image_url,
                    'email' => $artist->user ? $artist->user->email : 'Unknown',
                    'user_id' => $artist->user_id,
                    'track_count' => $trackCount,
                    'created_at' => $artist->created_at ? $artist->created_at->format('d/m/Y') : null,
                    'joined_date' => $artist->user && $artist->user->created_at 
                        ? $artist->user->created_at->format('d/m/Y') 
                        : ($artist->created_at ? $artist->created_at->format('d/m/Y') : null)
                ];
            });
            
            return response()->json([
                'data' => $artists->items(),
                'total' => $artists->total(),
                'per_page' => $artists->perPage(),
                'current_page' => $artists->currentPage(),
                'last_page' => $artists->lastPage(),
                'from' => $artists->firstItem(),
                'to' => $artists->lastItem()
            ]);
            
        } catch (\Exception $e) {
            Log::error('Error fetching artists list: ' . $e->getMessage());
            Log::error($e->getTraceAsString());
            return response()->json([
                'message' => 'Đã xảy ra lỗi khi lấy danh sách nghệ sĩ',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Kiểm tra tính khả dụng của tên nghệ sĩ
     */
    public function checkNameAvailability(Request $request)
    {
        try {
            $validator = Validator::make($request->all(), [
                'name' => 'required|string|max:100',
                'type' => 'required|in:full_name,stage_name'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'available' => false,
                    'message' => 'Dữ liệu không hợp lệ',
                    'errors' => $validator->errors()
                ], 422);
            }

            $name = trim($request->name);
            $type = $request->type;
            $currentUserId = Auth::id();
            
            // Lấy thông tin user hiện tại
            $currentUser = Auth::user();
            
            // Kiểm tra trong bảng artist_applications (case-insensitive) - loại trừ user hiện tại
            $existsInApplications = false;
            if ($type === 'full_name') {
                $existsInApplications = DB::table('artist_applications')
                    ->whereRaw('LOWER(full_name) = ?', [strtolower($name)])
                    ->where('user_id', '!=', $currentUserId)
                    ->exists();
            } else {
                $existsInApplications = DB::table('artist_applications')
                    ->whereRaw('LOWER(stage_name) = ?', [strtolower($name)])
                    ->where('user_id', '!=', $currentUserId)
                    ->exists();
            }
            
            // Kiểm tra trong bảng artists (case-insensitive) - loại trừ artist của user hiện tại
            $existsInArtists = DB::table('artists')
                ->whereRaw('LOWER(name) = ?', [strtolower($name)])
                ->where('user_id', '!=', $currentUserId)
                ->exists();
            
            // Kiểm tra trong bảng users với display_name (case-insensitive) - loại trừ user hiện tại
            $existsInUsers = DB::table('users')
                ->whereRaw('LOWER(display_name) = ?', [strtolower($name)])
                ->where('user_id', '!=', $currentUserId)
                ->exists();

            $isAvailable = !($existsInApplications || $existsInArtists || $existsInUsers);
            
            // Kiểm tra xem tên này có phải là tên của user hiện tại không
            $isOwnName = false;
            if ($currentUser) {
                $isOwnName = (strtolower($currentUser->display_name) === strtolower($name)) ||
                           (strtolower($currentUser->name) === strtolower($name));
            }
            
            Log::info('Name availability check', [
                'name' => $name,
                'type' => $type,
                'current_user_id' => $currentUserId,
                'exists_in_applications' => $existsInApplications,
                'exists_in_artists' => $existsInArtists,
                'exists_in_users' => $existsInUsers,
                'is_own_name' => $isOwnName,
                'is_available' => $isAvailable
            ]);

            // Tùy chỉnh thông báo
            $message = '';
            if ($isAvailable) {
                if ($isOwnName) {
                    $message = 'Đây là tên của bạn, có thể sử dụng';
                } else {
                    $message = 'Tên này có thể sử dụng';
                }
            } else {
                $message = 'Tên này đã được sử dụng, vui lòng chọn tên khác';
            }

            return response()->json([
                'available' => $isAvailable,
                'message' => $message,
                'name' => $name,
                'type' => $type,
                'is_own_name' => $isOwnName
            ]);

        } catch (\Exception $e) {
            Log::error('Error checking name availability: ' . $e->getMessage());
            return response()->json([
                'available' => false,
                'message' => 'Đã xảy ra lỗi khi kiểm tra tên',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Kiểm tra tính khả dụng của email
     */
    public function checkEmailAvailability(Request $request)
    {
        try {
            $validator = Validator::make($request->all(), [
                'email' => 'required|email|max:100'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'available' => false,
                    'message' => 'Email không hợp lệ',
                    'errors' => $validator->errors()
                ], 422);
            }

            $email = trim(strtolower($request->email));
            $currentUserId = Auth::id();
            
            // Lấy thông tin user hiện tại
            $currentUser = Auth::user();
            
            // Kiểm tra trong bảng artist_applications (case-insensitive) - loại trừ user hiện tại
            $existsInApplications = DB::table('artist_applications')
                ->whereRaw('LOWER(email) = ?', [$email])
                ->where('user_id', '!=', $currentUserId)
                ->exists();
            
            // Kiểm tra trong bảng users (case-insensitive) - loại trừ user hiện tại
            $existsInUsers = DB::table('users')
                ->whereRaw('LOWER(email) = ?', [$email])
                ->where('user_id', '!=', $currentUserId)
                ->exists();

            $isAvailable = !($existsInApplications || $existsInUsers);
            
            // Kiểm tra xem email này có phải của user hiện tại không
            $isOwnEmail = false;
            if ($currentUser) {
                $isOwnEmail = (strtolower($currentUser->email) === $email);
            }
            
            Log::info('Email availability check', [
                'email' => $email,
                'current_user_id' => $currentUserId,
                'exists_in_applications' => $existsInApplications,
                'exists_in_users' => $existsInUsers,
                'is_own_email' => $isOwnEmail,
                'is_available' => $isAvailable
            ]);

            // Tùy chỉnh thông báo
            $message = '';
            if ($isAvailable) {
                if ($isOwnEmail) {
                    $message = 'Đây là email của bạn, có thể sử dụng';
                } else {
                    $message = 'Email này có thể sử dụng';
                }
            } else {
                $message = 'Email này đã được sử dụng, vui lòng chọn email khác';
            }

            return response()->json([
                'available' => $isAvailable,
                'message' => $message,
                'email' => $email,
                'is_own_email' => $isOwnEmail
            ]);

        } catch (\Exception $e) {
            Log::error('Error checking email availability: ' . $e->getMessage());
            return response()->json([
                'available' => false,
                'message' => 'Đã xảy ra lỗi khi kiểm tra email',
                'error' => $e->getMessage()
            ], 500);
        }
    }
} 