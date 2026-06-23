<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Artist;
use App\Models\Track;
use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class ArtistDashboardController extends Controller
{
    /**
     * Lấy analytics cho artist dashboard - LOGIC MỚI HOÀN TOÀN
     */
    public function getArtistDashboardAnalytics(Request $request)
    {
        try {
            $user = Auth::user();
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Bạn cần đăng nhập để xem thống kê'
                ], 401);
            }

            Log::info('Dashboard Analytics Request', [
                'user_id' => $user->user_id,
                'user_email' => $user->email,
                'user_role' => $user->role
            ]);

            // Tìm artist của user hiện tại - SỬ DỤNG ĐÚNG FIELD NAMES
            $artist = DB::table('artists')->where('user_id', $user->user_id)->first();
            
            if (!$artist) {
                Log::warning('Artist not found for user', ['user_id' => $user->user_id]);
                return response()->json([
                    'success' => false,
                    'message' => 'Không tìm thấy thông tin nghệ sĩ'
                ], 404);
            }

            Log::info('Found artist', [
                'artist_id' => $artist->artist_id,
                'artist_name' => $artist->name
            ]);

            // Lấy tất cả tracks của artist - SỬ DỤNG ĐÚNG FIELD NAMES
            $trackIds = DB::table('artist_tracks')
                ->where('artist_id', $artist->artist_id)
                ->pluck('track_id')
                ->toArray();

            Log::info('Found artist tracks', [
                'track_count' => count($trackIds),
                'track_ids' => $trackIds
            ]);

            if (empty($trackIds)) {
                return response()->json([
                    'success' => true,
                    'data' => [
                        'streams' => 0,
                        'listeners' => 0,
                        'followers' => 0,
                        'top_tracks' => [],
                        'period_info' => 'No tracks available',
                        'artist_info' => [
                            'artist_id' => $artist->artist_id,
                            'name' => $artist->name,
                            'created_at' => $artist->created_at
                        ]
                    ]
                ]);
            }

            // TÍNH STREAMS - TẤT CẢ THỜI GIAN (không giới hạn 7 ngày)
            $totalStreams = $this->calculateAllTimeStreams($trackIds);
            
            // TÍNH LISTENERS - TẤT CẢ THỜI GIAN
            $totalListeners = $this->calculateAllTimeListeners($trackIds);
            
            // TÍNH FOLLOWERS - HIỆN TẠI
            $totalFollowers = $this->calculateCurrentFollowers($artist->artist_id);
            
            // LẤY TOP TRACKS
            $topTracks = $this->getTopTracksWithRealStreams($trackIds);

            Log::info('Analytics calculated', [
                'streams' => $totalStreams,
                'listeners' => $totalListeners,
                'followers' => $totalFollowers,
                'top_tracks_count' => count($topTracks)
            ]);

            return response()->json([
                'success' => true,
                'data' => [
                    'streams' => $totalStreams,
                    'listeners' => $totalListeners,
                    'followers' => $totalFollowers,
                    'top_tracks' => $topTracks,
                    'period_info' => 'All time data',
                    'artist_info' => [
                        'artist_id' => $artist->artist_id,
                        'name' => $artist->name,
                        'created_at' => $artist->created_at
                    ]
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error in getArtistDashboardAnalytics:', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'user_id' => Auth::id()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Có lỗi xảy ra khi lấy thống kê: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Cập nhật thông tin profile của artist
     */
    public function updateArtistProfile(Request $request)
    {
        try {
            $user = Auth::user();
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Bạn cần đăng nhập để cập nhật thông tin'
                ], 401);
            }

            // Tìm artist của user hiện tại
            $artist = DB::table('artists')->where('user_id', $user->user_id)->first();
            
            if (!$artist) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không tìm thấy thông tin nghệ sĩ'
                ], 404);
            }

            // Validate input - thêm bio vào validation
            $request->validate([
                'name' => 'required|string|max:255',
                'gender' => 'required|in:male,female,something else',
                'birth_date' => 'required|date',
                'bio' => 'nullable|string|max:1000' // Thêm validation cho bio
            ]);

            // Cập nhật nghệ danh và bio vào bảng artists
            $artistUpdateData = [
                'name' => $request->name,
                'updated_at' => now()
            ];
            
            // Chỉ cập nhật bio nếu có giá trị
            if ($request->has('bio')) {
                $artistUpdateData['bio'] = $request->bio;
            }
            
            $artistUpdated = DB::table('artists')
                ->where('artist_id', $artist->artist_id)
                ->update($artistUpdateData);

            // Cập nhật giới tính và ngày sinh vào bảng users
            $userUpdated = DB::table('users')
                ->where('user_id', $user->user_id)
                ->update([
                    'gender' => $request->gender,
                    'date_of_birth' => $request->birth_date,
                    'updated_at' => now()
                ]);

            if ($artistUpdated || $userUpdated) {
                // Lấy thông tin đã cập nhật từ cả 2 bảng
                $updatedArtist = DB::table('artists')->where('artist_id', $artist->artist_id)->first();
                $updatedUser = DB::table('users')->where('user_id', $user->user_id)->first();
                
                return response()->json([
                    'success' => true,
                    'message' => 'Cập nhật thông tin thành công',
                    'data' => [
                        'artist_id' => $updatedArtist->artist_id,
                        'name' => $updatedArtist->name,
                        'bio' => $updatedArtist->bio, // Thêm bio vào response
                        'gender' => $updatedUser->gender,
                        'birth_date' => $updatedUser->date_of_birth,
                        'profile_image_url' => $updatedArtist->profile_image_url,
                        'created_at' => $updatedArtist->created_at,
                        'updated_at' => $updatedArtist->updated_at
                    ]
                ]);
            } else {
                return response()->json([
                    'success' => false,
                    'message' => 'Không có thay đổi nào được thực hiện'
                ], 400);
            }

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Dữ liệu không hợp lệ',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Error in updateArtistProfile:', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'user_id' => Auth::id()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Có lỗi xảy ra khi cập nhật thông tin: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Cập nhật chỉ bio của artist
     */
    public function updateArtistBio(Request $request)
    {
        try {
            $user = Auth::user();
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Bạn cần đăng nhập để cập nhật thông tin'
                ], 401);
            }

            // Tìm artist của user hiện tại
            $artist = DB::table('artists')->where('user_id', $user->user_id)->first();
            
            if (!$artist) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không tìm thấy thông tin nghệ sĩ'
                ], 404);
            }

            // Validate input - chỉ cần bio
            $request->validate([
                'bio' => 'nullable|string|max:1000'
            ]);

            // Cập nhật bio vào bảng artists
            $artistUpdated = DB::table('artists')
                ->where('artist_id', $artist->artist_id)
                ->update([
                    'bio' => $request->bio,
                    'updated_at' => now()
                ]);

            if ($artistUpdated) {
                // Lấy thông tin đã cập nhật
                $updatedArtist = DB::table('artists')->where('artist_id', $artist->artist_id)->first();
                
                return response()->json([
                    'success' => true,
                    'message' => 'Cập nhật tiểu sử thành công',
                    'data' => [
                        'artist_id' => $updatedArtist->artist_id,
                        'name' => $updatedArtist->name,
                        'bio' => $updatedArtist->bio,
                        'profile_image_url' => $updatedArtist->profile_image_url,
                        'updated_at' => $updatedArtist->updated_at
                    ]
                ]);
            } else {
                return response()->json([
                    'success' => false,
                    'message' => 'Không có thay đổi nào được thực hiện'
                ], 400);
            }

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Dữ liệu không hợp lệ',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Error in updateArtistBio:', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'user_id' => Auth::id()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Có lỗi xảy ra khi cập nhật tiểu sử: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Tính tổng streams từ tất cả thời gian
     */
    private function calculateAllTimeStreams($trackIds)
    {
        if (empty($trackIds)) {
            return 0;
        }

        Log::info('Calculating streams for tracks', ['track_ids' => $trackIds]);

        // Streams từ user_recently_played - SỬ DỤNG ĐÚNG FIELD NAMES
        $recentStreams = DB::table('user_recently_played')
            ->whereIn('content_id', $trackIds)
            ->where('content_type', 'track')
            ->count();

        Log::info('Recent streams', ['count' => $recentStreams]);

        // Streams từ user_playback_history - SỬ DỤNG ĐÚNG FIELD NAMES  
        $historyStreams = DB::table('user_playback_history')
            ->whereIn('content_id', $trackIds)
            ->where('content_type', 'track')
            ->count();

        Log::info('History streams', ['count' => $historyStreams]);

        $totalStreams = $recentStreams + $historyStreams;
        
        Log::info('Total streams calculated', ['total' => $totalStreams]);

        return $totalStreams;
    }

    /**
     * Tính tổng listeners unique từ tất cả thời gian
     */
    private function calculateAllTimeListeners($trackIds)
    {
        if (empty($trackIds)) {
            return 0;
        }

        Log::info('Calculating listeners for tracks', ['track_ids' => $trackIds]);

        // Unique users từ user_recently_played
        $recentUsers = DB::table('user_recently_played')
            ->whereIn('content_id', $trackIds)
            ->where('content_type', 'track')
            ->distinct()
            ->pluck('user_id');

        Log::info('Recent unique users', ['count' => $recentUsers->count(), 'users' => $recentUsers->toArray()]);

        // Unique users từ user_playback_history
        $historyUsers = DB::table('user_playback_history')
            ->whereIn('content_id', $trackIds)
            ->where('content_type', 'track')
            ->distinct()
            ->pluck('user_id');

        Log::info('History unique users', ['count' => $historyUsers->count(), 'users' => $historyUsers->toArray()]);

        // Merge và unique để tránh double counting
        $allUsers = $recentUsers->merge($historyUsers)->unique();
        $totalListeners = $allUsers->count();

        Log::info('Total unique listeners', ['total' => $totalListeners, 'all_users' => $allUsers->toArray()]);

        return $totalListeners;
    }

    /**
     * Tính tổng followers hiện tại
     */
    private function calculateCurrentFollowers($artistId)
    {
        Log::info('Calculating followers for artist', ['artist_id' => $artistId]);

        // Tổng followers hiện tại - SỬ DỤNG ĐÚNG FIELD NAMES
        $totalFollowers = DB::table('user_follows_artists')
            ->where('artist_id', $artistId)
            ->count();

        Log::info('Total followers', ['total' => $totalFollowers]);

        return $totalFollowers;
    }

    /**
     * Lấy top tracks với streams thật
     */
    private function getTopTracksWithRealStreams($trackIds)
    {
        if (empty($trackIds)) {
            return [];
        }

        Log::info('Getting top tracks with real streams', ['track_ids' => $trackIds]);

        $topTracks = [];
        
        foreach ($trackIds as $trackId) {
            // Lấy thông tin track - SỬ DỤNG ĐÚNG FIELD NAMES
            $track = DB::table('tracks')->where('track_id', $trackId)->first();
            if (!$track) {
                Log::warning('Track not found', ['track_id' => $trackId]);
                continue;
            }

            // Tính streams cho track này
            $recentStreams = DB::table('user_recently_played')
                ->where('content_id', $trackId)
                ->where('content_type', 'track')
                ->count();

            $historyStreams = DB::table('user_playback_history')
                ->where('content_id', $trackId)
                ->where('content_type', 'track')
                ->count();

            $totalStreams = $recentStreams + $historyStreams;

            Log::info('Track streams calculated', [
                'track_id' => $trackId,
                'title' => $track->title,
                'recent_streams' => $recentStreams,
                'history_streams' => $historyStreams,
                'total_streams' => $totalStreams
            ]);

            $topTracks[] = [
                'id' => $track->track_id,
                'title' => $track->title,
                'streams' => $totalStreams,
                'image_url' => $track->trackimage_url
            ];
        }

        // Sắp xếp theo streams giảm dần và lấy top 5
        usort($topTracks, function($a, $b) {
            return $b['streams'] - $a['streams'];
        });

        $result = array_slice($topTracks, 0, 5);
        
        Log::info('Top tracks result', ['top_tracks' => $result]);

        return $result;
    }

    /**
     * Lấy số lượng người đang nghe nhạc real-time của artist
     */
    public function getRealTimeListeners(Request $request)
    {
        try {
            $user = Auth::user();
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Bạn cần đăng nhập để xem thống kê'
                ], 401);
            }

            Log::info('Real-time listeners request', [
                'user_id' => $user->user_id,
                'user_email' => $user->email
            ]);

            // Tìm artist của user hiện tại
            $artist = DB::table('artists')->where('user_id', $user->user_id)->first();
            
            if (!$artist) {
                Log::warning('Artist not found for user', ['user_id' => $user->user_id]);
                return response()->json([
                    'success' => false,
                    'message' => 'Không tìm thấy thông tin nghệ sĩ'
                ], 404);
            }

            // Lấy tất cả tracks của artist
            $trackIds = DB::table('artist_tracks')
                ->where('artist_id', $artist->artist_id)
                ->pluck('track_id')
                ->toArray();

            Log::info('Artist tracks for real-time check', [
                'artist_id' => $artist->artist_id,
                'track_count' => count($trackIds),
                'track_ids' => $trackIds
            ]);

            if (empty($trackIds)) {
                return response()->json([
                    'success' => true,
                    'data' => [
                        'real_time_listeners' => 0,
                        'artist_info' => [
                            'artist_id' => $artist->artist_id,
                            'name' => $artist->name
                        ]
                    ]
                ]);
            }

            // Đếm số lượng người đang nghe nhạc của artist (is_playing = true)
            // Chỉ tính những session được cập nhật trong 30 phút gần đây để đảm bảo tính real-time
            $thirtyMinutesAgo = now()->subMinutes(30);
            
            $realTimeListeners = DB::table('user_playback_state')
                ->whereIn('current_content_id', $trackIds)
                ->where('content_type', 'track')
                ->where('is_playing', true)
                ->where('updated_at', '>=', $thirtyMinutesAgo)
                ->distinct('user_id')
                ->count('user_id');

            // Log chi tiết để debug
            $allPlaybackStates = DB::table('user_playback_state')
                ->whereIn('current_content_id', $trackIds)
                ->where('content_type', 'track')
                ->get();
            
            $activeStates = $allPlaybackStates->where('is_playing', true)->where('updated_at', '>=', $thirtyMinutesAgo);
            
            Log::info('Real-time listeners calculated', [
                'artist_id' => $artist->artist_id,
                'artist_name' => $artist->name,
                'total_playback_states' => $allPlaybackStates->count(),
                'playing_states' => $allPlaybackStates->where('is_playing', true)->count(),
                'active_recent_states' => $activeStates->count(),
                'real_time_listeners' => $realTimeListeners,
                'thirty_minutes_ago' => $thirtyMinutesAgo->toISOString(),
                'current_time' => now()->toISOString()
            ]);

            return response()->json([
                'success' => true,
                'data' => [
                    'real_time_listeners' => $realTimeListeners,
                    'artist_info' => [
                        'artist_id' => $artist->artist_id,
                        'name' => $artist->name
                    ],
                    'timestamp' => now()->toISOString()
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error in getRealTimeListeners:', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'user_id' => Auth::id()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Có lỗi xảy ra khi lấy thống kê real-time: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy số lượng người đang nghe nhạc real-time của artist (TEST - không cần auth)
     */
    public function getRealTimeListenersTest(Request $request)
    {
        try {
            Log::info('Real-time listeners TEST request');

            // Sử dụng artist Vanh để test (giống như audience controller)
            $artist = DB::table('artists')->where('name', 'Vanh')->first();
            
            if (!$artist) {
                Log::warning('Test artist Vanh not found');
                return response()->json([
                    'success' => false,
                    'message' => 'Không tìm thấy artist test'
                ], 404);
            }

            // Lấy tất cả tracks của artist Vanh
            $trackIds = DB::table('artist_tracks')
                ->where('artist_id', $artist->artist_id)
                ->pluck('track_id')
                ->toArray();

            Log::info('Vanh tracks for real-time check', [
                'artist_id' => $artist->artist_id,
                'track_count' => count($trackIds),
                'track_ids' => $trackIds
            ]);

            if (empty($trackIds)) {
                return response()->json([
                    'success' => true,
                    'data' => [
                        'real_time_listeners' => 0,
                        'artist_info' => [
                            'artist_id' => $artist->artist_id,
                            'name' => $artist->name
                        ]
                    ]
                ]);
            }

            // Đếm số lượng người đang nghe nhạc của Vanh (is_playing = true)
            // Chỉ tính những session được cập nhật trong 30 phút gần đây để đảm bảo tính real-time
            $thirtyMinutesAgo = now()->subMinutes(30);
            
            $realTimeListeners = DB::table('user_playback_state')
                ->whereIn('current_content_id', $trackIds)
                ->where('content_type', 'track')
                ->where('is_playing', true)
                ->where('updated_at', '>=', $thirtyMinutesAgo)
                ->distinct('user_id')
                ->count('user_id');

            // Log chi tiết để debug (cho test endpoint)
            $allPlaybackStates = DB::table('user_playback_state')
                ->whereIn('current_content_id', $trackIds)
                ->where('content_type', 'track')
                ->get();
            
            $activeStates = $allPlaybackStates->where('is_playing', true)->where('updated_at', '>=', $thirtyMinutesAgo);
            
            Log::info('Vanh real-time listeners calculated', [
                'artist_id' => $artist->artist_id,
                'artist_name' => $artist->name,
                'total_playback_states' => $allPlaybackStates->count(),
                'playing_states' => $allPlaybackStates->where('is_playing', true)->count(),
                'active_recent_states' => $activeStates->count(),
                'real_time_listeners' => $realTimeListeners,
                'thirty_minutes_ago' => $thirtyMinutesAgo->toISOString(),
                'current_time' => now()->toISOString()
            ]);

            return response()->json([
                'success' => true,
                'data' => [
                    'real_time_listeners' => $realTimeListeners,
                    'artist_info' => [
                        'artist_id' => $artist->artist_id,
                        'name' => $artist->name
                    ],
                    'timestamp' => now()->toISOString(),
                    'note' => 'TEST endpoint - using Vanh artist data'
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error in getRealTimeListenersTest:', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Có lỗi xảy ra khi lấy thống kê real-time test: ' . $e->getMessage()
            ], 500);
        }
    }
} 