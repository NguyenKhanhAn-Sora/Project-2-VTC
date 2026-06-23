<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;

class ArtistController extends Controller
{
    /**
     * Cập nhật trạng thái nghe nhạc của user
     */
    public function updateListeningStatus(Request $request)
    {
        try {
            $user = Auth::user();
            $userId = $user->user_id;
            $trackId = $request->input('track_id');
            $isPlaying = $request->input('is_playing', false);
            
            // Nếu track_id là 'cleanup', nghĩa là user đang logout
            if ($trackId === 'cleanup') {
                // Set tất cả trạng thái của user thành false
                DB::table('user_playback_state')->updateOrInsert(
                    ['user_id' => $userId],
                    [
                        'current_content_id' => null,
                        'content_type' => null,
                        'is_playing' => false,
                        'updated_at' => now()
                    ]
                );

                \Log::info('User logout cleanup', [
                    'user_id' => $userId,
                    'user_name' => $user->display_name,
                    'action' => 'logout_cleanup'
                ]);

                return response()->json([
                    'success' => true,
                    'message' => 'Logout cleanup completed'
                ]);
            }

            if (!$trackId) {
                return response()->json([
                    'success' => false,
                    'message' => 'Track ID is required'
                ], 400);
            }

            // Debug: Log thông tin để kiểm tra
            \Log::info('Updating listening status', [
                'user_id' => $userId,
                'user_name' => $user->display_name,
                'track_id' => $trackId,
                'is_playing' => $isPlaying,
                'timestamp' => now()
            ]);

            // Kiểm tra track có thuộc về artist nào không
            $trackArtist = DB::table('artist_tracks')
                ->join('artists', 'artist_tracks.artist_id', '=', 'artists.artist_id')
                ->where('artist_tracks.track_id', $trackId)
                ->select('artists.name as artist_name', 'artists.artist_id')
                ->first();

            if ($trackArtist) {
                \Log::info('Track belongs to artist', [
                    'track_id' => $trackId,
                    'artist_id' => $trackArtist->artist_id,
                    'artist_name' => $trackArtist->artist_name
                ]);
            }

            // Cập nhật trạng thái playback của user
            DB::table('user_playback_state')->updateOrInsert(
                ['user_id' => $userId],
                [
                    'current_content_id' => $isPlaying ? $trackId : null,
                    'content_type' => $isPlaying ? 'track' : null,
                    'is_playing' => $isPlaying,
                    'updated_at' => now()
                ]
            );

            // Nếu đang phát, thêm vào recently_played
            if ($isPlaying) {
                DB::table('user_recently_played')->insert([
                    'id' => \Illuminate\Support\Str::uuid(),
                    'user_id' => $userId,
                    'content_type' => 'track',
                    'content_id' => $trackId,
                    'played_at' => now()
                ]);
            }

            return response()->json([
                'success' => true,
                'message' => 'Listening status updated'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error updating listening status: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy số người đang nghe nhạc real-time của artist hiện tại
     */
    public function getRealTimeListeners(Request $request)
    {
        try {
            $user = Auth::user();
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'User not authenticated'
                ], 401);
            }

            // Tìm artist_id từ user_id
            $artist = DB::table('artists')->where('user_id', $user->user_id)->first();
            if (!$artist) {
                return response()->json([
                    'success' => false,
                    'message' => 'Artist not found'
                ], 404);
            }

            // Lấy tất cả track_id của artist này
            $artistTrackIds = DB::table('artist_tracks')
                ->where('artist_id', $artist->artist_id)
                ->pluck('track_id')
                ->toArray();

            if (empty($artistTrackIds)) {
                return response()->json([
                    'success' => true,
                    'data' => [
                        'real_time_listeners' => 0,
                        'updated_at' => now()->toISOString()
                    ]
                ]);
            }

            // Đếm số user đang nghe tracks của artist này (mỗi user chỉ tính 1 lần)
            // Sử dụng DISTINCT user_id để đảm bảo mỗi user chỉ được đếm 1 lần
            $realTimeListeners = DB::table('user_playback_state')
                ->whereIn('current_content_id', $artistTrackIds)
                ->where('content_type', 'track')
                ->where('is_playing', true)
                ->distinct()
                ->count('user_id');

            // Debug: Lấy chi tiết để kiểm tra
            $activeUsers = DB::table('user_playback_state')
                ->join('users', 'user_playback_state.user_id', '=', 'users.user_id')
                ->whereIn('current_content_id', $artistTrackIds)
                ->where('content_type', 'track')
                ->where('is_playing', true)
                ->select(
                    'users.display_name',
                    'user_playback_state.current_content_id',
                    'user_playback_state.is_playing',
                    'user_playback_state.updated_at'
                )
                ->get();

            return response()->json([
                'success' => true,
                'data' => [
                    'real_time_listeners' => $realTimeListeners,
                    'updated_at' => now()->toISOString(),
                    'debug_info' => [
                        'artist_id' => $artist->artist_id,
                        'artist_name' => $artist->name,
                        'total_tracks' => count($artistTrackIds),
                        'track_ids' => $artistTrackIds,
                        'active_users' => $activeUsers
                    ]
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error getting real-time listeners: ' . $e->getMessage()
            ], 500);
        }
    }


} 