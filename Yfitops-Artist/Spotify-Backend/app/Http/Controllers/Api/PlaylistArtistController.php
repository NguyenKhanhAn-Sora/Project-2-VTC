<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\PlaylistArtist;
use App\Models\Track;
use App\Models\Artist;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Log;

class PlaylistArtistController extends Controller
{
    /**
     * Upload ảnh playlist lên Amazon S3
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function uploadImage(Request $request)
    {
        try {
            // Lấy thông tin user đang đăng nhập
            $user = Auth::user();
            
            Log::info('Upload playlist image request', [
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
                    'message' => 'Chỉ nghệ sĩ mới có thể tải lên ảnh playlist'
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
            
            // Tạo tên file độc đáo cho từng playlist
            // Sử dụng user_id trong tên thư mục để tạo không gian lưu trữ riêng cho mỗi nghệ sĩ
            // Thêm prefix 'playlist_' để phân biệt với ảnh album
            $fileName = 'playlist_' . time() . '_' . Str::random(10) . '.' . $image->getClientOriginalExtension();
            
            // Tạo đường dẫn thư mục cho playlist
            $folderPath = 'images/playlistartistimage';
            
            Log::info('Uploading playlist image', [
                'user_id' => $user->user_id,
                'folder_path' => $folderPath,
                'filename' => $fileName,
                'mime_type' => $image->getMimeType(),
                'size' => $image->getSize()
            ]);
            
            // Upload file lên S3 với đường dẫn mới
            $path = $image->storeAs($folderPath, $fileName, 's3');
            
            // Lấy URL của file
            $imageUrl = Storage::disk('s3')->url($path);
            
            Log::info('Playlist image uploaded successfully', [
                'image_url' => $imageUrl
            ]);
            
            return response()->json([
                'success' => true,
                'message' => 'Tải lên ảnh thành công',
                'image_url' => $imageUrl
            ]);
            
        } catch (\Exception $e) {
            Log::error('Error uploading playlist image: ' . $e->getMessage(), [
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
     * Lấy danh sách playlist của nghệ sĩ
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\Response
     */
    public function getArtistPlaylists(Request $request)
    {
        // Kiểm tra xem người dùng có đăng nhập không
        $user = Auth::user();
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Bạn cần đăng nhập để xem playlist.'
            ], 401);
        }

        try {
            // Log thông tin user đang thực hiện request
            Log::info('getArtistPlaylists request từ user', [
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
            Log::info('Getting artist playlists', [
                'user_id' => $user->user_id,
                'artist_id' => $artistId
            ]);
            
            try {
                // Lấy danh sách playlist của nghệ sĩ (không kèm tracks trước để tránh lỗi)
                $playlists = PlaylistArtist::where('artist_id', $artistId)->get();
                
                // Log số lượng playlist tìm thấy
                Log::info('Tìm thấy playlists', [
                    'count' => count($playlists),
                    'playlist_ids' => $playlists->pluck('id')->toArray()
                ]);
                
                // Nếu có playlists, lấy thêm thông tin tracks
                if ($playlists->count() > 0) {
                    foreach ($playlists as $playlist) {
                        try {
                            // Lấy tracks cho từng playlist
                            $tracks = DB::table('playlist_artist_content')
                                ->join('tracks', 'playlist_artist_content.track_id', '=', 'tracks.track_id')
                                ->where('playlist_artist_content.playlist_id', $playlist->id)
                                ->select('tracks.track_id', 'tracks.title', 'tracks.duration', 'tracks.audio_url', 'tracks.trackimage_url')
                                ->orderBy('playlist_artist_content.order')
                                ->get();
                            
                            // Gán tracks cho playlist
                            $playlist->tracks = $tracks;
                            $playlist->tracks_count = count($tracks);
                            
                            Log::info('Tracks cho playlist', [
                                'playlist_id' => $playlist->id,
                                'tracks_count' => count($tracks)
                            ]);
                        } catch (\Exception $trackException) {
                            Log::error('Lỗi khi lấy tracks cho playlist', [
                                'playlist_id' => $playlist->id,
                                'error' => $trackException->getMessage(),
                                'trace' => $trackException->getTraceAsString()
                            ]);
                            // Để tránh lỗi toàn bộ request, chỉ log lỗi và tiếp tục
                            $playlist->tracks = [];
                            $playlist->tracks_count = 0;
                        }
                    }
                }
            } catch (\Exception $playlistException) {
                Log::error('Lỗi khi truy vấn playlists', [
                    'error' => $playlistException->getMessage(),
                    'trace' => $playlistException->getTraceAsString()
                ]);
                
                return response()->json([
                    'success' => false,
                    'message' => 'Có lỗi xảy ra khi truy vấn playlist: ' . $playlistException->getMessage()
                ], 500);
            }

            return response()->json([
                'success' => true,
                'data' => $playlists
            ]);
        } catch (\Exception $e) {
            Log::error('Error fetching artist playlists', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Có lỗi xảy ra khi lấy danh sách playlist: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Tạo playlist mới cho nghệ sĩ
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
                'message' => 'Bạn cần đăng nhập để tạo playlist.'
            ], 401);
        }
        
        // Kiểm tra xem user có phải là nghệ sĩ không
        if ($user->role !== 'artist') {
            return response()->json([
                'success' => false,
                'message' => 'Chỉ nghệ sĩ mới có thể tạo playlist'
            ], 403);
        }
        
        Log::info('Bắt đầu tạo playlist mới', [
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
            Log::error('Lỗi validate dữ liệu playlist', [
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
            Log::info('Sử dụng artist_id cho playlist', [
                'artist_id' => $artistId,
                'user_id' => $user->user_id
            ]);
            
            // Tạo playlist mới
            $playlist = new PlaylistArtist();
            $playlist->id = (string) Str::uuid(); // Đảm bảo tạo UUID cho playlist
            $playlist->title = $request->title;
            $playlist->description = $request->description;
            $playlist->image_url = $request->image_url;
            $playlist->artist_id = $artistId;
            
            Log::info('Đang lưu playlist', [
                'playlist_data' => [
                    'id' => $playlist->id,
                    'title' => $playlist->title,
                    'artist_id' => $playlist->artist_id
                ]
            ]);
            
            $playlist->save();

            // Thêm các track vào playlist
            $trackIds = $request->track_ids;
            
            Log::info('Đang thêm tracks vào playlist', [
                'playlist_id' => $playlist->id,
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
            
            // Thêm các track vào playlist
            foreach ($trackIds as $index => $trackId) {
                DB::table('playlist_artist_content')->insert([
                    'playlist_id' => $playlist->id,
                    'track_id' => $trackId,
                    'order' => $index + 1
                ]);
                
                Log::info('Đã thêm track vào playlist', [
                    'playlist_id' => $playlist->id,
                    'track_id' => $trackId,
                    'order' => $index + 1
                ]);
            }

            // Commit transaction khi tất cả đều thành công
            DB::commit();

            // Lấy playlist với tracks đã tạo
            $createdPlaylist = PlaylistArtist::with(['tracks' => function($query) {
                $query->select('tracks.track_id', 'tracks.title', 'tracks.duration', 'tracks.audio_url', 'tracks.trackimage_url');
            }])->find($playlist->id);

            return response()->json([
                'success' => true,
                'message' => 'Playlist đã được tạo thành công',
                'data' => $createdPlaylist
            ], 201);
        } catch (\Exception $e) {
            // Rollback transaction nếu có lỗi
            DB::rollBack();
            
            Log::error('Lỗi khi tạo playlist', [
                'error' => $e->getMessage(),
                'line' => $e->getLine(),
                'file' => $e->getFile(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Có lỗi xảy ra khi tạo playlist: ' . $e->getMessage(),
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Cập nhật playlist
     */
    public function update(Request $request, $id)
    {
        try {
            $user = Auth::user();
            if (!$user || $user->role !== 'artist') {
                return response()->json([
                    'success' => false,
                    'message' => 'Chỉ nghệ sĩ mới có thể cập nhật playlist'
                ], 403);
            }

            // Tìm playlist
            $playlist = PlaylistArtist::find($id);
            if (!$playlist) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không tìm thấy playlist'
                ], 404);
            }

            // Kiểm tra quyền sở hữu
            $artist = Artist::where('user_id', $user->user_id)->first();
            if (!$artist || $playlist->artist_id !== $artist->artist_id) {
                return response()->json([
                    'success' => false,
                    'message' => 'Bạn không có quyền cập nhật playlist này'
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

            // Cập nhật thông tin playlist
            $playlist->update([
                'title' => $request->title,
                'description' => $request->description,
                'image_url' => $request->image_url,
            ]);

            // Lấy tracks hiện tại trong playlist
            $currentTrackIds = DB::table('playlist_artist_content')
                ->where('playlist_id', $playlist->id)
                ->pluck('track_id')
                ->toArray();

            $newTrackIds = $request->track_ids;

            // Tìm tracks cần xóa (có trong playlist nhưng không có trong danh sách mới)
            $tracksToRemove = array_diff($currentTrackIds, $newTrackIds);
            
            // Tìm tracks cần thêm (có trong danh sách mới nhưng không có trong playlist)
            $tracksToAdd = array_diff($newTrackIds, $currentTrackIds);

            // Xóa tracks không còn được chọn
            if (!empty($tracksToRemove)) {
                DB::table('playlist_artist_content')
                    ->where('playlist_id', $playlist->id)
                    ->whereIn('track_id', $tracksToRemove)
                    ->delete();
            }

            // Thêm tracks mới được chọn
            foreach ($tracksToAdd as $trackId) {
                // Tìm order tiếp theo
                $maxOrder = DB::table('playlist_artist_content')
                    ->where('playlist_id', $playlist->id)
                    ->max('order') ?? 0;
                
                DB::table('playlist_artist_content')->insert([
                    'playlist_id' => $playlist->id,
                    'track_id' => $trackId,
                    'order' => $maxOrder + 1
                ]);
            }

            // Cập nhật lại order theo thứ tự trong request
            foreach ($newTrackIds as $index => $trackId) {
                DB::table('playlist_artist_content')
                    ->where('playlist_id', $playlist->id)
                    ->where('track_id', $trackId)
                    ->update(['order' => $index + 1]);
            }

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Cập nhật playlist thành công',
                'data' => $playlist
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Lỗi khi cập nhật playlist: ' . $e->getMessage());
            
            return response()->json([
                'success' => false,
                'message' => 'Đã xảy ra lỗi khi cập nhật playlist',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Xóa playlist
     */
    public function destroy($id)
    {
        try {
            $user = Auth::user();
            if (!$user || $user->role !== 'artist') {
                return response()->json([
                    'success' => false,
                    'message' => 'Chỉ nghệ sĩ mới có thể xóa playlist'
                ], 403);
            }

            // Tìm playlist
            $playlist = PlaylistArtist::find($id);
            if (!$playlist) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không tìm thấy playlist'
                ], 404);
            }

            // Kiểm tra quyền sở hữu
            $artist = Artist::where('user_id', $user->user_id)->first();
            if (!$artist || $playlist->artist_id !== $artist->artist_id) {
                return response()->json([
                    'success' => false,
                    'message' => 'Bạn không có quyền xóa playlist này'
                ], 403);
            }

            DB::beginTransaction();

            // Xóa tracks trong playlist
            DB::table('playlist_artist_content')
                ->where('playlist_id', $playlist->id)
                ->delete();

            // Xóa playlist
            $playlist->delete();

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Xóa playlist thành công'
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Lỗi khi xóa playlist: ' . $e->getMessage());
            
            return response()->json([
                'success' => false,
                'message' => 'Đã xảy ra lỗi khi xóa playlist',
                'error' => $e->getMessage()
            ], 500);
        }
    }
} 