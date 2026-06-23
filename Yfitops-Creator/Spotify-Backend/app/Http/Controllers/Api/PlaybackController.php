<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Log;
use App\Models\UserRecentlyPlayed;
use App\Models\UserPlaybackHistory;
use App\Models\UserPlaybackState;
use Illuminate\Support\Str;

class PlaybackController extends Controller
{
    /**
     * Get user's recently played tracks
     */
    public function getRecentlyPlayed(Request $request)
    {
        try {
            // Sử dụng user_id từ request nếu có hoặc từ session authentication
            $userId = $request->user_id ?? ($request->user() ? $request->user()->user_id : null);
            
            // Kiểm tra user_id hợp lệ
            if (!$userId) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'User ID required'
                ], 400);
            }

            $recentlyPlayed = UserRecentlyPlayed::getRecentlyPlayedWithContent($userId, 20);

            return response()->json([
                'status' => 'success',
                'data' => $recentlyPlayed
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to get recently played tracks', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get recently played tracks',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Save a track to user's recently played
     */
    public function saveRecentlyPlayed(Request $request)
    {
        try {
            Log::info('Received recently played save request', [
                'content_type' => $request->content_type,
                'content_id' => $request->content_id,
                'request_path' => $request->path(),
                'request_url' => $request->url(),
                'request_method' => $request->method(),
                'request_headers' => $request->header()
            ]);
            
            // Validate input
            $validator = Validator::make($request->all(), [
                'content_type' => 'required|in:track,podcast',
                'content_id' => 'required|string|max:36',
                'user_id' => 'required|string|max:36'
            ]);

            if ($validator->fails()) {
                Log::warning('Validation failed for recently played', [
                    'errors' => $validator->errors()->toArray()
                ]);
                return response()->json([
                    'status' => 'error',
                    'message' => 'Invalid input',
                    'errors' => $validator->errors()
                ], 422);
            }
            
            // Sử dụng user_id từ request
            $userId = $request->user_id;

            // Verify content exists with better error handling
            $contentExists = false;
            try {
                if ($request->content_type === 'track') {
                    $contentExists = DB::table('tracks')
                        ->where('track_id', $request->content_id)
                        ->exists();
                } else { // podcast
                    $contentExists = DB::table('podcast')
                        ->whereRaw('LOWER(podcast_id) = ?', [strtolower($request->content_id)])
                        ->where('status', 'published')
                        ->exists();
                }
            } catch (\Exception $e) {
                Log::error('Error checking content exists', [
                    'content_type' => $request->content_type,
                    'content_id' => $request->content_id,
                    'error' => $e->getMessage()
                ]);
                throw $e;
            }

            if (!$contentExists) {
                Log::warning('Content not found', [
                    'content_type' => $request->content_type,
                    'content_id' => $request->content_id
                ]);
                return response()->json([
                    'status' => 'error',
                    'message' => 'Content not found'
                ], 404);
            }

            // Save to recently played table
            try {
                // Create a new entry when the user listens to at least 30 seconds of content.
                // This ensures we have accurate play history for analytics purposes and only count
                // actual listens rather than users who just clicked play and then immediately skipped.
                UserRecentlyPlayed::create([
                    'user_id' => $userId,
                    'content_type' => $request->content_type,
                    'content_id' => $request->content_id,
                    'played_at' => now()
                ]);

                // Remove older entries if there are more than 50 for this user
                $countToDelete = UserRecentlyPlayed::where('user_id', $userId)
                    ->count() - 50;
                
                if ($countToDelete > 0) {
                    UserRecentlyPlayed::where('user_id', $userId)
                        ->orderBy('played_at', 'asc')
                        ->limit($countToDelete)
                        ->delete();
                }

                Log::info('Successfully saved recently played', [
                    'user_id' => $userId,
                    'content_type' => $request->content_type,
                    'content_id' => $request->content_id
                ]);

                return response()->json([
                    'status' => 'success',
                    'message' => 'Recently played saved successfully'
                ]);
            } catch (\Exception $e) {
                Log::error('Failed to save to recently played table', [
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString()
                ]);
                throw $e;
            }
        } catch (\Exception $e) {
            Log::error('Failed to save recently played', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'request_data' => $request->all(),
                'user' => $request->user() ? $request->user()->user_id : null
            ]);
            
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to save recently played',
                'error' => $e->getMessage()
            ], 500);
        }
    }    /**
     * Get user's playback state
     */    public function getPlaybackState(Request $request)
    {
        try {
            // Sử dụng user_id từ request (POST body hoặc query parameter) hoặc từ session authentication
            $userId = $request->input('user_id') ?? $request->query('user_id') ?? ($request->user() ? $request->user()->user_id : null);
            
            // Log the request for debugging
            Log::info('Playback state request', [
                'user_id' => $userId,
                'request_method' => $request->method(),
                'has_user_in_session' => $request->user() ? 'yes' : 'no'
            ]);
            
            // Kiểm tra user_id hợp lệ
            if (!$userId) {
                Log::warning('No user ID found in playback state request', [
                    'request' => $request->all()
                ]);
                
                return response()->json([
                    'status' => 'error', 
                    'message' => 'User ID required'
                ], 400);
            }
            
            // Check if the userId is valid (exists in users table)
            $userExists = DB::table('users')->where('user_id', $userId)->exists();
            if (!$userExists) {
                Log::error('Attempted to get playback state for non-existent user', [
                    'user_id' => $userId
                ]);
                return response()->json([
                    'status' => 'error',
                    'message' => 'User does not exist'
                ], 400);
            }

            $playbackState = DB::table('user_playback_state')
                ->where('user_id', $userId)
                ->first();

            if (!$playbackState) {
                return response()->json([
                    'status' => 'success',
                    'data' => null
                ]);
            }

            // If we have a current content ID, get its details
            $currentTrack = null;
            $contentType = $playbackState->content_type ?? 'track';
            
            if ($playbackState->current_content_id) {
                if ($contentType === 'track') {                        $currentTrack = DB::table('tracks')
                        ->select(
                            'tracks.*',
                            'album_artist.title as album_title',
                            'album_artist.image_url as album_image_url'
                        )
                        ->leftJoin('album_artist_content', 'tracks.track_id', '=', 'album_artist_content.track_id')
                        ->leftJoin('album_artist', 'album_artist_content.album_id', '=', 'album_artist.id')
                        ->where('tracks.track_id', $playbackState->current_content_id)
                        ->where('tracks.is_published', true)
                        ->first();

                    if ($currentTrack) {
                        // Get artists for the track
                        $artists = DB::table('artist_tracks')
                            ->join('artists', 'artist_tracks.artist_id', '=', 'artists.artist_id')
                            ->where('artist_tracks.track_id', $currentTrack->track_id)
                            ->select('artists.artist_id', 'artists.name')
                            ->get();
                        
                        $currentTrack->artists = $artists;
                        $currentTrack->contentType = 'track';
                    } else {
                        // The track doesn't exist anymore
                        Log::warning('Referenced track does not exist', [
                            'track_id' => $playbackState->current_content_id
                        ]);
                    }
                } else if ($contentType === 'podcast') {
                    $currentTrack = DB::table('podcast')
                        ->join('creator', 'podcast.creator_id', '=', 'creator.creator_id')
                        ->where('podcast.podcast_id', $playbackState->current_content_id)
                        ->where('podcast.status', 'published')
                        ->select(
                            'podcast.*',
                            'creator.creator_name',
                            'creator.publisher_name'
                        )
                        ->first();
                        
                    if ($currentTrack) {
                        $currentTrack->contentType = 'podcast';
                    } else {
                        // The podcast doesn't exist anymore
                        Log::warning('Referenced podcast does not exist', [
                            'podcast_id' => $playbackState->current_content_id
                        ]);
                    }
                }
            }
            
            // Format the response
            $response = [
                'is_playing' => $playbackState->is_playing,
                'current_track' => $currentTrack,
                'current_position_ms' => $playbackState->current_position_ms,
                'repeat_mode' => $playbackState->repeat_mode === 'off' ? 0 : ($playbackState->repeat_mode === 'playlist' ? 1 : 2),
                'shuffle_mode' => $playbackState->shuffle_mode,
                'content_type' => $contentType,
                'volume_percent' => $playbackState->volume_percent
            ];

            return response()->json([
                'status' => 'success',
                'data' => $response
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to get playback state', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'request_data' => $request->all(),
                'user_id' => $userId ?? 'not provided'
            ]);
            
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get playback state',
                'error' => $e->getMessage()
            ], 500);
        }
    }    /**
     * Save user's playback state
     */    public function savePlaybackState(Request $request)
    {
        try {
            // Lưu log request nhận được
            Log::info('Received playback state request');
            
            // Xử lý dữ liệu từ request với giá trị mặc định
            $is_playing = $request->has('isPlaying') ? $request->input('isPlaying') : false;
            $current_track_id = $request->input('currentTrackId');
            $current_position_ms = $request->has('currentPositionMs') ? $request->input('currentPositionMs') : 0;
            $repeat_mode = $request->has('repeatMode') ? $request->input('repeatMode') : 0;
            $shuffle_mode = $request->has('shuffleMode') ? $request->input('shuffleMode') : false;
            $content_type = $request->input('contentType', 'track');
            $volume_percent = $request->has('volumePercent') ? (int)$request->input('volumePercent') : 100;
            
            // Debug log
            Log::info('Request data', [
                'is_playing' => $is_playing,
                'current_track_id' => $current_track_id,
                'current_position_ms' => $current_position_ms,
                'repeat_mode' => $repeat_mode,
                'shuffle_mode' => $shuffle_mode,
                'content_type' => $content_type,
                'volume_percent' => $volume_percent
            ]);
            
            // Sử dụng user_id từ request (POST body hoặc query parameter) hoặc từ session authentication
            $userId = $request->input('user_id') ?? $request->query('user_id') ?? ($request->user() ? $request->user()->user_id : null);
            
            // Detailed logging of user ID source
            Log::info('User ID resolution', [
                'from_input' => $request->input('user_id'),
                'from_query' => $request->query('user_id'),
                'from_auth' => $request->user() ? $request->user()->user_id : 'not authenticated',
                'final_user_id' => $userId
            ]);
            
            // Kiểm tra user_id hợp lệ
            if (!$userId) {
                Log::warning('Missing user_id in playback state request', [
                    'request_data' => $request->all(),
                    'headers' => $request->headers->all()
                ]);
                
                return response()->json([
                    'status' => 'error',
                    'message' => 'User ID required'
                ], 400);
            }
            
            // Check if the userId is valid (exists in users table)
            $userExists = DB::table('users')->where('user_id', $userId)->exists();
            if (!$userExists) {
                Log::error('Attempted to save playback state for non-existent user', [
                    'user_id' => $userId
                ]);
                return response()->json([
                    'status' => 'error',
                    'message' => 'User does not exist'
                ], 400);
            }

            // Convert repeat mode from integer (0,1,2) to string values used in database
            $repeatModeStr = 'off';
            if ($repeat_mode == 1) {
                $repeatModeStr = 'playlist';
            } else if ($repeat_mode == 2) {
                $repeatModeStr = 'track';
            }
            
            // Check if playback state already exists for the user
            $existingState = DB::table('user_playback_state')
                ->where('user_id', $userId)
                ->first();

            if ($existingState) {
                Log::info('Updating existing playback state');
                // Đảm bảo các giá trị không null và xử lý dự phòng
                $dataToUpdate = [
                    'updated_at' => now()
                ];

                // Chỉ cập nhật các trường có giá trị
                if ($current_track_id !== null) {
                    $dataToUpdate['current_content_id'] = $current_track_id;
                }
                
                if ($content_type !== null) {
                    $dataToUpdate['content_type'] = $content_type;
                }
                
                if ($current_position_ms !== null) {
                    $dataToUpdate['current_position_ms'] = (int)$current_position_ms;
                }
                
                if ($repeatModeStr !== null) {
                    $dataToUpdate['repeat_mode'] = $repeatModeStr;
                }
                
                if ($shuffle_mode !== null) {
                    $dataToUpdate['shuffle_mode'] = (bool)$shuffle_mode;
                }
                
                if ($is_playing !== null) {
                    $dataToUpdate['is_playing'] = (bool)$is_playing;
                }
                
                if ($volume_percent !== null) {
                    $dataToUpdate['volume_percent'] = (int)$volume_percent;
                }

                // Update existing state
                DB::table('user_playback_state')
                    ->where('user_id', $userId)
                    ->update($dataToUpdate);
            } else {
                Log::info('Inserting new playback state');
                
                // Đảm bảo các giá trị không null và xử lý dự phòng
                $dataToInsert = [
                    'user_id' => $userId,
                    'current_content_id' => $current_track_id ?: null,
                    'content_type' => $content_type ?: 'track',
                    'current_position_ms' => $current_position_ms !== null ? (int)$current_position_ms : 0,
                    'repeat_mode' => $repeatModeStr ?: 'off',
                    'shuffle_mode' => $shuffle_mode !== null ? (bool)$shuffle_mode : false,
                    'is_playing' => $is_playing !== null ? (bool)$is_playing : false,
                    'volume_percent' => $volume_percent !== null ? (int)$volume_percent : 100, // Use the provided volume or default to 100
                    'updated_at' => now()
                ];
                
                // Log the data being inserted
                Log::info('New playback state data', $dataToInsert);
                
                // Insert new state
                DB::table('user_playback_state')->insert($dataToInsert);
            }

            return response()->json([
                'status' => 'success',
                'message' => 'Playback state saved successfully'
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to save playback state', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'request_data' => $request->all(),
                'user_id' => $userId ?? 'not set'
            ]);
            
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to save playback state',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get home content including banners and recommended tracks
     */
    public function getHomeContent(Request $request)
    {
        try {
            $user = $request->user();
            $userId = $user ? $user->user_id : '1';

            // Fetch featured banner content (e.g., albums or playlists)
            $banners = DB::table('banners')->select('id', 'title', 'image_url', 'link')->get();

            // Fetch recommended tracks
            $tracks = DB::table('tracks')
                ->select(
                    'tracks.track_id',
                    'tracks.title',
                    'tracks.duration',
                    'album_artist.title as album_title',
                    'album_artist.image_url as album_image_url'
                )
                ->leftJoin('album_artist_content', 'tracks.track_id', '=', 'album_artist_content.track_id')
                ->leftJoin('album_artist', 'album_artist_content.album_id', '=', 'album_artist.id')
                ->where('tracks.is_published', true)
                ->limit(20)
                ->get();

            // Attach artists to each track
            foreach ($tracks as $track) {
                $track->artists = DB::table('artist_tracks')
                    ->join('artists', 'artist_tracks.artist_id', '=', 'artists.artist_id')
                    ->where('artist_tracks.track_id', $track->track_id)
                    ->select('artists.artist_id', 'artists.name')
                    ->get();
            }

            return response()->json([
                'status' => 'success',
                'data' => [
                    'banners' => $banners,
                    'tracks' => $tracks
                ]
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to fetch home content', [
                'error_message' => $e->getMessage(),
                'error_trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch home content',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get user's playback history for previous track functionality
     */
    public function getPlaybackHistory(Request $request)
    {
        try {
            $userId = $request->user_id ?? ($request->user() ? $request->user()->user_id : null);
            
            if (!$userId) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'User ID required'
                ], 400);
            }

            $history = UserPlaybackHistory::getPlaybackHistoryWithContent($userId, 50);

            return response()->json([
                'status' => 'success',
                'data' => $history
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to get playback history', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get playback history',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Add track to playback history when it starts playing
     */
    public function addToPlaybackHistory(Request $request)
    {
        try {
            $validator = Validator::make($request->all(), [
                'content_type' => 'required|in:track,podcast',
                'content_id' => 'required|string|max:36',
                'user_id' => 'required|string|max:36'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Invalid input',
                    'errors' => $validator->errors()
                ], 422);
            }

            UserPlaybackHistory::addToHistory(
                $request->user_id,
                $request->content_type,
                $request->content_id,
                $request->session_id
            );

            return response()->json([
                'status' => 'success',
                'message' => 'Added to playback history'
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to add to playback history', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to add to playback history',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get user's recently played tracks for section display
     * Optimized endpoint specifically for "Recently Played" section
     */
    public function getRecentlyPlayedTracksSection(Request $request)
    {
        try {
            // Get user_id from request or authentication
            $userId = $request->user_id ?? ($request->user() ? $request->user()->user_id : null);
            
            // Validate user_id
            if (!$userId) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'User ID required'
                ], 400);
            }

            // Get limit from request, default to 10, max 10
            $limit = min((int)$request->get('limit', 10), 10);

            // Use optimized method for section display
            $recentlyPlayedTracks = UserRecentlyPlayed::getRecentlyPlayedTracksForSection($userId, $limit);

            return response()->json([
                'status' => 'success',
                'data' => $recentlyPlayedTracks,
                'meta' => [
                    'count' => count($recentlyPlayedTracks),
                    'limit' => $limit,
                    'user_id' => $userId
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to get recently played tracks for section', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'user_id' => $userId ?? 'unknown'
            ]);
            
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get recently played tracks for section',
                'error' => config('app.debug') ? $e->getMessage() : 'Internal server error'
            ], 500);
        }
    }

    /**
     * Get top artists for user based on listening activity
     */
    public function getTopArtistsForUser(Request $request)
    {
        try {
            // Get user_id from request or authentication
            $userId = $request->user_id ?? ($request->user() ? $request->user()->user_id : null);
            
            // Validate user_id
            if (!$userId) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'User ID required'
                ], 400);
            }

            // Get limit from request, default to 10, max 50
            $limit = min((int)$request->get('limit', 10), 50);

            // Get top artists and total count
            $topArtists = UserRecentlyPlayed::getTopArtistsForUser($userId, $limit);
            $totalCount = UserRecentlyPlayed::getTopArtistsCountForUser($userId);

            return response()->json([
                'status' => 'success',
                'data' => $topArtists,
                'meta' => [
                    'count' => count($topArtists),
                    'limit' => $limit,
                    'total_count' => $totalCount,
                    'has_more' => $totalCount > $limit,
                    'user_id' => $userId
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to get top artists for user', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'user_id' => $userId ?? 'unknown'
            ]);
            
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get top artists',
                'error' => config('app.debug') ? $e->getMessage() : 'Internal server error'
            ], 500);
        }
    }
}
