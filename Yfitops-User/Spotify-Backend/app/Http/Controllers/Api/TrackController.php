<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Track;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;

class TrackController extends Controller
{
    public function index(Request $request)
    {
        try {
            // Get limit from request parameter, default to 50, max 200
            $limit = min((int) $request->get('limit', 50), 200);
            
            $tracks = Track::select(
                'tracks.track_id',
                'tracks.title',
                'tracks.duration',
                'tracks.audio_url',
                'tracks.trackimage_url',
                'tracks.explicit',
                'tracks.isrc',
                'tracks.created_at',
                'tracks.updated_at'
            )
            ->where('is_published', true)
            ->take($limit)
            ->get();
            
            // Loop through tracks and get artists for each track
            foreach ($tracks as $track) {
                // Get artists for this track from artist_tracks and artists tables
                $artistsData = DB::table('artists')
                    ->select('artists.artist_id', 'artists.name')
                    ->join('artist_tracks', 'artists.artist_id', '=', 'artist_tracks.artist_id')
                    ->where('artist_tracks.track_id', $track->track_id)
                    ->get();
                
                // Create artists array for frontend with full artist objects
                $artists = [];
                foreach ($artistsData as $artist) {
                    $artists[] = [
                        'id' => $artist->artist_id,
                        'name' => $artist->name
                    ];
                }
                
                
                // Assign the artists array to the track
                $track->artists = $artists;
                
                // Also add artist_name as a comma-separated list for consistent display across components
                $artistNames = $artistsData->pluck('name')->toArray();
                $track->artist_name = !empty($artistNames) ? implode(', ', $artistNames) : 'Unknown Artist';
                
                // Get album information from the new album_artist table via album_artist_content
                $album = DB::table('album_artist_content')
                    ->join('album_artist', 'album_artist_content.album_id', '=', 'album_artist.id')
                    ->where('album_artist_content.track_id', $track->track_id)
                    ->select('album_artist.title as album_title', 'album_artist.image_url as album_image_url')
                    ->first();
                
                if ($album) {
                    $track->album_title = $album->album_title;
                    $track->album_image_url = $album->album_image_url;
                } else {
                    $track->album_title = null;
                    $track->album_image_url = null;
                }
                
                // Get play count for this track from user_recently_played table
                $play_count = DB::table('user_recently_played')
                    ->where('content_id', $track->track_id)
                    ->where('content_type', 'track')
                    ->count();
                
                $track->play_count = $play_count;
                
                // Set content_type to 'track' for proper handling in frontend
                $track->content_type = 'track';
            }
                
            return response()->json([
                'status' => 'success',
                'data' => $tracks
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to retrieve tracks',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    
    public function show($id)
    {
        try {
            $track = Track::select(
                'tracks.track_id',
                'tracks.title',
                'tracks.duration',
                'tracks.audio_url',
                'tracks.trackimage_url',
                'tracks.explicit',
                'tracks.isrc',
                'tracks.created_at',
                'tracks.updated_at'
            )
            ->where('track_id', $id)
            ->where('is_published', true)
            ->first();
            
            if (!$track) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Track not found'
                ], 404);
            }
            
            // Get artists for this track from artist_tracks and artists tables
            $artists = DB::table('artists')
                ->select(
                    'artists.artist_id',
                    'artists.name',
                    'artists.profile_image_url',
                    'artists.bio',
                    'artists.verified',
                    'artist_tracks.role'
                )
                ->join('artist_tracks', 'artists.artist_id', '=', 'artist_tracks.artist_id')
                ->where('artist_tracks.track_id', $track->track_id)
                ->get();
            
            // Add artists array to track
            $track->artists = $artists;
            
            // Also add artist_name as a comma-separated list for backward compatibility
            $artistNames = $artists->pluck('name')->toArray();
            $track->artist_name = !empty($artistNames) ? implode(', ', $artistNames) : 'Unknown Artist';
            
            // Get album information from the new album_artist table via album_artist_content
            $album = DB::table('album_artist_content')
                ->join('album_artist', 'album_artist_content.album_id', '=', 'album_artist.id')
                ->where('album_artist_content.track_id', $track->track_id)
                ->select('album_artist.title as album_title', 'album_artist.image_url as album_image_url')
                ->first();
            
            if ($album) {
                $track->album_title = $album->album_title;
                $track->album_image_url = $album->album_image_url;
            } else {
                $track->album_title = null;
                $track->album_image_url = null;
            }
            
            // Get play count from user_recently_played table
            $play_count = DB::table('user_recently_played')
                ->where('content_id', $track->track_id)
                ->where('content_type', 'track')
                ->count();
                
            $track->play_count = $play_count;
            
            return response()->json([
                'status' => 'success',
                'data' => $track
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to retrieve track',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    
    public function getLatest(Request $request)
    {
        try {
            // Get limit from request parameter, default to 10, max 200
            $limit = min((int) $request->get('limit', 10), 200);
            
            $tracks = Track::orderBy('created_at', 'desc')
                ->select(
                    'tracks.track_id',
                    'tracks.title',
                    'tracks.duration',
                    'tracks.audio_url',
                    'tracks.trackimage_url',
                    'tracks.explicit',
                    'tracks.isrc',
                    'tracks.created_at',
                    'tracks.updated_at'
                )
                ->where('is_published', true)
                ->take($limit)
                ->get();
            
            // Loop through tracks and get artists for each track
            foreach ($tracks as $track) {
                // Get artists for this track from artist_tracks and artists tables
                $artistsData = DB::table('artists')
                    ->select('artists.artist_id', 'artists.name')
                    ->join('artist_tracks', 'artists.artist_id', '=', 'artist_tracks.artist_id')
                    ->where('artist_tracks.track_id', $track->track_id)
                    ->get();
                
                // Create artists array for frontend with full artist objects
                $artists = [];
                foreach ($artistsData as $artist) {
                    $artists[] = [
                        'id' => $artist->artist_id,
                        'name' => $artist->name
                    ];
                }
                
                // Assign the artists array to the track
                $track->artists = $artists;
                
                // Also add artist_name as a comma-separated list for consistent display across components
                $artistNames = $artistsData->pluck('name')->toArray();
                $track->artist_name = !empty($artistNames) ? implode(', ', $artistNames) : 'Unknown Artist';
                
                // Get album information from the new album_artist table via album_artist_content
                $album = DB::table('album_artist_content')
                    ->join('album_artist', 'album_artist_content.album_id', '=', 'album_artist.id')
                    ->where('album_artist_content.track_id', $track->track_id)
                    ->select('album_artist.title as album_title', 'album_artist.image_url as album_image_url')
                    ->first();
                
                if ($album) {
                    $track->album_title = $album->album_title;
                    $track->album_image_url = $album->album_image_url;
                } else {
                    $track->album_title = null;
                    $track->album_image_url = null;
                }
                
                // Get play count for this track from user_recently_played table
                $play_count = DB::table('user_recently_played')
                    ->where('content_id', $track->track_id)
                    ->where('content_type', 'track')
                    ->count();
                
                $track->play_count = $play_count;
                
                // Set content_type to 'track' for proper handling in frontend
                $track->content_type = 'track';
            }
                
            return response()->json([
                'status' => 'success',
                'data' => $tracks
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to retrieve latest tracks',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    
    public function upload(Request $request)
    {
        try {
            $request->validate([
                'artist_name' => 'required|string|max:255',
                'title' => 'required|string|max:255',
                'file' => 'required|file|mimes:mp3|max:20480',
                'image' => 'nullable|file|mimes:jpeg,png,jpg,gif|max:5120',
                'duration' => 'required|integer|min:0',
                'explicit' => 'nullable|boolean',
            ]);

            // Save audio file
            $file = $request->file('file');
            $fileName = Str::uuid() . '.' . $file->getClientOriginalExtension();
            $filePath = $file->storeAs('public/songs', $fileName);
            $audioUrl = Storage::url('songs/' . $fileName);

            // Save image file if provided
            $imageUrl = 'https://via.placeholder.com/300?text=' . urlencode($request->title);
            if ($request->hasFile('image')) {
                $image = $request->file('image');
                $imageName = Str::uuid() . '.' . $image->getClientOriginalExtension();
                $image->storeAs('public/images', $imageName);
                $imageUrl = Storage::url('images/' . $imageName);
            }

            // Create the track
            $track = Track::create([
                'title' => $request->title,
                'audio_url' => $audioUrl,
                'trackimage_url' => $imageUrl,
                'duration' => $request->duration,
                'explicit' => $request->explicit ?? false,
            ]);
            
            // Process artist names - split by comma if there are multiple artists
            $artistNames = array_map('trim', explode(',', $request->artist_name));
            
            // Find or create artists and create relationship with track
            foreach ($artistNames as $artistName) {
                // Find or create artist
                $artist = DB::table('artists')->where('name', $artistName)->first();
                if (!$artist) {
                    $artistId = (string) Str::uuid();
                    DB::table('artists')->insert([
                        'artist_id' => $artistId,
                        'name' => $artistName,
                        'created_at' => now(),
                        'updated_at' => now()
                    ]);
                } else {
                    $artistId = $artist->artist_id;
                }
                
                // Create relationship in artist_tracks table
                DB::table('artist_tracks')->insert([
                    'artist_id' => $artistId,
                    'track_id' => $track->track_id,
                    'role' => 'primary'
                ]);
            }
            
            // Add artist_name to the response for compatibility
            $track->artist_name = $request->artist_name;

            return response()->json([
                'status' => 'success',
                'track' => $track,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to upload track',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get trending tracks based on recent listening activity
     */
    public function getTrending(Request $request)
    {
        try {
            $limit = min((int) $request->get('limit', 10), 20);
            $hoursBack = (int) $request->get('hours', 24); // Default to 24 hours
            
            // Get trending tracks based on recent plays
            $trendingTracks = DB::table('tracks')
                ->select(
                    'tracks.track_id',
                    'tracks.title',
                    'tracks.duration',
                    'tracks.audio_url',
                    'tracks.trackimage_url',
                    'tracks.explicit',
                    'tracks.created_at',
                    DB::raw('COUNT(DISTINCT urp.user_id) as unique_listeners'),
                    DB::raw('COUNT(urp.id) as total_plays'),
                    DB::raw('(COUNT(DISTINCT urp.user_id) * COUNT(urp.id)) as trending_score')
                )
                ->join('user_recently_played as urp', function($join) {
                    $join->on('tracks.track_id', '=', 'urp.content_id')
                         ->where('urp.content_type', '=', 'track');
                })
                ->where('tracks.is_published', true)
                // Temporarily remove moderation status filter for testing
                // ->where('tracks.moderation_status', 'approved')
                ->where('urp.played_at', '>=', DB::raw("NOW() - INTERVAL {$hoursBack} HOUR"))
                ->groupBy(
                    'tracks.track_id',
                    'tracks.title',
                    'tracks.duration',
                    'tracks.audio_url',
                    'tracks.trackimage_url',
                    'tracks.explicit',
                    'tracks.created_at'
                )
                ->having('unique_listeners', '>=', 1) // Reduce to 1 listener for testing
                ->orderBy('trending_score', 'desc')
                ->orderBy('unique_listeners', 'desc')
                ->limit($limit)
                ->get();

            // Get artist information for each track
            foreach ($trendingTracks as $track) {
                // Get all artists for this track
                $artistsData = DB::table('artists')
                    ->select('artists.artist_id', 'artists.name')
                    ->join('artist_tracks', 'artists.artist_id', '=', 'artist_tracks.artist_id')
                    ->where('artist_tracks.track_id', $track->track_id)
                    ->get();
                
                // Create artists array
                $artists = [];
                $artistNames = [];
                foreach ($artistsData as $artist) {
                    $artists[] = [
                        'id' => $artist->artist_id,
                        'name' => $artist->name
                    ];
                    $artistNames[] = $artist->name;
                }
                
                // Add formatted data to track
                $track->artists = $artists;
                $track->artist_name = implode(', ', $artistNames);
                $track->artist = $track->artist_name; // For compatibility
                
                // Add trending metadata
                $track->is_trending = true;
                $track->trending_rank = property_exists($track, 'trending_score') ? $track->trending_score : 0;
                
                // Format for frontend compatibility
                $track->image = $track->trackimage_url;
                $track->name = $track->title;
                $track->id = $track->track_id;
                $track->type = 'track';
                $track->content_type = 'track';
            }

            return response()->json([
                'status' => 'success',
                'data' => $trendingTracks,
                'meta' => [
                    'hours_analyzed' => $hoursBack,
                    'total_trending' => $trendingTracks->count(),
                    'generated_at' => now()->toISOString()
                ],
                'message' => 'Trending tracks retrieved successfully'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to retrieve trending tracks',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}