<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\AlbumArtist;
use App\Models\Artist;
use App\Models\Track;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Log;

class AlbumController extends Controller
{
    /**
     * Upload ảnh album lên Amazon S3
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function uploadImage(Request $request)
    {
        try {
            // Lấy thông tin user đang đăng nhập
            $user = Auth::user();
            
            Log::info('Upload album image request', [
                'user_id' => $user ? $user->user_id : 'not authenticated',
                'user_role' => $user ? $user->role : 'none'
            ]);
            
            // Kiểm tra xem user có phải là nghệ sĩ không
            if (!$user || $user->role !== 'artist') {
                Log::warning('Upload attempt by non-artist user', [
                    'user_id' => $user ? $user->user_id : 'not authenticated',
                    'user_role' => $user ? $user->role : 'none'
                ]);
                
                return response()->json([
                    'success' => false,
                    'message' => 'Chỉ nghệ sĩ mới có thể tải lên ảnh album'
                ], 403);
            }
            
            // Validate file upload
            $validator = Validator::make($request->all(), [
                'image' => 'required|image|mimes:jpeg,png,jpg,gif|max:2048',
            ]);
            
            if ($validator->fails()) {
                Log::warning('Image validation failed', [
                    'errors' => $validator->errors()->toArray()
                ]);
                
                return response()->json([
                    'success' => false,
                    'message' => 'File không hợp lệ',
                    'errors' => $validator->errors()
                ], 422);
            }
            
            if (!$request->hasFile('image')) {
                Log::warning('No image found in request');
                
                return response()->json([
                    'success' => false,
                    'message' => 'Không tìm thấy file ảnh'
                ], 400);
            }
            
            $image = $request->file('image');
            
            // Tạo tên file độc đáo cho từng album
            // Thêm prefix 'album_' để phân biệt với ảnh playlist
            $fileName = 'album_' . time() . '_' . Str::random(10) . '.' . $image->getClientOriginalExtension();
            
            // Tạo đường dẫn thư mục cho album - giữ nguyên đường dẫn
            $folderPath = 'images/albumartistimage';
            
            Log::info('Uploading album image', [
                'user_id' => $user->user_id,
                'folder_path' => $folderPath,
                'filename' => $fileName,
                'mime_type' => $image->getMimeType(),
                'size' => $image->getSize(),
                'token' => request()->bearerToken() ? 'Bearer token present' : 'No bearer token'
            ]);
            
            // Upload file lên S3 với đường dẫn mới
            $path = $image->storeAs($folderPath, $fileName, 's3');
            
            // Lấy URL của file
            $imageUrl = Storage::disk('s3')->url($path);
            
            Log::info('Album image uploaded successfully', [
                'image_url' => $imageUrl
            ]);
            
            return response()->json([
                'success' => true,
                'message' => 'Tải lên ảnh thành công',
                'image_url' => $imageUrl
            ]);
            
        } catch (\Exception $e) {
            Log::error('Error uploading album image: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Đã xảy ra lỗi khi tải lên ảnh',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy danh sách album của nghệ sĩ
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\Response
     */
    public function getArtistAlbums(Request $request)
    {
        // Kiểm tra xem người dùng có đăng nhập không
        $user = Auth::user();
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Bạn cần đăng nhập để xem album.'
            ], 401);
        }

        try {
            // Log thông tin user đang thực hiện request
            Log::info('getArtistAlbums request từ user', [
                'user_id' => $user->user_id,
                'email' => $user->email,
                'role' => $user->role
            ]);
            
            // Tìm artist_id từ bảng artists dựa trên user_id
            $artist = Artist::where('user_id', $user->user_id)->first();
            
            if (!$artist) {
                Log::error('Không tìm thấy artist cho user hiện tại', [
                    'user_id' => $user->user_id
                ]);
                return response()->json([
                    'success' => false,
                    'message' => 'Không tìm thấy thông tin nghệ sĩ'
                ], 404);
            }
            
            $artistId = $artist->artist_id;
            
            // Log thông tin query để debug
            Log::info('Getting artist albums', [
                'user_id' => $user->user_id,
                'artist_id' => $artistId
            ]);
            
            try {
                // Lấy danh sách album của nghệ sĩ (không kèm tracks trước để tránh lỗi)
                $albums = AlbumArtist::where('artist_id', $artistId)->get();
                
                // Log số lượng album tìm thấy
                Log::info('Tìm thấy albums', [
                    'count' => count($albums),
                    'album_ids' => $albums->pluck('id')->toArray()
                ]);
                
                // Nếu có albums, lấy thêm thông tin tracks
                if ($albums->count() > 0) {
                    foreach ($albums as $album) {
                        try {
                            // Lấy tracks cho từng album
                            $tracks = DB::table('album_artist_content')
                                ->join('tracks', 'album_artist_content.track_id', '=', 'tracks.track_id')
                                ->where('album_artist_content.album_id', $album->id)
                                ->select('tracks.track_id', 'tracks.title', 'tracks.duration', 'tracks.audio_url', 'tracks.trackimage_url')
                                ->orderBy('album_artist_content.order')
                                ->get();
                            
                            // Gán tracks cho album
                            $album->tracks = $tracks;
                            $album->tracks_count = count($tracks);
                            
                            Log::info('Tracks cho album', [
                                'album_id' => $album->id,
                                'tracks_count' => count($tracks)
                            ]);
                        } catch (\Exception $trackException) {
                            Log::error('Lỗi khi lấy tracks cho album', [
                                'album_id' => $album->id,
                                'error' => $trackException->getMessage(),
                                'trace' => $trackException->getTraceAsString()
                            ]);
                            // Để tránh lỗi toàn bộ request, chỉ log lỗi và tiếp tục
                            $album->tracks = [];
                            $album->tracks_count = 0;
                        }
                    }
                }
            } catch (\Exception $albumException) {
                Log::error('Lỗi khi truy vấn albums', [
                    'error' => $albumException->getMessage(),
                    'trace' => $albumException->getTraceAsString()
                ]);
                
                return response()->json([
                    'success' => false,
                    'message' => 'Có lỗi xảy ra khi truy vấn album: ' . $albumException->getMessage()
                ], 500);
            }

            return response()->json([
                'success' => true,
                'data' => $albums
            ]);
        } catch (\Exception $e) {
            Log::error('Error fetching artist albums', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Có lỗi xảy ra khi lấy danh sách album: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Tạo album mới cho nghệ sĩ
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\Response
     */
    public function store(Request $request)
    {
        // Kiểm tra xem người dùng có đăng nhập không
        $user = Auth::user();
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Bạn cần đăng nhập để tạo album.'
            ], 401);
        }
        
        // Kiểm tra xem user có phải là nghệ sĩ không
        if ($user->role !== 'artist') {
            return response()->json([
                'success' => false,
                'message' => 'Chỉ nghệ sĩ mới có thể tạo album'
            ], 403);
        }
        
        Log::info('Bắt đầu tạo album mới', [
            'user_id' => $user->user_id,
            'user_role' => $user->role,
            'request_data' => $request->all()
        ]);

        // Xác thực dữ liệu đầu vào
        $validator = Validator::make($request->all(), [
            'title' => 'required|string|max:100',
            'description' => 'nullable|string',
            'image_url' => 'nullable|string|max:255',
            'track_ids' => 'required|array|min:1',
            'track_ids.*' => 'required|string|exists:tracks,track_id',
        ]);

        if ($validator->fails()) {
            Log::error('Lỗi validate dữ liệu album', [
                'errors' => $validator->errors()->toArray()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Dữ liệu không hợp lệ',
                'errors' => $validator->errors()
            ], 422);
        }

        // Bắt đầu transaction để đảm bảo tính nhất quán dữ liệu
        DB::beginTransaction();
        try {
            // Tìm artist_id từ bảng artists dựa trên user_id
            $artist = Artist::where('user_id', $user->user_id)->first();
            
            if (!$artist) {
                Log::error('Không tìm thấy artist cho user hiện tại', [
                    'user_id' => $user->user_id
                ]);
                return response()->json([
                    'success' => false,
                    'message' => 'Không tìm thấy thông tin nghệ sĩ'
                ], 404);
            }
            
            $artistId = $artist->artist_id;
            
            // Log thông tin artist_id được sử dụng
            Log::info('Sử dụng artist_id cho album', [
                'artist_id' => $artistId,
                'user_id' => $user->user_id
            ]);
            
            // Tạo album mới
            $album = new AlbumArtist();
            $album->id = (string) Str::uuid(); // Đảm bảo tạo UUID cho album
            $album->title = $request->title;
            $album->description = $request->description;
            $album->image_url = $request->image_url;
            $album->artist_id = $artistId;
            
            Log::info('Đang lưu album', [
                'album_data' => [
                    'id' => $album->id,
                    'title' => $album->title,
                    'artist_id' => $album->artist_id
                ]
            ]);
            
            $album->save();

            // Thêm các track vào album
            $trackIds = $request->track_ids;
            
            Log::info('Đang thêm tracks vào album', [
                'album_id' => $album->id,
                'track_count' => count($trackIds)
            ]);
            
            // Xác thực các track trước khi thêm vào
            $tracks = Track::whereIn('track_id', $trackIds)->get();
            if ($tracks->count() !== count($trackIds)) {
                DB::rollBack();
                
                Log::error('Có track_id không tồn tại', [
                    'requested_tracks' => $trackIds,
                    'found_tracks' => $tracks->pluck('track_id')->toArray()
                ]);
                
                return response()->json([
                    'success' => false,
                    'message' => 'Một số track_id không tồn tại',
                    'invalid_tracks' => array_diff($trackIds, $tracks->pluck('track_id')->toArray())
                ], 422);
            }
            
            // Thêm các track vào album
            foreach ($trackIds as $index => $trackId) {
                DB::table('album_artist_content')->insert([
                    'album_id' => $album->id,
                    'track_id' => $trackId,
                    'order' => $index + 1
                ]);
                
                Log::info('Đã thêm track vào album', [
                    'album_id' => $album->id,
                    'track_id' => $trackId,
                    'order' => $index + 1
                ]);
            }

            // Commit transaction khi tất cả đều thành công
            DB::commit();

            // Lấy album với tracks đã tạo
            $createdAlbum = AlbumArtist::with(['tracks' => function($query) {
                $query->select('tracks.track_id', 'tracks.title', 'tracks.duration', 'tracks.audio_url', 'tracks.trackimage_url');
            }])->find($album->id);

            return response()->json([
                'success' => true,
                'message' => 'Album đã được tạo thành công',
                'data' => $createdAlbum
            ], 201);
        } catch (\Exception $e) {
            // Rollback transaction nếu có lỗi
            DB::rollBack();
            
            Log::error('Lỗi khi tạo album', [
                'error' => $e->getMessage(),
                'line' => $e->getLine(),
                'file' => $e->getFile(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Có lỗi xảy ra khi tạo album: ' . $e->getMessage(),
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Cập nhật album
     */
    public function update(Request $request, $id)
    {
        try {
            $user = Auth::user();
            if (!$user || $user->role !== 'artist') {
                return response()->json([
                    'success' => false,
                    'message' => 'Chỉ nghệ sĩ mới có thể cập nhật album'
                ], 403);
            }

            // Tìm album
            $album = AlbumArtist::find($id);
            if (!$album) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không tìm thấy album'
                ], 404);
            }

            // Kiểm tra quyền sở hữu
            $artist = Artist::where('user_id', $user->user_id)->first();
            if (!$artist || $album->artist_id !== $artist->artist_id) {
                return response()->json([
                    'success' => false,
                    'message' => 'Bạn không có quyền cập nhật album này'
                ], 403);
            }

            // Validate dữ liệu
            $validator = Validator::make($request->all(), [
                'title' => 'required|string|max:100',
                'description' => 'nullable|string',
                'image_url' => 'nullable|string|max:255',
                'track_ids' => 'required|array|min:1',
                'track_ids.*' => 'required|string|exists:tracks,track_id',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Dữ liệu không hợp lệ',
                    'errors' => $validator->errors()
                ], 422);
            }

            DB::beginTransaction();

            // Cập nhật thông tin album
            $album->update([
                'title' => $request->title,
                'description' => $request->description,
                'image_url' => $request->image_url,
            ]);

            // Lấy tracks hiện tại trong album
            $currentTrackIds = DB::table('album_artist_content')
                ->where('album_id', $album->id)
                ->pluck('track_id')
                ->toArray();

            $newTrackIds = $request->track_ids;

            // Tìm tracks cần xóa (có trong album nhưng không có trong danh sách mới)
            $tracksToRemove = array_diff($currentTrackIds, $newTrackIds);
            
            // Tìm tracks cần thêm (có trong danh sách mới nhưng không có trong album)
            $tracksToAdd = array_diff($newTrackIds, $currentTrackIds);

            // Xóa tracks không còn được chọn
            if (!empty($tracksToRemove)) {
                DB::table('album_artist_content')
                    ->where('album_id', $album->id)
                    ->whereIn('track_id', $tracksToRemove)
                    ->delete();
            }

            // Thêm tracks mới được chọn
            foreach ($tracksToAdd as $trackId) {
                // Tìm order tiếp theo
                $maxOrder = DB::table('album_artist_content')
                    ->where('album_id', $album->id)
                    ->max('order') ?? 0;
                
                DB::table('album_artist_content')->insert([
                    'album_id' => $album->id,
                    'track_id' => $trackId,
                    'order' => $maxOrder + 1
                ]);
            }

            // Cập nhật lại order theo thứ tự trong request
            foreach ($newTrackIds as $index => $trackId) {
                DB::table('album_artist_content')
                    ->where('album_id', $album->id)
                    ->where('track_id', $trackId)
                    ->update(['order' => $index + 1]);
            }

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Cập nhật album thành công',
                'data' => $album
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Lỗi khi cập nhật album: ' . $e->getMessage());
            
            return response()->json([
                'success' => false,
                'message' => 'Đã xảy ra lỗi khi cập nhật album',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Xóa album
     */
    public function destroy($id)
    {
        try {
            $user = Auth::user();
            if (!$user || $user->role !== 'artist') {
                return response()->json([
                    'success' => false,
                    'message' => 'Chỉ nghệ sĩ mới có thể xóa album'
                ], 403);
            }

            // Tìm album
            $album = AlbumArtist::find($id);
            if (!$album) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không tìm thấy album'
                ], 404);
            }

            // Kiểm tra quyền sở hữu
            $artist = Artist::where('user_id', $user->user_id)->first();
            if (!$artist || $album->artist_id !== $artist->artist_id) {
                return response()->json([
                    'success' => false,
                    'message' => 'Bạn không có quyền xóa album này'
                ], 403);
            }

            DB::beginTransaction();

            // Xóa tracks trong album
            DB::table('album_artist_content')
                ->where('album_id', $album->id)
                ->delete();

            // Xóa album
            $album->delete();

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Xóa album thành công'
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Lỗi khi xóa album: ' . $e->getMessage());
            
            return response()->json([
                'success' => false,
                'message' => 'Đã xảy ra lỗi khi xóa album',
                'error' => $e->getMessage()
            ], 500);
        }
    }
} 