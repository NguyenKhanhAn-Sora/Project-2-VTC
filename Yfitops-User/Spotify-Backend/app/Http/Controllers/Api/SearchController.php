<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;

class SearchController extends Controller
{
    /**
     * Perform comprehensive search across tracks, artists, podcasts, and creators
     */
    public function search(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'q' => 'required|string|min:1|max:100',
            'type' => 'sometimes|string|in:all,track,artist,podcast,creator,album,playlist_artist,playlist,profile',
            'limit' => 'sometimes|integer|min:1|max:50'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 400);
        }

        $query = trim($request->input('q'));
        $type = $request->input('type', 'all');
        $limit = $request->input('limit', 20);

        try {
            // Save search to history if user is authenticated
            if ($request->user()) {
                $this->saveSearchHistory($request->user()->user_id, $query, $type);
            }

            $results = [];

            if ($type === 'all' || $type === 'track') {
                $results['tracks'] = $this->searchTracks($query, $limit);
            }

            if ($type === 'all' || $type === 'artist') {
                $results['artists'] = $this->searchArtists($query, $limit);
            }

            if ($type === 'all' || $type === 'podcast') {
                $results['podcasts'] = $this->searchPodcasts($query, $limit);
            }

            if ($type === 'all' || $type === 'creator') {
                $results['creators'] = $this->searchCreators($query, $limit);
            }

            // Add new search types
            if ($type === 'all' || $type === 'album') {
                $results['albums'] = $this->searchAlbums($query, $limit);
            }

            if ($type === 'all' || $type === 'playlist_artist') {
                $results['playlist_artists'] = $this->searchPlaylistArtists($query, $limit);
            }

            if ($type === 'all' || $type === 'playlist') {
                $results['playlists'] = $this->searchPublicPlaylists($query, $limit);
            }

            if ($type === 'all' || $type === 'profile') {
                $results['profiles'] = $this->searchProfiles($query, $limit);
            }

            return response()->json([
                'success' => true,
                'query' => $query,
                'type' => $type,
                'data' => $results
            ]);

        } catch (\Exception $e) {
            Log::error('Search failed', [
                'query' => $query,
                'type' => $type,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Search failed',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Search tracks by title and artist name
     */
    private function searchTracks($query, $limit)
    {
        return DB::table('tracks as t')
            ->select([
                't.track_id',
                't.title',
                't.duration',
                't.audio_url',
                't.trackimage_url',
                't.explicit',
                'aa.title as album_title',
                'aa.image_url as album_image',
                'aa.listened as album_listened',
                DB::raw('GROUP_CONCAT(DISTINCT a.name SEPARATOR ", ") as artists'),
                DB::raw('GROUP_CONCAT(DISTINCT a.artist_id SEPARATOR ", ") as artist_ids'),
                DB::raw('COALESCE(aa.listened, 0) as listened_count')
            ])
            ->leftJoin('album_artist_content as aac', 't.track_id', '=', 'aac.track_id')
            ->leftJoin('album_artist as aa', 'aac.album_id', '=', 'aa.id')
            ->leftJoin('artist_tracks as at', 't.track_id', '=', 'at.track_id')
            ->leftJoin('artists as a', 'at.artist_id', '=', 'a.artist_id')
            ->where('t.is_published', true)
            ->where(function($q) use ($query) {
                $normalizedQuery = $this->removeAccents($query);
                $q->whereRaw("REPLACE(REPLACE(REPLACE(REPLACE(t.title, 'á', 'a'), 'à', 'a'), 'ả', 'a'), 'ã', 'a') LIKE ?", ["%{$normalizedQuery}%"])
                  ->orWhereRaw("REPLACE(REPLACE(REPLACE(REPLACE(a.name, 'á', 'a'), 'à', 'a'), 'ả', 'a'), 'ã', 'a') LIKE ?", ["%{$normalizedQuery}%"])
                  ->orWhere('t.title', 'LIKE', "%{$query}%")
                  ->orWhere('a.name', 'LIKE', "%{$query}%");
            })
            ->groupBy([
                't.track_id', 
                't.title', 
                't.duration', 
                't.audio_url', 
                't.trackimage_url', 
                't.explicit',
                'aa.title',
                'aa.image_url',
                'aa.listened'
            ])
            ->orderByRaw("
                CASE 
                    WHEN t.title LIKE ? THEN 1
                    WHEN t.title LIKE ? THEN 2
                    ELSE 3
                END, listened_count DESC
            ", [
                "{$query}%",     // Title starts with query
                "%{$query}%"     // Title contains query
            ])
            ->limit($limit)
            ->get()
            ->map(function($track) {
                return [
                    'track_id' => $track->track_id,
                    'title' => $track->title,
                    'duration' => $track->duration,
                    'audio_url' => $track->audio_url,
                    'cover_image' => $track->trackimage_url ?: $track->album_image,
                    'explicit' => (bool)$track->explicit,
                    'listened_count' => $track->listened_count,
                    'album' => [
                        'title' => $track->album_title,
                        'image_url' => $track->album_image
                    ],
                    'artist_name' => $track->artists ?: 'Unknown Artist',
                    'artists' => $track->artists ? explode(', ', $track->artists) : [],
                    'artist_ids' => $track->artist_ids ? explode(', ', $track->artist_ids) : []
                ];
            });
    }

    /**
     * Search artists by name
     */
    private function searchArtists($query, $limit)
    {
        return DB::table('artists as a')
            ->select([
                'a.artist_id',
                'a.name',
                'a.bio',
                'a.verified',
                'a.profile_image_url',
                'a.header_image_url',
                DB::raw('COALESCE(COUNT(ufa.user_id), 0) as followers_count')
            ])
            ->leftJoin('user_follows_artists as ufa', 'a.artist_id', '=', 'ufa.artist_id')
            ->where('a.name', 'LIKE', "%{$query}%")
            ->groupBy([
                'a.artist_id',
                'a.name', 
                'a.bio',
                'a.verified',
                'a.profile_image_url',
                'a.header_image_url'
            ])
            ->orderByRaw("
                CASE 
                    WHEN a.name LIKE ? THEN 1
                    WHEN a.name LIKE ? THEN 2
                    ELSE 3
                END, followers_count DESC
            ", ["{$query}%", "%{$query}%"])
            ->limit($limit)
            ->get()
            ->map(function($artist) {
                return [
                    'artist_id' => $artist->artist_id,
                    'name' => $artist->name,
                    'bio' => $artist->bio,
                    'verified' => (bool)$artist->verified,
                    'profile_image_url' => $artist->profile_image_url,
                    'header_image_url' => $artist->header_image_url,
                    'followers' => (int)$artist->followers_count
                ];
            });
    }

    /**
     * Search podcasts by title and description
     */
    private function searchPodcasts($query, $limit)
    {
        // Since podcasts don't have direct listened count, we'll use a subquery to count plays from recently played
        return DB::table('podcast as p')
            ->select([
                'p.podcast_id',
                'p.title',
                'p.description',
                'p.duration',
                'p.podcast_image_url',
                'p.publisher_name',
                'p.release_date',
                'p.audio_url',
                'p.explicit',
                'p.status',
                'c.creator_name',
                'c.creator_id',
                DB::raw('(SELECT COUNT(*) FROM user_recently_played WHERE content_id = p.podcast_id AND content_type = "podcast") as play_count')
            ])
            ->leftJoin('creator as c', 'p.creator_id', '=', 'c.creator_id')
            ->where('p.status', 'published')
            ->where(function($q) use ($query) {
                $normalizedQuery = $this->removeAccents($query);
                $q->whereRaw("REPLACE(REPLACE(REPLACE(REPLACE(p.title, 'á', 'a'), 'à', 'a'), 'ả', 'a'), 'ã', 'a') LIKE ?", ["%{$normalizedQuery}%"])
                  ->orWhereRaw("REPLACE(REPLACE(REPLACE(REPLACE(p.description, 'á', 'a'), 'à', 'a'), 'ả', 'a'), 'ã', 'a') LIKE ?", ["%{$normalizedQuery}%"])
                  ->orWhereRaw("REPLACE(REPLACE(REPLACE(REPLACE(p.publisher_name, 'á', 'a'), 'à', 'a'), 'ả', 'a'), 'ã', 'a') LIKE ?", ["%{$normalizedQuery}%"])
                  ->orWhere('p.title', 'LIKE', "%{$query}%")
                  ->orWhere('p.description', 'LIKE', "%{$query}%")
                  ->orWhere('p.publisher_name', 'LIKE', "%{$query}%");
            })
            ->orderByRaw("
                CASE 
                    WHEN p.title LIKE ? THEN 1
                    WHEN p.title LIKE ? THEN 2
                    WHEN p.publisher_name LIKE ? THEN 3
                    WHEN p.description LIKE ? THEN 4
                    ELSE 5
                END, play_count DESC
            ", [
                "{$query}%",
                "%{$query}%", 
                "%{$query}%",
                "%{$query}%"
            ])
            ->limit($limit)
            ->get()
            ->map(function($podcast) {
                return [
                    'podcast_id' => $podcast->podcast_id,
                    'title' => $podcast->title,
                    'description' => $podcast->description,
                    'duration' => $podcast->duration,
                    'cover_image' => $podcast->podcast_image_url,
                    'publisher_name' => $podcast->publisher_name,
                    'release_date' => $podcast->release_date,
                    'audio_url' => $podcast->audio_url,
                    'explicit' => (bool)$podcast->explicit,
                    'status' => $podcast->status,
                    'play_count' => $podcast->play_count,
                    'creator_name' => $podcast->creator_name,
                    'creator_id' => $podcast->creator_id
                ];
            });
    }

    /**
     * Search creators by publisher name only
     */
    private function searchCreators($query, $limit)
    {
        return DB::table('creator')
            ->select([
                'creator_id',
                'creator_name',
                'description',
                'creator_avata_url',
                'publisher_name',
                'language',
                'creator_category',
                'explicit',
                DB::raw('(SELECT COUNT(*) FROM user_follows_creators WHERE creator_id = creator.creator_id) as followers_count')
            ])
            ->where('publisher_name', 'LIKE', "%{$query}%")
            ->orderByRaw("
                CASE 
                    WHEN publisher_name LIKE ? THEN 1
                    WHEN publisher_name LIKE ? THEN 2
                    ELSE 3
                END
            ", ["{$query}%", "%{$query}%"])
            ->limit($limit)
            ->get()
            ->map(function($creator) {
                return [
                    'creator_id' => $creator->creator_id,
                    'creator_name' => $creator->creator_name,
                    'description' => $creator->description,
                    'avatar_url' => $creator->creator_avata_url,
                    'publisher_name' => $creator->publisher_name,
                    'language' => $creator->language,
                    'category' => $creator->creator_category,
                    'explicit' => (bool)$creator->explicit,
                    'followers_count' => $creator->followers_count
                ];
            });
    }    /**
     * Save search query to user's search history
     * Only saves if user is authenticated, guests can search but history won't be saved
     */
    private function saveSearchHistory($userId, $query, $type, $resultCount = 0)
    {
        // Only save search history for authenticated users
        if (!$userId) {
            return; // Guest users - don't save history
        }

        try {
            DB::table('search_history')->insert([
                'user_id' => $userId,
                'search_query' => $query,
                'search_type' => $type,
                'result_count' => $resultCount,
                'ip_address' => request()->ip(),
                'searched_at' => now(),
                'created_at' => now(),
                'updated_at' => now()
            ]);

            // Keep only last 50 searches per user
            $this->cleanupSearchHistory($userId);
        } catch (\Exception $e) {
            Log::warning('Failed to save search history', [
                'user_id' => $userId,
                'query' => $query,
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Clean up old search history entries
     */
    private function cleanupSearchHistory($userId)
    {
        $keepCount = 50;
        
        $oldEntries = DB::table('search_history')
            ->where('user_id', $userId)
            ->orderBy('searched_at', 'desc')
            ->skip($keepCount)
            ->pluck('id');

        if ($oldEntries->isNotEmpty()) {
            DB::table('search_history')
                ->whereIn('id', $oldEntries)
                ->delete();
        }
    }

    /**
     * Get user's search history
     */
    public function getSearchHistory(Request $request)
    {
        if (!$request->user()) {
            return response()->json([
                'success' => false,
                'message' => 'Authentication required'
            ], 401);
        }

        $limit = $request->input('limit', 20);

        $history = DB::table('search_history')
            ->where('user_id', $request->user()->user_id)
            ->orderBy('searched_at', 'desc')
            ->limit($limit)
            ->get(['search_query', 'search_type', 'searched_at'])
            ->map(function($item) {
                return [
                    'query' => $item->search_query,
                    'type' => $item->search_type,
                    'searched_at' => $item->searched_at
                ];
            });

        return response()->json([
            'success' => true,
            'history' => $history
        ]);
    }

    /**
     * Clear user's search history
     */
    public function clearSearchHistory(Request $request)
    {
        if (!$request->user()) {
            return response()->json([
                'success' => false,
                'message' => 'Authentication required'
            ], 401);
        }

        try {
            DB::table('search_history')
                ->where('user_id', $request->user()->user_id)
                ->delete();

            return response()->json([
                'success' => true,
                'message' => 'Search history cleared successfully'
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to clear search history', [
                'user_id' => $request->user()->user_id,
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to clear search history'
            ], 500);
        }
    }

    /**
     * Delete a specific search history item
     */
    public function deleteSearchHistoryItem(Request $request)
    {
        if (!$request->user()) {
            return response()->json([
                'success' => false,
                'message' => 'Authentication required'
            ], 401);
        }

        $validator = Validator::make($request->all(), [
            'query' => 'required|string|max:255'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 400);
        }

        try {
            $deleted = DB::table('search_history')
                ->where('user_id', $request->user()->user_id)
                ->where('search_query', $request->input('query'))
                ->delete();

            if ($deleted > 0) {
                return response()->json([
                    'success' => true,
                    'message' => 'Search history item deleted successfully'
                ]);
            } else {
                return response()->json([
                    'success' => false,
                    'message' => 'Search history item not found'
                ], 404);
            }
        } catch (\Exception $e) {
            Log::error('Failed to delete search history item', [
                'user_id' => $request->user()->user_id,
                'query' => $request->input('query'),
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to delete search history item'
            ], 500);
        }
    }

    /**
     * Search albums by title and artist name
     */
    private function searchAlbums($query, $limit)
    {
        return DB::table('album_artist as aa')
            ->select([
                'aa.id as album_id',
                'aa.title',
                'aa.description',
                'aa.image_url',
                'aa.listened',
                'aa.created_at',
                'a.name as artist_name',
                'a.artist_id',
                'a.profile_image_url as artist_image'
            ])
            ->join('artists as a', 'aa.artist_id', '=', 'a.artist_id')
            ->where(function($q) use ($query) {
                // Remove accents and normalize for better search
                $normalizedQuery = $this->removeAccents($query);
                $q->whereRaw("REPLACE(REPLACE(REPLACE(REPLACE(aa.title, 'á', 'a'), 'à', 'a'), 'ả', 'a'), 'ã', 'a') LIKE ?", ["%{$normalizedQuery}%"])
                  ->orWhereRaw("REPLACE(REPLACE(REPLACE(REPLACE(a.name, 'á', 'a'), 'à', 'a'), 'ả', 'a'), 'ã', 'a') LIKE ?", ["%{$normalizedQuery}%"])
                  ->orWhere('aa.title', 'LIKE', "%{$query}%")
                  ->orWhere('a.name', 'LIKE', "%{$query}%");
            })
            ->orderByRaw("
                CASE 
                    WHEN aa.title LIKE ? THEN 1
                    WHEN aa.title LIKE ? THEN 2
                    WHEN a.name LIKE ? THEN 3
                    ELSE 4
                END, aa.listened DESC
            ", ["{$query}%", "%{$query}%", "%{$query}%"])
            ->limit($limit)
            ->get()
            ->map(function($album) {
                return [
                    'album_id' => $album->album_id,
                    'title' => $album->title,
                    'description' => $album->description,
                    'image_url' => $album->image_url,
                    'listened' => $album->listened,
                    'created_at' => $album->created_at,
                    'artist' => [
                        'artist_id' => $album->artist_id,
                        'name' => $album->artist_name,
                        'image_url' => $album->artist_image
                    ]
                ];
            });
    }

    /**
     * Search playlist artists by title and artist name
     */
    private function searchPlaylistArtists($query, $limit)
    {
        return DB::table('playlist_artist as pa')
            ->select([
                'pa.id as playlist_id',
                'pa.title',
                'pa.description',
                'pa.image_url',
                'pa.listened',
                'pa.created_at',
                'a.name as artist_name',
                'a.artist_id',
                'a.profile_image_url as artist_image'
            ])
            ->join('artists as a', 'pa.artist_id', '=', 'a.artist_id')
            ->where(function($q) use ($query) {
                $normalizedQuery = $this->removeAccents($query);
                $q->whereRaw("REPLACE(REPLACE(REPLACE(REPLACE(pa.title, 'á', 'a'), 'à', 'a'), 'ả', 'a'), 'ã', 'a') LIKE ?", ["%{$normalizedQuery}%"])
                  ->orWhereRaw("REPLACE(REPLACE(REPLACE(REPLACE(a.name, 'á', 'a'), 'à', 'a'), 'ả', 'a'), 'ã', 'a') LIKE ?", ["%{$normalizedQuery}%"])
                  ->orWhere('pa.title', 'LIKE', "%{$query}%")
                  ->orWhere('a.name', 'LIKE', "%{$query}%");
            })
            ->orderByRaw("
                CASE 
                    WHEN pa.title LIKE ? THEN 1
                    WHEN pa.title LIKE ? THEN 2
                    WHEN a.name LIKE ? THEN 3
                    ELSE 4
                END, pa.listened DESC
            ", ["{$query}%", "%{$query}%", "%{$query}%"])
            ->limit($limit)
            ->get()
            ->map(function($playlist) {
                return [
                    'playlist_id' => $playlist->playlist_id,
                    'title' => $playlist->title,
                    'description' => $playlist->description,
                    'image_url' => $playlist->image_url,
                    'listened' => $playlist->listened,
                    'created_at' => $playlist->created_at,
                    'artist' => [
                        'artist_id' => $playlist->artist_id,
                        'name' => $playlist->artist_name,
                        'image_url' => $playlist->artist_image
                    ]
                ];
            });
    }

    /**
     * Search public playlists by title and owner name
     */
    private function searchPublicPlaylists($query, $limit)
    {
        return DB::table('playlists as p')
            ->select([
                'p.playlist_id',
                'p.title',
                'p.description',
                'p.playlist_image_url',
                'p.content_type',
                'p.created_at',
                'u.display_name as owner_name',
                'u.user_id as owner_id',
                'u.profile_image_url as owner_image',
                // Count saves from user_saves_playlists_profile table for user playlists
                DB::raw('(SELECT COUNT(*) FROM user_saves_playlists_profile WHERE playlist_id = p.playlist_id) as saves_count'),
                // Count content in playlist
                DB::raw('(SELECT COUNT(*) FROM playlist_content WHERE playlist_id = p.playlist_id) as content_count')
            ])
            ->join('users as u', 'p.user_id', '=', 'u.user_id')
            ->where('p.is_public', true)
            // Only show playlists that have content
            ->whereRaw('(SELECT COUNT(*) FROM playlist_content WHERE playlist_id = p.playlist_id) > 0')
            ->where(function($q) use ($query) {
                $normalizedQuery = $this->removeAccents($query);
                $q->whereRaw("REPLACE(REPLACE(REPLACE(REPLACE(p.title, 'á', 'a'), 'à', 'a'), 'ả', 'a'), 'ã', 'a') LIKE ?", ["%{$normalizedQuery}%"])
                  ->orWhereRaw("REPLACE(REPLACE(REPLACE(REPLACE(u.display_name, 'á', 'a'), 'à', 'a'), 'ả', 'a'), 'ã', 'a') LIKE ?", ["%{$normalizedQuery}%"])
                  ->orWhere('p.title', 'LIKE', "%{$query}%")
                  ->orWhere('u.display_name', 'LIKE', "%{$query}%");
            })
            ->orderByRaw("
                CASE 
                    WHEN p.title LIKE ? THEN 1
                    WHEN p.title LIKE ? THEN 2
                    WHEN u.display_name LIKE ? THEN 3
                    ELSE 4
                END, saves_count DESC
            ", ["{$query}%", "%{$query}%", "%{$query}%"])
            ->limit($limit)
            ->get()
            ->map(function($playlist) {
                return [
                    'playlist_id' => $playlist->playlist_id,
                    'title' => $playlist->title,
                    'description' => $playlist->description,
                    'image_url' => $playlist->playlist_image_url,
                    'content_type' => $playlist->content_type,
                    'created_at' => $playlist->created_at,
                    'saves_count' => $playlist->saves_count,
                    'content_count' => $playlist->content_count,
                    'owner' => [
                        'user_id' => $playlist->owner_id,
                        'name' => $playlist->owner_name,
                        'image_url' => $playlist->owner_image
                    ]
                ];
            });
    }

    /**
     * Search user profiles by display name and email
     */
    private function searchProfiles($query, $limit)
    {
        return DB::table('users as u')
            ->select([
                'u.user_id',
                'u.display_name',
                'u.email',
                'u.profile_image_url',
                'u.account_type',
                'u.role',
                'u.created_at',
                DB::raw('(SELECT COUNT(*) FROM user_follows_profile WHERE profile_id = u.user_id) as followers_count')
            ])
            ->where(function($q) use ($query) {
                $normalizedQuery = $this->removeAccents($query);
                $q->whereRaw("REPLACE(REPLACE(REPLACE(REPLACE(u.display_name, 'á', 'a'), 'à', 'a'), 'ả', 'a'), 'ã', 'a') LIKE ?", ["%{$normalizedQuery}%"])
                  ->orWhere('u.display_name', 'LIKE', "%{$query}%")
                  ->orWhere('u.email', 'LIKE', "%{$query}%");
            })
            ->whereNotNull('u.display_name')
            ->where('u.role', 'user') // Only search for users with role = 'user'
            ->orderBy(DB::raw('RAND()')) // Random order as requested
            ->limit($limit)
            ->get()
            ->map(function($user) {
                return [
                    'user_id' => $user->user_id,
                    'display_name' => $user->display_name,
                    'email' => $user->email,
                    'profile_image_url' => $user->profile_image_url,
                    'account_type' => $user->account_type,
                    'role' => $user->role,
                    'followers_count' => $user->followers_count,
                    'created_at' => $user->created_at
                ];
            });
    }

    /**
     * Remove Vietnamese accents for better search
     */
    private function removeAccents($string)
    {
        $accents = [
            'à','á','ạ','ả','ã','â','ầ','ấ','ậ','ẩ','ẫ','ă','ằ','ắ','ặ','ẳ','ẵ',
            'è','é','ẹ','ẻ','ẽ','ê','ề','ế','ệ','ể','ễ',
            'ì','í','ị','ỉ','ĩ',
            'ò','ó','ọ','ỏ','õ','ô','ồ','ố','ộ','ổ','ỗ','ơ','ờ','ớ','ợ','ở','ỡ',
            'ù','ú','ụ','ủ','ũ','ư','ừ','ứ','ự','ử','ữ',
            'ỳ','ý','ỵ','ỷ','ỹ',
            'đ',
            'À','Á','Ạ','Ả','Ã','Â','Ầ','Ấ','Ậ','Ẩ','Ẫ','Ă','Ằ','Ắ','Ặ','Ẳ','Ẵ',
            'È','É','Ẹ','Ẻ','Ẽ','Ê','Ề','Ế','Ệ','Ể','Ễ',
            'Ì','Í','Ị','Ỉ','Ĩ',
            'Ò','Ó','Ọ','Ỏ','Õ','Ô','Ồ','Ố','Ộ','Ổ','Ỗ','Ơ','Ờ','Ớ','Ợ','Ở','Ỡ',
            'Ù','Ú','Ụ','Ủ','Ũ','Ư','Ừ','Ứ','Ự','Ử','Ữ',
            'Ỳ','Ý','Ỵ','Ỷ','Ỹ',
            'Đ'
        ];
        
        $noAccents = [
            'a','a','a','a','a','a','a','a','a','a','a','a','a','a','a','a','a',
            'e','e','e','e','e','e','e','e','e','e','e',
            'i','i','i','i','i',
            'o','o','o','o','o','o','o','o','o','o','o','o','o','o','o','o','o',
            'u','u','u','u','u','u','u','u','u','u','u',
            'y','y','y','y','y',
            'd',
            'A','A','A','A','A','A','A','A','A','A','A','A','A','A','A','A','A',
            'E','E','E','E','E','E','E','E','E','E','E',
            'I','I','I','I','I',
            'O','O','O','O','O','O','O','O','O','O','O','O','O','O','O','O','O',
            'U','U','U','U','U','U','U','U','U','U','U',
            'Y','Y','Y','Y','Y',
            'D'
        ];
        
        return str_replace($accents, $noAccents, $string);
    }
}
