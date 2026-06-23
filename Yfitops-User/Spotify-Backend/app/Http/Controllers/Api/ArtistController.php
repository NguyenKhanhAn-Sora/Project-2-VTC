<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ArtistController extends Controller
{
    /**
     * Get artist by ID with their tracks and details
     */
    public function show($id)
    {
        try {            // Get artist basic information
            $artist = DB::table('artists')
                ->select(
                    'artists.artist_id',
                    'artists.name',
                    'artists.profile_image_url',
                    'artists.header_image_url',
                    'artists.bio',
                    'artists.verified',
                    'artists.created_at',
                    'artists.updated_at'
                )
                ->where('artist_id', $id)
                ->first();
            
            if (!$artist) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Artist not found'
                ], 404);
            }
              // Get artist's tracks from artist_tracks table
            $tracks = DB::table('tracks')
                ->select(
                    'tracks.track_id',
                    'tracks.title',
                    'tracks.duration',
                    'tracks.audio_url',
                    'tracks.trackimage_url',
                    'tracks.explicit',
                    'tracks.created_at',
                    'artist_tracks.role'
                )
                ->join('artist_tracks', 'tracks.track_id', '=', 'artist_tracks.track_id')
                ->where('artist_tracks.artist_id', $artist->artist_id)
                ->where('tracks.is_published', true)
                ->orderBy('tracks.created_at', 'desc')
                ->get();
                  // Get top tracks (most played) for this artist
            $topTracks = DB::table('tracks')
                ->select(
                    'tracks.track_id',
                    'tracks.title',
                    'tracks.duration',
                    'tracks.audio_url',
                    'tracks.trackimage_url',
                    'tracks.explicit',
                    'tracks.created_at',
                    DB::raw('COUNT(user_recently_played.id) as play_count')
                )
                ->join('artist_tracks', 'tracks.track_id', '=', 'artist_tracks.track_id')
                ->leftJoin('user_recently_played', function($join) {
                    $join->on('tracks.track_id', '=', 'user_recently_played.content_id')
                         ->where('user_recently_played.content_type', '=', 'track');
                })
                ->where('artist_tracks.artist_id', $artist->artist_id)
                ->where('tracks.is_published', true)
                ->groupBy(
                    'tracks.track_id',
                    'tracks.title', 
                    'tracks.duration',
                    'tracks.audio_url',
                    'tracks.trackimage_url',
                    'tracks.explicit',
                    'tracks.created_at'
                )
                ->orderBy('play_count', 'desc')
                ->limit(10)
                ->get();
            
            // Process top tracks data to add missing fields
            foreach ($topTracks as $track) {
                // Get other artists for this track (collaborations)
                $other_artists = DB::table('artists')
                    ->select('artists.name')
                    ->join('artist_tracks', 'artists.artist_id', '=', 'artist_tracks.artist_id')
                    ->where('artist_tracks.track_id', $track->track_id)
                    ->where('artists.artist_id', '!=', $artist->artist_id)
                    ->get()
                    ->pluck('name')
                    ->toArray();
                
                // Create artist_name field for consistency
                $track->artist_name = !empty($other_artists) 
                    ? $artist->name . ', ' . implode(', ', $other_artists)
                    : $artist->name;
                    
                $track->content_type = 'track';
            }
            
            // For each track, get play count
            foreach ($tracks as $track) {
                $play_count = DB::table('user_recently_played')
                    ->where('content_id', $track->track_id)
                    ->where('content_type', 'track')
                    ->count();
                
                $track->play_count = $play_count;
                
                // Get other artists for this track (collaborations)
                $other_artists = DB::table('artists')
                    ->select('artists.name')
                    ->join('artist_tracks', 'artists.artist_id', '=', 'artist_tracks.artist_id')
                    ->where('artist_tracks.track_id', $track->track_id)
                    ->where('artists.artist_id', '!=', $artist->artist_id)
                    ->get()
                    ->pluck('name')
                    ->toArray();
                
                // Create artist_name field for consistency
                $track->artist_name = !empty($other_artists) 
                    ? $artist->name . ', ' . implode(', ', $other_artists)
                    : $artist->name;
                    
                $track->content_type = 'track';
            }
              // Get follower count (if user_follows_artists table is used)
            $follower_count = DB::table('user_follows_artists')
                ->where('artist_id', $artist->artist_id)
                ->count();
                
            // Get total listens in last 30 days for this artist
            $thirtyDaysAgo = now()->subDays(30);
            $monthly_listeners = DB::table('user_recently_played')
                ->join('tracks', 'user_recently_played.content_id', '=', 'tracks.track_id')
                ->join('artist_tracks', 'tracks.track_id', '=', 'artist_tracks.track_id')
                ->where('user_recently_played.content_type', 'track')
                ->where('artist_tracks.artist_id', $artist->artist_id)
                ->where('user_recently_played.played_at', '>=', $thirtyDaysAgo)
                ->count();            $artist->follower_count = $follower_count;
            $artist->monthly_listeners = $monthly_listeners;
            $artist->tracks = $tracks;
            $artist->top_tracks = $topTracks;
            $artist->tracks_count = $tracks->count();
            
            return response()->json([
                'status' => 'success',
                'data' => $artist
            ]);
            
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to retrieve artist',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    
    /**
     * Get all artists
     */
    public function index()
    {
        try {
            $artists = DB::table('artists')
                ->select(
                    'artists.artist_id',
                    'artists.name',
                    'artists.profile_image_url',
                    'artists.bio',
                    'artists.verified',
                    'artists.created_at'
                )
                ->orderBy('name', 'asc')
                ->get();
            
            // For each artist, get track count and follower count
            foreach ($artists as $artist) {
                $track_count = DB::table('artist_tracks')
                    ->where('artist_id', $artist->artist_id)
                    ->count();
                
                $follower_count = DB::table('user_follows_artists')
                    ->where('artist_id', $artist->artist_id)
                    ->count();
                
                $artist->tracks_count = $track_count;
                $artist->follower_count = $follower_count;
            }
            
            return response()->json([
                'status' => 'success',
                'data' => $artists
            ]);
            
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to retrieve artists',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    
    /**
     * Get artist's top tracks
     */
    public function getTopTracks($id)
    {
        try {
            $tracks = DB::table('tracks')
                ->select(
                    'tracks.track_id',
                    'tracks.title',
                    'tracks.duration',
                    'tracks.audio_url',
                    'tracks.trackimage_url',
                    'tracks.explicit',
                    'tracks.created_at'
                )
                ->join('artist_tracks', 'tracks.track_id', '=', 'artist_tracks.track_id')
                ->where('artist_tracks.artist_id', $id)
                ->where('tracks.is_published', true)
                ->orderByDesc(
                    DB::table('user_recently_played')
                        ->selectRaw('COUNT(*)')
                        ->where('content_id', DB::raw('tracks.track_id'))
                        ->where('content_type', 'track')
                )
                ->limit(10)
                ->get();
            
            // Add play count and artist name for each track
            foreach ($tracks as $track) {
                $play_count = DB::table('user_recently_played')
                    ->where('content_id', $track->track_id)
                    ->where('content_type', 'track')
                    ->count();
                
                $track->play_count = $play_count;
                
                // Get artist name
                $artist_name = DB::table('artists')
                    ->where('artist_id', $id)
                    ->value('name');
                
                $track->artist_name = $artist_name ?: 'Unknown Artist';
                $track->content_type = 'track';
            }
            
            return response()->json([
                'status' => 'success',
                'data' => $tracks
            ]);
            
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to retrieve top tracks',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    
    /**
     * Get popular artists based on recently played tracks in last 30 days
     */
    public function getPopularArtists(Request $request)
    {
        try {
            $limit = $request->query('limit', 10);
            $thirtyDaysAgo = now()->subDays(30);
            
            $artists = DB::table('artists')
                ->select(
                    'artists.artist_id',
                    'artists.name',
                    'artists.profile_image_url',
                    'artists.bio',
                    'artists.verified',
                    DB::raw('COUNT(DISTINCT user_recently_played.id) as play_count'),
                    DB::raw('COUNT(DISTINCT user_recently_played.user_id) as unique_listeners')
                )
                ->join('artist_tracks', 'artists.artist_id', '=', 'artist_tracks.artist_id')
                ->join('tracks', 'artist_tracks.track_id', '=', 'tracks.track_id')
                ->join('user_recently_played', function($join) {
                    $join->on('tracks.track_id', '=', 'user_recently_played.content_id')
                         ->where('user_recently_played.content_type', '=', 'track');
                })
                ->where('user_recently_played.played_at', '>=', $thirtyDaysAgo)
                ->where('tracks.is_published', true)
                ->groupBy(
                    'artists.artist_id',
                    'artists.name',
                    'artists.profile_image_url',
                    'artists.bio',
                    'artists.verified'
                )
                ->having('play_count', '>', 0)
                ->orderBy('play_count', 'desc')
                ->orderBy('unique_listeners', 'desc')
                ->limit($limit)
                ->get();

            // Get additional info for each artist
            foreach ($artists as $artist) {
                // Get follower count
                $follower_count = DB::table('user_follows_artists')
                    ->where('artist_id', $artist->artist_id)
                    ->count();
                
                // Get total tracks count
                $tracks_count = DB::table('artist_tracks')
                    ->where('artist_id', $artist->artist_id)
                    ->count();
                
                $artist->follower_count = $follower_count;
                $artist->tracks_count = $tracks_count;
                $artist->monthly_listeners = $artist->unique_listeners;
            }

            return response()->json([
                'status' => 'success',
                'data' => $artists,
                'message' => 'Popular artists retrieved successfully'
            ]);
            
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to retrieve popular artists',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    
    /**
     * Get random artist content from user's followed artists for "More from Artist" section
     */
    public function getMoreFromFollowedArtist(Request $request)
    {
        try {
            $user = $request->user();
            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'User not authenticated'
                ], 401);
            }

            $limit = $request->get('limit', 10);

            // Get random followed artist
            $followedArtist = DB::table('user_follows_artists')
                ->join('artists', 'user_follows_artists.artist_id', '=', 'artists.artist_id')
                ->where('user_follows_artists.user_id', $user->user_id)
                ->select('artists.artist_id', 'artists.name', 'artists.profile_image_url')
                ->inRandomOrder()
                ->first();

            if (!$followedArtist) {
                return response()->json([
                    'status' => 'success',
                    'data' => [],
                    'artist' => null,
                    'message' => 'No followed artists found'
                ]);
            }

            // Get mixed content from this artist (tracks, albums, playlists)
            $items = collect();

            // Get artist's tracks
            $tracks = DB::table('tracks')
                ->select(
                    'tracks.track_id as id',
                    'tracks.title as name',
                    'tracks.trackimage_url as image',
                    'tracks.audio_url',
                    DB::raw("'track' as type"),
                    DB::raw("'track' as content_type"),
                    DB::raw("'{$followedArtist->artist_id}' as artist_id"),
                    DB::raw("'{$followedArtist->name}' as artist_name")
                )
                ->join('artist_tracks', 'tracks.track_id', '=', 'artist_tracks.track_id')
                ->where('artist_tracks.artist_id', $followedArtist->artist_id)
                ->where('tracks.is_published', true)
                ->where('tracks.moderation_status', 'approved')
                ->limit(6)
                ->get();

            // Get artist's albums
            $albums = DB::table('album_artist')
                ->select(
                    'album_artist.id',
                    'album_artist.title as name',
                    'album_artist.image_url as image',
                    DB::raw("'album' as type"),
                    DB::raw("'album' as content_type"),
                    'album_artist.artist_id',
                    DB::raw("'{$followedArtist->name}' as artist_name"),
                    'album_artist.created_at'
                )
                ->where('album_artist.artist_id', $followedArtist->artist_id)
                ->limit(4)
                ->get();

            // Get artist's playlists
            $playlists = DB::table('playlist_artist')
                ->select(
                    'playlist_artist.id',
                    'playlist_artist.title as name',
                    'playlist_artist.image_url as image',
                    DB::raw("'playlist' as type"),
                    DB::raw("'playlist' as content_type"),
                    'playlist_artist.artist_id',
                    DB::raw("'{$followedArtist->name}' as artist_name"),
                    'playlist_artist.created_at'
                )
                ->where('playlist_artist.artist_id', $followedArtist->artist_id)
                ->limit(4)
                ->get();

            // Merge all items and shuffle
            $items = $tracks->concat($albums)->concat($playlists);
            
            // For tracks, add multiple artists information
            foreach ($items as $item) {
                if ($item->type === 'track') {
                    // Get all artists for this track
                    $allArtists = DB::table('artist_tracks')
                        ->join('artists', 'artist_tracks.artist_id', '=', 'artists.artist_id')
                        ->where('artist_tracks.track_id', $item->id)
                        ->select('artists.artist_id as id', 'artists.name')
                        ->get();
                    
                    // Convert to proper array format for frontend
                    $artistsArray = [];
                    foreach ($allArtists as $artist) {
                        $artistsArray[] = [
                            'id' => $artist->id,
                            'name' => $artist->name
                        ];
                    }
                    
                    $item->artists = $artistsArray;
                    
                    // Update artist_name to include all artists
                    if (count($artistsArray) > 1) {
                        $item->artist_name = implode(', ', array_column($artistsArray, 'name'));
                    }
                }
                
                // Ensure proper fallback images
                if (empty($item->image) || $item->image === null) {
                    $item->image = 'https://via.placeholder.com/300?text=' . urlencode($item->name);
                }
            }

            // Shuffle and limit to requested amount
            $shuffledItems = $items->shuffle()->take($limit);

            // Check if there are more items available
            $totalAvailable = $items->count();
            $hasMore = $totalAvailable > $limit;

            return response()->json([
                'status' => 'success',
                'data' => $shuffledItems->values(),
                'artist' => [
                    'artist_id' => $followedArtist->artist_id,
                    'name' => $followedArtist->name,
                    'profile_image_url' => $followedArtist->profile_image_url
                ],
                'meta' => [
                    'has_more' => $hasMore,
                    'total_available' => $totalAvailable,
                    'limit' => $limit
                ],
                'message' => 'More from artist content retrieved successfully'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to retrieve more from artist content',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get all content from a specific followed artist with pagination for Explore page
     */
    public function getAllFromFollowedArtist(Request $request, $artistId)
    {
        try {
            $user = $request->user();
            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'User not authenticated'
                ], 401);
            }

            // Check if user follows this artist
            $isFollowing = DB::table('user_follows_artists')
                ->where('user_id', $user->user_id)
                ->where('artist_id', $artistId)
                ->exists();

            if (!$isFollowing) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You do not follow this artist'
                ], 403);
            }

            $page = $request->get('page', 1);
            $limit = $request->get('limit', 30);
            $offset = ($page - 1) * $limit;

            // Get artist info
            $artist = DB::table('artists')
                ->where('artist_id', $artistId)
                ->select('artist_id', 'name', 'profile_image_url')
                ->first();

            if (!$artist) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Artist not found'
                ], 404);
            }

            // Get all content from this artist
            $items = collect();

            // Get artist's tracks
            $tracks = DB::table('tracks')
                ->select(
                    'tracks.track_id as id',
                    'tracks.title as name',
                    'tracks.trackimage_url as image',
                    'tracks.audio_url',
                    DB::raw("'track' as type"),
                    DB::raw("'track' as content_type"),
                    DB::raw("'{$artist->artist_id}' as artist_id"),
                    DB::raw("'{$artist->name}' as artist_name"),
                    'tracks.created_at'
                )
                ->join('artist_tracks', 'tracks.track_id', '=', 'artist_tracks.track_id')
                ->where('artist_tracks.artist_id', $artist->artist_id)
                ->where('tracks.is_published', true)
                ->where('tracks.moderation_status', 'approved')
                ->get();

            // Get artist's albums
            $albums = DB::table('album_artist')
                ->select(
                    'album_artist.id',
                    'album_artist.title as name',
                    'album_artist.image_url as image',
                    DB::raw("'album' as type"),
                    DB::raw("'album' as content_type"),
                    'album_artist.artist_id',
                    DB::raw("'{$artist->name}' as artist_name"),
                    'album_artist.created_at'
                )
                ->where('album_artist.artist_id', $artist->artist_id)
                ->get();

            // Get artist's playlists
            $playlists = DB::table('playlist_artist')
                ->select(
                    'playlist_artist.id',
                    'playlist_artist.title as name',
                    'playlist_artist.image_url as image',
                    DB::raw("'playlist' as type"),
                    DB::raw("'playlist' as content_type"),
                    'playlist_artist.artist_id',
                    DB::raw("'{$artist->name}' as artist_name"),
                    'playlist_artist.created_at'
                )
                ->where('playlist_artist.artist_id', $artist->artist_id)
                ->get();

            // Merge all items
            $allItems = $tracks->concat($albums)->concat($playlists);
            
            // Sort by created_at desc
            $sortedItems = $allItems->sortByDesc('created_at');
            
            // Apply pagination
            $paginatedItems = $sortedItems->skip($offset)->take($limit);
            
            // For tracks, add multiple artists information
            foreach ($paginatedItems as $item) {
                if ($item->type === 'track') {
                    // Get all artists for this track
                    $allArtists = DB::table('artist_tracks')
                        ->join('artists', 'artist_tracks.artist_id', '=', 'artists.artist_id')
                        ->where('artist_tracks.track_id', $item->id)
                        ->select('artists.artist_id as id', 'artists.name')
                        ->get();
                    
                    // Convert to proper array format for frontend
                    $artistsArray = [];
                    foreach ($allArtists as $artist) {
                        $artistsArray[] = [
                            'id' => $artist->id,
                            'name' => $artist->name
                        ];
                    }
                    
                    $item->artists = $artistsArray;
                    
                    // Update artist_name to include all artists
                    if (count($artistsArray) > 1) {
                        $item->artist_name = implode(', ', array_column($artistsArray, 'name'));
                    }
                }
                
                // Ensure proper fallback images
                if (empty($item->image) || $item->image === null) {
                    $item->image = 'https://via.placeholder.com/300?text=' . urlencode($item->name);
                }
            }

            // Check if there are more items
            $totalItems = $sortedItems->count();
            $hasMore = ($offset + $limit) < $totalItems;

            return response()->json([
                'status' => 'success',
                'data' => $paginatedItems->values(),
                'artist' => [
                    'artist_id' => $artist->artist_id,
                    'name' => $artist->name,
                    'profile_image_url' => $artist->profile_image_url
                ],
                'pagination' => [
                    'current_page' => $page,
                    'has_more' => $hasMore,
                    'total_items' => $totalItems,
                    'items_per_page' => $limit
                ],
                'message' => 'All artist content retrieved successfully'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to retrieve artist content',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}
