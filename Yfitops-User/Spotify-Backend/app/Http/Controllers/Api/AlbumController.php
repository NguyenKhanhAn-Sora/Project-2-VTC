<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AlbumArtist;
use App\Models\Track;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;

class AlbumController extends Controller
{
    /**
     * Get all albums
     */    public function index(Request $request)
    {
        try {
            $limit = $request->get('limit', 20);
            
            $albums = AlbumArtist::with(['artist', 'tracks'])
                ->latest('created_at')
                ->limit($limit)
                ->get();

            // Add calculated fields
            $albums->each(function ($album) {
                $album->total_tracks = $album->tracks->count();
                $album->total_duration = $album->tracks->sum('duration');
                $album->artist_name = $album->artist->display_name ?? 'Unknown Artist';
                $album->release_date = $album->created_at; // Use created_at as release_date for frontend compatibility
            });

            return response()->json([
                'success' => true,
                'albums' => $albums
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch albums',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get popular/featured albums based on play counts
     */
    public function getFeatured(Request $request)
    {
        try {
            $limit = $request->get('limit', 10);
            
            // Get featured albums with play counts from their tracks, but use manual joins for artist info
            $albums = DB::table('album_artist')
                ->select('album_artist.*')
                ->selectRaw('COUNT(user_recently_played.id) as play_count')
                ->leftJoin('album_artist_content', 'album_artist.id', '=', 'album_artist_content.album_id')
                ->leftJoin('tracks', 'album_artist_content.track_id', '=', 'tracks.track_id')
                ->leftJoin('user_recently_played', function ($join) {
                    $join->on('tracks.track_id', '=', 'user_recently_played.content_id')
                         ->where('user_recently_played.content_type', '=', 'track');
                })
                ->groupBy('album_artist.id')
                ->orderByDesc('play_count')
                ->orderByDesc('album_artist.created_at') // Secondary sort for albums with same play count
                ->limit($limit)
                ->get();

            // Process each album to add artist information and calculated fields
            $albums->each(function ($album) {
                // Get artist information manually (same logic as BannerController)
                $artist = null;
                if ($album->artist_id) {
                    // Try to get from artists table first
                    $artist = DB::table('artists')->where('artist_id', $album->artist_id)->first();
                    
                    // If not found, try users table
                    if (!$artist) {
                        $artist = DB::table('users')->where('user_id', $album->artist_id)->first();
                    }
                }
                
                // Set artist name with fallbacks
                if ($artist) {
                    if (isset($artist->name)) {
                        $album->artist_name = $artist->name; // from artists table
                    } else {
                        $album->artist_name = $artist->display_name ?? $artist->name ?? $artist->email ?? 'Unknown Artist'; // from users table
                    }
                } else {
                    $album->artist_name = 'Unknown Artist';
                }
                
                // Get tracks for this album to calculate totals
                $tracks = DB::table('album_artist_content')
                    ->join('tracks', 'album_artist_content.track_id', '=', 'tracks.track_id')
                    ->where('album_artist_content.album_id', $album->id)
                    ->get();
                
                $album->total_tracks = $tracks->count();
                $album->total_duration = $tracks->sum('duration');
                $album->release_date = $album->created_at; // Use created_at as release_date for frontend compatibility
            });

            return response()->json([
                'success' => true,
                'albums' => $albums
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch featured albums',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get latest albums
     */
    public function getLatest(Request $request)
    {
        try {
            $limit = $request->get('limit', 10);
            
            $albums = DB::table('album_artist')
                ->select('album_artist.*')
                ->orderBy('album_artist.created_at', 'desc')
                ->limit($limit)
                ->get();

            // Process each album to add artist information and calculated fields
            $albums->each(function ($album) {
                // Get artist information manually (same logic as BannerController)
                $artist = null;
                if ($album->artist_id) {
                    // Try to get from artists table first
                    $artist = DB::table('artists')->where('artist_id', $album->artist_id)->first();
                    
                    // If not found, try users table
                    if (!$artist) {
                        $artist = DB::table('users')->where('user_id', $album->artist_id)->first();
                    }
                }
                
                // Set artist name with fallbacks
                if ($artist) {
                    if (isset($artist->name)) {
                        $album->artist_name = $artist->name; // from artists table
                    } else {
                        $album->artist_name = $artist->display_name ?? $artist->name ?? $artist->email ?? 'Unknown Artist'; // from users table
                    }
                } else {
                    $album->artist_name = 'Unknown Artist';
                }
                
                // Get tracks for this album to calculate totals
                $tracks = DB::table('album_artist_content')
                    ->join('tracks', 'album_artist_content.track_id', '=', 'tracks.track_id')
                    ->where('album_artist_content.album_id', $album->id)
                    ->get();
                
                $album->total_tracks = $tracks->count();
                $album->total_duration = $tracks->sum('duration');
                $album->release_date = $album->created_at; // Use created_at as release_date for frontend compatibility
            });

            return response()->json([
                'success' => true,
                'albums' => $albums
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch latest albums',
                'error' => $e->getMessage()
            ], 500);
        }
    }    /**
     * Get album details by ID
     */
    public function show($id)
    {
        try {
            $album = AlbumArtist::with(['artist'])
                ->where('id', $id)
                ->first();

            if (!$album) {
                return response()->json([
                    'success' => false,
                    'message' => 'Album not found'
                ], 404);
            }

            // Get tracks with their artist information
            $tracks = collect();
            $albumTracks = DB::table('album_artist_content')
                ->where('album_id', $id)
                ->orderBy('order')
                ->get(['track_id', 'order']);

            foreach ($albumTracks as $albumTrack) {
                $track = DB::table('tracks')
                    ->where('track_id', $albumTrack->track_id)
                    ->where('is_published', true)
                    ->select('tracks.*')
                    ->first();

                if ($track) {
                    // Add album order
                    $track->order = $albumTrack->order;
                    
                    // Get artist information for this track
                    $artists = DB::table('artist_tracks')
                        ->join('artists', 'artist_tracks.artist_id', '=', 'artists.artist_id')
                        ->where('artist_tracks.track_id', $track->track_id)
                        ->select('artists.artist_id', 'artists.name')
                        ->get();

                    $track->artists = $artists;
                    $track->artist_name = $artists->pluck('name')->implode(', ') ?: 'Unknown Artist';
                    $track->content_type = 'track';
                    
                    $tracks->push($track);
                }
            }

            // Add calculated fields
            $album->tracks = $tracks;
            $album->total_tracks = $tracks->count();
            $album->total_duration = $tracks->sum('duration');
            
            // Improved artist name logic with fallbacks and create artist object for frontend
            if ($album->artist) {
                $album->artist_name = $album->artist->display_name ?? $album->artist->name ?? $album->artist->email ?? 'Unknown Artist';
                
                // Create a proper artist object for frontend linking
                $album->artist = [
                    'id' => $album->artist->user_id,
                    'user_id' => $album->artist->user_id,
                    'name' => $album->artist->name ?? $album->artist->email ?? 'Unknown Artist',
                    'display_name' => $album->artist->display_name ?? $album->artist->name ?? $album->artist->email ?? 'Unknown Artist',
                    'email' => $album->artist->email
                ];
            } else {
                $album->artist_name = 'Unknown Artist';
                // Create fallback artist object
                $album->artist = [
                    'id' => $album->artist_id,
                    'user_id' => $album->artist_id,
                    'name' => 'Unknown Artist',
                    'display_name' => 'Unknown Artist',
                    'email' => null
                ];
            }
            $album->release_date = $album->created_at; // Use created_at as release_date for frontend compatibility

            return response()->json([
                'success' => true,
                'album' => $album
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch album details',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get albums by artist
     */
    public function getByArtist($artistId, Request $request)
    {
        try {
            $limit = $request->get('limit', 20);
            
            $albums = AlbumArtist::with(['artist', 'tracks'])
                ->where('artist_id', $artistId)
                ->latest('created_at')
                ->limit($limit)
                ->get();            // Add calculated fields
            $albums->each(function ($album) {
                $album->total_tracks = $album->tracks->count();
                $album->total_duration = $album->tracks->sum('duration');
                $album->artist_name = $album->artist->display_name ?? 'Unknown Artist';
                $album->release_date = $album->created_at; // Use created_at as release_date for frontend compatibility
            });

            return response()->json([
                'success' => true,
                'albums' => $albums
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch artist albums',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Save album to user's library
     */
    public function saveAlbum(Request $request)
    {
        try {
            $request->validate([
                'album_id' => 'required|string|max:36'
            ]);

            $user = Auth::user();
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'User not authenticated'
                ], 401);
            }

            $albumId = $request->album_id;

            // Check if album exists
            $album = DB::table('album_artist')->where('id', $albumId)->first();
            if (!$album) {
                return response()->json([
                    'success' => false,
                    'message' => 'Album not found'
                ], 404);
            }

            // Check if already saved
            $existingSave = DB::table('user_saves_albums')
                ->where('user_id', $user->user_id)
                ->where('album_id', $albumId)
                ->first();

            if ($existingSave) {
                return response()->json([
                    'success' => true,
                    'message' => 'Album is already saved',
                    'already_saved' => true
                ]);
            }

            // Save album
            DB::table('user_saves_albums')->insert([
                'user_id' => $user->user_id,
                'album_id' => $albumId,
                'saved_at' => now()
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Album saved successfully'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to save album: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Remove album from user's library
     */
    public function unsaveAlbum(Request $request)
    {
        try {
            $request->validate([
                'album_id' => 'required|string|max:36'
            ]);

            $user = Auth::user();
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'User not authenticated'
                ], 401);
            }

            $albumId = $request->album_id;

            // Remove from saved albums
            $deleted = DB::table('user_saves_albums')
                ->where('user_id', $user->user_id)
                ->where('album_id', $albumId)
                ->delete();

            if ($deleted) {
                return response()->json([
                    'success' => true,
                    'message' => 'Album removed from library'
                ]);
            } else {
                return response()->json([
                    'success' => true,
                    'message' => 'Album was not in library'
                ]);
            }

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to remove album: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Check if album is saved in user's library
     */
    public function checkIfAlbumSaved(Request $request)
    {
        try {
            $request->validate([
                'album_id' => 'required|string|max:36'
            ]);

            $user = Auth::user();
            $albumId = $request->album_id;
            
            // Debug logging
            Log::info('checkIfAlbumSaved called', [
                'album_id' => $albumId,
                'user_authenticated' => !!$user,
                'user_id' => $user ? $user->user_id : null,
                'user_email' => $user ? $user->email : null
            ]);
            
            // If user is not authenticated, return false for is_saved
            if (!$user) {
                Log::info('checkIfAlbumSaved: User not authenticated');
                return response()->json([
                    'success' => true,
                    'is_saved' => false
                ]);
            }

            // Check if saved
            $isSaved = DB::table('user_saves_albums')
                ->where('user_id', $user->user_id)
                ->where('album_id', $albumId)
                ->exists();
                
            // Debug logging
            Log::info('checkIfAlbumSaved: Database query result', [
                'user_id' => $user->user_id,
                'album_id' => $albumId,
                'is_saved' => $isSaved,
                'query_sql' => DB::table('user_saves_albums')
                    ->where('user_id', $user->user_id)
                    ->where('album_id', $albumId)
                    ->toSql()
            ]);

            return response()->json([
                'success' => true,
                'is_saved' => $isSaved
            ]);

        } catch (\Exception $e) {
            Log::error('checkIfAlbumSaved error: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Failed to check album save status: ' . $e->getMessage(),
                'is_saved' => false
            ], 500);
        }
    }

    /**
     * Increment listened count for album
     */
    public function incrementListened(Request $request, $albumId)
    {
        try {
            $album = AlbumArtist::where('id', $albumId)->first();
            
            if (!$album) {
                return response()->json([
                    'success' => false,
                    'message' => 'Album not found'
                ], 404);
            }

            // Increment listened count
            $album->increment('listened');

            return response()->json([
                'success' => true,
                'message' => 'Album listened count incremented',
                'listened' => $album->listened
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to increment listened count: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get user's saved albums
     */
    public function getUserSavedAlbums(Request $request)
    {
        try {
            $user = Auth::user();
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'User not authenticated'
                ], 401);
            }

            $limit = $request->get('limit', 20);
            $offset = $request->get('offset', 0);

            // Query saved albums with album details and artist information
            $savedAlbums = DB::table('user_saves_albums as usa')
                ->join('album_artist as aa', 'usa.album_id', '=', 'aa.id')
                ->leftJoin('users as u', 'aa.artist_id', '=', 'u.user_id') // Join with users table first
                ->leftJoin('artists as a', 'aa.artist_id', '=', 'a.artist_id') // Then try artists table
                ->select(
                    'aa.id',
                    'aa.title',
                    'aa.image_url',
                    'aa.created_at as release_date',
                    'aa.artist_id',
                    'usa.saved_at',
                    // Use COALESCE to get artist name from either table
                    DB::raw('COALESCE(a.name, u.display_name, "Unknown Artist") as artist_name')
                )
                ->where('usa.user_id', $user->user_id)
                ->orderBy('usa.saved_at', 'desc')
                ->limit($limit)
                ->offset($offset)
                ->get();

            // Get total count for pagination
            $totalCount = DB::table('user_saves_albums')
                ->where('user_id', $user->user_id)
                ->count();

            // Add track count for each album using album_artist_content table
            foreach ($savedAlbums as $album) {
                $trackCount = DB::table('album_artist_content')
                    ->where('album_id', $album->id)
                    ->count();
                $album->track_count = $trackCount;
            }

            return response()->json([
                'status' => 'success',
                'data' => $savedAlbums,
                'total' => $totalCount,
                'limit' => $limit,
                'offset' => $offset
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching user saved albums: ' . $e->getMessage());
            Log::error('Stack trace: ' . $e->getTraceAsString());
            
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch saved albums',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}
