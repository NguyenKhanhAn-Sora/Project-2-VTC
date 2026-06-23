<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use App\Models\Playlist;
use App\Models\UserRecentlyPlayed;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class UserController extends Controller
{    /**
     * Get user profile by ID
     */
    public function getUserProfile($userId)
    {
        try {
            $user = User::where('user_id', $userId)->first();

            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'User not found'
                ], 404);
            }            // Return user profile data
            return response()->json([
                'status' => 'success',
                'data' => [
                    'user_id' => $user->user_id,
                    'display_name' => $user->display_name ?: 'User',
                    'email' => $user->email,
                    'profile_image_url' => $user->profile_image_url,
                    'country' => $user->country,
                    'account_type' => $user->account_type,
                    'created_at' => $user->created_at,
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching user profile:', [
                'user_id' => $userId,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch user profile'
            ], 500);
        }
    }    /**
     * Get user's public playlists
     */
    public function getUserPublicPlaylists($userId)
    {
        try {
            $user = User::where('user_id', $userId)->first();

            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'User not found'
                ], 404);
            }            // Get public playlists for this user
            $playlists = Playlist::where('user_id', $userId)
                ->where('is_public', true)
                ->with(['content.track', 'content.podcast'])
                ->get();

            // Separate playlists by content type
            $trackPlaylists = [];
            $podcastPlaylists = [];            
            foreach ($playlists as $playlist) {
                // Determine playlist type based on content
                $hasTrack = $playlist->content->where('content_type', 'track')->count() > 0;
                $hasPodcast = $playlist->content->where('content_type', 'podcast')->count() > 0;

                $playlistData = [
                    'playlist_id' => $playlist->playlist_id,
                    'title' => $playlist->title,
                    'description' => $playlist->description,
                    'image_url' => $playlist->playlist_image_url,
                    'created_at' => $playlist->created_at,
                    'updated_at' => $playlist->updated_at,
                    'content_count' => $playlist->content->count()
                ];

                if ($hasTrack) {
                    $trackPlaylists[] = $playlistData;
                }
                if ($hasPodcast) {
                    $podcastPlaylists[] = $playlistData;
                }
            }

            return response()->json([
                'status' => 'success',
                'data' => [
                    'tracks' => $trackPlaylists,
                    'podcasts' => $podcastPlaylists
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching user public playlists:', [
                'user_id' => $userId,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch user public playlists'
            ], 500);
        }
    }    /**
     * Get user's top tracks from the last 30 days
     */    public function getTopTracks(Request $request, $userId)
    {
        try {
            $user = User::where('user_id', $userId)->first();

            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'User not found'
                ], 404);
            }

            // Get period from request (default 30 days)
            $period = $request->get('period', 30);
            $fromDate = now()->subDays($period);

            // Get most played tracks from user_recently_played table
            $topTracks = UserRecentlyPlayed::select([
                    'content_id',
                    DB::raw('COUNT(*) as play_count'),
                    DB::raw('MAX(played_at) as last_played')
                ])
                ->where('user_id', $userId)
                ->where('content_type', 'track')
                ->where('played_at', '>=', $fromDate)
                ->groupBy('content_id')
                ->orderBy('play_count', 'desc')
                ->limit(10)
                ->get();

            // Get track details with proper joins for artist and album info
            $tracksData = [];
            foreach ($topTracks as $topTrack) {                
                $track = DB::table('tracks')
                    ->leftJoin('album_artist_content', 'tracks.track_id', '=', 'album_artist_content.track_id')
                    ->leftJoin('album_artist', 'album_artist_content.album_id', '=', 'album_artist.id')
                    ->where('tracks.track_id', $topTrack->content_id)
                    ->where('tracks.is_published', true)
                    ->select(
                        'tracks.track_id',
                        'tracks.title',
                        'tracks.duration',
                        'tracks.audio_url',
                        'tracks.trackimage_url',
                        'album_artist.title as album_title',
                        'album_artist.image_url as album_image_url'
                    )
                    ->first();

                if ($track) {
                    // Get artists for this track with full artist information
                    $artists = DB::table('artist_tracks')
                        ->join('artists', 'artist_tracks.artist_id', '=', 'artists.artist_id')
                        ->where('artist_tracks.track_id', $track->track_id)
                        ->select('artists.artist_id', 'artists.name')
                        ->get();

                    // Create artists array for frontend
                    $artistsArray = [];
                    $artistNames = [];
                    foreach ($artists as $artist) {
                        $artistsArray[] = [
                            'artist_id' => $artist->artist_id,
                            'name' => $artist->name
                        ];
                        $artistNames[] = $artist->name;
                    }
                    
                    $tracksData[] = [
                        'track_id' => $track->track_id,
                        'title' => $track->title,
                        'artists' => $artistsArray, // Array of artist objects
                        'artist_name' => !empty($artistNames) ? implode(', ', $artistNames) : 'Unknown Artist', // Keep for compatibility
                        'audio_url' => $track->audio_url,
                        'trackimage_url' => $track->trackimage_url,
                        'album_image_url' => $track->album_image_url,
                        'album_title' => $track->album_title,
                        'duration' => $track->duration,
                        'play_count' => $topTrack->play_count,
                        'last_played' => $topTrack->last_played
                    ];
                }
            }

            return response()->json([
                'status' => 'success',
                'data' => $tracksData
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching user top tracks:', [
                'user_id' => $userId,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch user top tracks'            
            ], 500);
        }
    }

    /**
     * Update user profile
     */
    public function updateProfile(Request $request, $userId)
    {
        try {
            $user = User::where('user_id', $userId)->first();

            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'User not found'
                ], 404);
            }            // Validate input
            $request->validate([
                'display_name' => 'sometimes|string|max:255',
                'country' => 'sometimes|string|max:100',
                'avatar' => 'sometimes|image|mimes:jpeg,png,jpg,gif|max:5120', // 5MB max
                'remove_avatar' => 'sometimes|string' // Flag to remove avatar
            ]);

            $updateData = [];

            // Update display name if provided
            if ($request->has('display_name')) {
                $updateData['display_name'] = $request->display_name;
            }

            // Update country if provided
            if ($request->has('country')) {
                $updateData['country'] = $request->country;
            }

            // Handle avatar removal if requested
            if ($request->has('remove_avatar') && $request->remove_avatar == '1') {
                // Delete old avatar if exists and is not default
                if ($user->profile_image_url && (strpos($user->profile_image_url, 'avatars/') !== false || strpos($user->profile_image_url, 'images/useravatar/') !== false)) {
                    try {
                        $oldPath = parse_url($user->profile_image_url, PHP_URL_PATH);
                        $oldPath = ltrim($oldPath, '/');
                        if (Storage::disk('s3')->exists($oldPath)) {
                            Storage::disk('s3')->delete($oldPath);
                        }
                    } catch (\Exception $e) {
                        Log::warning('Could not delete old avatar during removal:', [
                            'user_id' => $userId,
                            'avatar_url' => $user->profile_image_url,
                            'error' => $e->getMessage()
                        ]);
                    }
                }
                $updateData['profile_image_url'] = null;
            }
            // Handle avatar upload if provided (only if not removing)
            else if ($request->hasFile('avatar')) {
                $avatarFile = $request->file('avatar');
                
                // Generate unique filename with UUID-like format
                $filename = 'images/useravatar/' . Str::uuid() . '.' . $avatarFile->getClientOriginalExtension();
                
                try {                // Upload to S3
                    $path = Storage::disk('s3')->put($filename, file_get_contents($avatarFile));
                    
                    if ($path) {
                        // Construct the full S3 URL
                        $bucket = config('filesystems.disks.s3.bucket');
                        $region = config('filesystems.disks.s3.region');
                        $avatarUrl = "https://{$bucket}.s3.{$region}.amazonaws.com/{$filename}";
                        $updateData['profile_image_url'] = $avatarUrl;
                        
                        // Delete old avatar if exists and is not default
                        if ($user->profile_image_url && (strpos($user->profile_image_url, 'avatars/') !== false || strpos($user->profile_image_url, 'images/useravatar/') !== false)) {
                            $oldPath = parse_url($user->profile_image_url, PHP_URL_PATH);
                            $oldPath = ltrim($oldPath, '/');
                            if (Storage::disk('s3')->exists($oldPath)) {
                                Storage::disk('s3')->delete($oldPath);
                            }
                        }
                    }
                } catch (\Exception $e) {
                    Log::error('Error uploading avatar to S3:', [
                        'user_id' => $userId,
                        'error' => $e->getMessage()
                    ]);
                    
                    return response()->json([
                        'status' => 'error',
                        'message' => 'Failed to upload avatar image'
                    ], 500);
                }
            }            // Update user if there are changes
            if (!empty($updateData)) {
                $user->update($updateData);
            }

            // Return updated user data
            return response()->json([
                'status' => 'success',
                'message' => 'Profile updated successfully',
                'data' => [
                    'user_id' => $user->user_id,
                    'display_name' => $user->display_name ?: 'User',
                    'email' => $user->email,
                    'profile_image_url' => $user->profile_image_url,
                    'country' => $user->country,
                    'account_type' => $user->account_type,
                    'created_at' => $user->created_at,
                    'updated_at' => $user->updated_at,
                ]
            ]);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Error updating user profile:', [
                'user_id' => $userId,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to update profile'
            ], 500);
        }
    }

    /**
     * Follow an artist
     */
    public function followArtist(Request $request, $artistId)
    {
        try {
            $userId = $request->user()->user_id;

            // Check if artist exists
            $artistExists = DB::table('artists')->where('artist_id', $artistId)->exists();
            if (!$artistExists) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Artist not found'
                ], 404);
            }

            // Check if already following
            $alreadyFollowing = DB::table('user_follows_artists')
                ->where('user_id', $userId)
                ->where('artist_id', $artistId)
                ->exists();

            if ($alreadyFollowing) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Already following this artist'
                ], 400);
            }

            // Add follow relationship
            DB::table('user_follows_artists')->insert([
                'user_id' => $userId,
                'artist_id' => $artistId,
                'followed_at' => now()
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Artist followed successfully'
            ]);

        } catch (\Exception $e) {
            Log::error('Error following artist:', [
                'user_id' => $request->user()->user_id ?? null,
                'artist_id' => $artistId,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to follow artist'
            ], 500);
        }
    }

    /**
     * Unfollow an artist
     */
    public function unfollowArtist(Request $request, $artistId)
    {
        try {
            $userId = $request->user()->user_id;

            // Check if currently following
            $isFollowing = DB::table('user_follows_artists')
                ->where('user_id', $userId)
                ->where('artist_id', $artistId)
                ->exists();

            if (!$isFollowing) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Not following this artist'
                ], 400);
            }

            // Remove follow relationship
            DB::table('user_follows_artists')
                ->where('user_id', $userId)
                ->where('artist_id', $artistId)
                ->delete();

            return response()->json([
                'status' => 'success',
                'message' => 'Artist unfollowed successfully'
            ]);

        } catch (\Exception $e) {
            Log::error('Error unfollowing artist:', [
                'user_id' => $request->user()->user_id ?? null,
                'artist_id' => $artistId,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to unfollow artist'
            ], 500);
        }
    }

    /**
     * Check if user is following an artist
     */
    public function checkFollowingArtist(Request $request, $artistId)
    {
        try {
            $userId = $request->user()->user_id;

            $isFollowing = DB::table('user_follows_artists')
                ->where('user_id', $userId)
                ->where('artist_id', $artistId)
                ->exists();

            return response()->json([
                'status' => 'success',
                'isFollowing' => $isFollowing
            ]);

        } catch (\Exception $e) {
            Log::error('Error checking follow status:', [
                'user_id' => $request->user()->user_id ?? null,
                'artist_id' => $artistId,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to check follow status'
            ], 500);
        }
    }

    /**
     * Follow a creator
     */
    public function followCreator(Request $request, $creatorId)
    {
        try {
            $userId = $request->user()->user_id;

            // Check if creator exists
            $creatorExists = DB::table('creator')->where('creator_id', $creatorId)->exists();
            if (!$creatorExists) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Creator not found'
                ], 404);
            }

            // Check if already following
            $alreadyFollowing = DB::table('user_follows_creators')
                ->where('user_id', $userId)
                ->where('creator_id', $creatorId)
                ->exists();

            if ($alreadyFollowing) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Already following this creator'
                ], 400);
            }

            // Add follow relationship
            DB::table('user_follows_creators')->insert([
                'user_id' => $userId,
                'creator_id' => $creatorId,
                'followed_at' => now()
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Creator followed successfully'
            ]);

        } catch (\Exception $e) {
            Log::error('Error following creator:', [
                'user_id' => $request->user()->user_id ?? null,
                'creator_id' => $creatorId,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to follow creator'
            ], 500);
        }
    }

    /**
     * Unfollow a creator
     */
    public function unfollowCreator(Request $request, $creatorId)
    {
        try {
            $userId = $request->user()->user_id;

            // Check if currently following
            $isFollowing = DB::table('user_follows_creators')
                ->where('user_id', $userId)
                ->where('creator_id', $creatorId)
                ->exists();

            if (!$isFollowing) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Not following this creator'
                ], 400);
            }

            // Remove follow relationship
            DB::table('user_follows_creators')
                ->where('user_id', $userId)
                ->where('creator_id', $creatorId)
                ->delete();

            return response()->json([
                'status' => 'success',
                'message' => 'Creator unfollowed successfully'
            ]);

        } catch (\Exception $e) {
            Log::error('Error unfollowing creator:', [
                'user_id' => $request->user()->user_id ?? null,
                'creator_id' => $creatorId,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to unfollow creator'
            ], 500);
        }
    }

    /**
     * Check if user is following a creator
     */
    public function checkFollowingCreator(Request $request, $creatorId)
    {
        try {
            $userId = $request->user()->user_id;

            $isFollowing = DB::table('user_follows_creators')
                ->where('user_id', $userId)
                ->where('creator_id', $creatorId)
                ->exists();

            return response()->json([
                'status' => 'success',
                'isFollowing' => $isFollowing
            ]);

        } catch (\Exception $e) {
            Log::error('Error checking creator follow status:', [
                'user_id' => $request->user()->user_id ?? null,
                'creator_id' => $creatorId,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to check follow status'
            ], 500);
        }
    }

    /**
     * Get user statistics including public playlists, followers, and following counts
     */
    public function getUserStats($userId)
    {
        try {
            $user = User::where('user_id', $userId)->first();

            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'User not found'
                ], 404);
            }

            // Get public playlists count
            $publicPlaylistsCount = Playlist::where('user_id', $userId)
                ->where('is_public', true)
                ->count();

            // Get followers count (people who follow this user)
            $followersCount = DB::table('user_follows_profile')
                ->where('profile_id', $userId)
                ->count();

            // Get following count (people this user follows)
            $followingUsersCount = DB::table('user_follows_profile')
                ->where('user_id', $userId)
                ->count();

            $followingArtistsCount = DB::table('user_follows_artists')
                ->where('user_id', $userId)
                ->count();

            $followingCreatorsCount = DB::table('user_follows_creators')
                ->where('user_id', $userId)
                ->count();

            // Total following count
            $followingCount = $followingUsersCount + $followingArtistsCount + $followingCreatorsCount;

            return response()->json([
                'status' => 'success',
                'data' => [
                    'public_playlists_count' => $publicPlaylistsCount,
                    'followers_count' => $followersCount,
                    'following_count' => $followingCount
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching user statistics:', [
                'user_id' => $userId,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch user statistics'
            ], 500);
        }
    }

    /**
     * Follow a user profile
     */
    public function followUserProfile(Request $request, $profileId)
    {
        try {
            $userId = $request->user()->user_id;

            // Check if user exists
            $profileUser = User::where('user_id', $profileId)->first();
            if (!$profileUser) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'User not found'
                ], 404);
            }

            // Check if user is trying to follow themselves
            if ($userId === $profileId) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Cannot follow yourself'
                ], 400);
            }

            // Check if already following
            $isAlreadyFollowing = DB::table('user_follows_profile')
                ->where('user_id', $userId)
                ->where('profile_id', $profileId)
                ->exists();

            if ($isAlreadyFollowing) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Already following this user'
                ], 400);
            }

            // Add follow relationship
            DB::table('user_follows_profile')->insert([
                'user_id' => $userId,
                'profile_id' => $profileId,
                'followed_at' => now()
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Successfully followed user'
            ]);

        } catch (\Exception $e) {
            Log::error('Error following user profile:', [
                'user_id' => $request->user()->user_id ?? null,
                'profile_id' => $profileId,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to follow user'
            ], 500);
        }
    }

    /**
     * Unfollow a user profile
     */
    public function unfollowUserProfile(Request $request, $profileId)
    {
        try {
            $userId = $request->user()->user_id;

            // Check if following
            $isFollowing = DB::table('user_follows_profile')
                ->where('user_id', $userId)
                ->where('profile_id', $profileId)
                ->exists();

            if (!$isFollowing) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Not following this user'
                ], 400);
            }

            // Remove follow relationship
            DB::table('user_follows_profile')
                ->where('user_id', $userId)
                ->where('profile_id', $profileId)
                ->delete();

            return response()->json([
                'status' => 'success',
                'message' => 'Successfully unfollowed user'
            ]);

        } catch (\Exception $e) {
            Log::error('Error unfollowing user profile:', [
                'user_id' => $request->user()->user_id ?? null,
                'profile_id' => $profileId,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to unfollow user'
            ], 500);
        }
    }

    /**
     * Check if current user is following a profile
     */
    public function checkFollowingUserProfile(Request $request, $profileId)
    {
        try {
            $userId = $request->user()->user_id;

            $isFollowing = DB::table('user_follows_profile')
                ->where('user_id', $userId)
                ->where('profile_id', $profileId)
                ->exists();

            return response()->json([
                'status' => 'success',
                'isFollowing' => $isFollowing
            ]);

        } catch (\Exception $e) {
            Log::error('Error checking user profile follow status:', [
                'user_id' => $request->user()->user_id ?? null,
                'profile_id' => $profileId,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to check follow status'
            ], 500);
        }
    }

    /**
     * Get user followers list
     */
    public function getUserFollowers($userId)
    {
        try {
            $user = User::where('user_id', $userId)->first();

            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'User not found'
                ], 404);
            }

            // Get followers (users who follow this profile)
            $followers = DB::table('user_follows_profile')
                ->join('users', 'user_follows_profile.user_id', '=', 'users.user_id')
                ->where('user_follows_profile.profile_id', $userId)
                ->select(
                    'users.user_id',
                    'users.display_name',
                    'users.profile_image_url',
                    'user_follows_profile.followed_at'
                )
                ->orderBy('user_follows_profile.followed_at', 'desc')
                ->get();

            return response()->json([
                'status' => 'success',
                'data' => $followers
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching user followers:', [
                'user_id' => $userId,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch followers'
            ], 500);
        }
    }

    /**
     * Get user following list (users, artists, creators that this user follows)
     */
    public function getUserFollowing($userId)
    {
        try {
            $user = User::where('user_id', $userId)->first();

            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'User not found'
                ], 404);
            }

            $following = [];

            // Get followed users (profiles)
            $followedUsers = DB::table('user_follows_profile')
                ->join('users', 'user_follows_profile.profile_id', '=', 'users.user_id')
                ->where('user_follows_profile.user_id', $userId)
                ->select(
                    'users.user_id as id',
                    'users.display_name as name',
                    'users.profile_image_url as image_url',
                    'user_follows_profile.followed_at',
                    DB::raw("'user' as type")
                )
                ->get();

            // Get followed artists
            $followedArtists = DB::table('user_follows_artists')
                ->join('artists', 'user_follows_artists.artist_id', '=', 'artists.artist_id')
                ->where('user_follows_artists.user_id', $userId)
                ->select(
                    'artists.artist_id as id',
                    'artists.name as name',
                    'artists.profile_image_url as image_url',
                    'user_follows_artists.followed_at',
                    DB::raw("'artist' as type")
                )
                ->get();

            // Get followed creators
            $followedCreators = DB::table('user_follows_creators')
                ->join('creator', 'user_follows_creators.creator_id', '=', 'creator.creator_id')
                ->where('user_follows_creators.user_id', $userId)
                ->select(
                    'creator.creator_id as id',
                    'creator.publisher_name as name',
                    'creator.creator_avata_url as image_url',
                    'user_follows_creators.followed_at',
                    DB::raw("'creator' as type")
                )
                ->get();

            // Combine all following data
            $following = collect()
                ->merge($followedUsers)
                ->merge($followedArtists)
                ->merge($followedCreators)
                ->sortByDesc('followed_at')
                ->values();

            return response()->json([
                'status' => 'success',
                'data' => $following
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching user following:', [
                'user_id' => $userId,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch following list'
            ], 500);
        }
    }

    /**
     * Update user profile
     */
    public function updateUserProfile(Request $request)
    {
        try {
            $validator = \Illuminate\Support\Facades\Validator::make($request->all(), [
                'user_id' => 'required|string|exists:users,user_id',
                'email' => 'required|email|max:100',
                'gender' => 'nullable|in:male,female,something else',
                'date_of_birth' => 'nullable|date',
                'current_password' => 'nullable|string'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            $user = User::where('user_id', $request->user_id)->first();

            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'User not found'
                ], 404);
            }

            // Check if email changed and if current password is required
            if ($request->email !== $user->email) {
                if (!$request->current_password) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Current password is required to change email'
                    ], 400);
                }

                // Verify current password
                if (!\Illuminate\Support\Facades\Hash::check($request->current_password, $user->password_hash)) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Current password is incorrect'
                    ], 400);
                }

                // Check if new email already exists
                $emailExists = User::where('email', $request->email)
                                  ->where('user_id', '!=', $request->user_id)
                                  ->exists();
                
                if ($emailExists) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Email is already taken'
                    ], 400);
                }
            }

            // Update user data
            $user->email = $request->email;
            
            if ($request->has('gender')) {
                $user->gender = $request->gender;
            }
            
            if ($request->has('date_of_birth') && $request->date_of_birth) {
                $user->date_of_birth = $request->date_of_birth;
            }

            $user->updated_at = now();
            $user->save();

            return response()->json([
                'success' => true,
                'message' => 'Profile updated successfully',
                'data' => [
                    'user_id' => $user->user_id,
                    'email' => $user->email,
                    'gender' => $user->gender,
                    'date_of_birth' => $user->date_of_birth,
                    'updated_at' => $user->updated_at
                ]
            ], 200);

        } catch (\Exception $e) {
            Log::error('Profile update error: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Failed to update profile'
            ], 500);
        }
    }
}
