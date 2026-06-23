<?php

namespace App\Http\Controllers;

use App\Models\Playlist;
use App\Models\PlaylistContent;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Auth;

class PlaylistController extends Controller
{
    public function fetchUserPlaylists(Request $request)
    {
        $userId = $request->user()->user_id;
        
        // Create default playlists if they don't exist and load content
        $playlists = Playlist::createDefaultPlaylistsForUser($userId);
        
        // Load content for all playlists to get count
        $playlists->load('content');
        
        // Group playlists by content_type
        $trackPlaylists = $playlists->where('content_type', 'track')->values();
        $podcastPlaylists = $playlists->where('content_type', 'podcast')->values();
        
        return response()->json([
            'success' => true,
            'trackPlaylists' => $trackPlaylists,
            'podcastPlaylists' => $podcastPlaylists
        ]);
    }

    public function createPlaylist(Request $request)
    {
        $request->validate([
            'title' => 'required|string|max:100',
            'description' => 'nullable|string',
            'is_public' => 'boolean',
            'content_type' => 'required|in:track,podcast',
            'playlist_image' => 'nullable|image|mimes:jpeg,png,jpg,gif|max:5120'
        ]);

        $userId = $request->user()->user_id;
        
        $playlist = new Playlist();
        $playlist->playlist_id = Str::uuid();
        $playlist->title = $request->title;
        $playlist->description = $request->description;
        $playlist->user_id = $userId;
        $playlist->is_public = filter_var($request->is_public, FILTER_VALIDATE_BOOLEAN);
        $playlist->favorite = false;
        $playlist->content_type = $request->content_type;
        
        if ($request->hasFile('playlist_image')) {
            $image = $request->file('playlist_image');
            $filename = 'playlist_' . Str::uuid() . '.' . $image->getClientOriginalExtension();
            
            $imagePath = Storage::disk('s3')->putFileAs(
                'images/userplaylistimage',
                $image,
                $filename
            );
            
            if ($imagePath) {
                $bucket = config('filesystems.disks.s3.bucket');
                $region = config('filesystems.disks.s3.region');
                $playlist->playlist_image_url = "https://{$bucket}.s3.{$region}.amazonaws.com/{$imagePath}";
            } else {
                $playlist->playlist_image_url = $this->getDefaultImageUrl($request->content_type);
            }
        } else {
            $playlist->playlist_image_url = $this->getDefaultImageUrl($request->content_type);
        }
        
        $playlist->save();
        
        return response()->json([
            'success' => true,
            'message' => 'Playlist created successfully',
            'playlist' => $playlist
        ]);
    }

    private function getDefaultImageUrl($contentType)
    {
        if ($contentType === 'track') {
            return 'https://spotify-lite-storage.s3.ap-southeast-2.amazonaws.com/images/userplaylistimage/default-image-track-playlist.png';
        } else {
            return 'https://spotify-lite-storage.s3.ap-southeast-2.amazonaws.com/images/userplaylistimage/default-image-podcast-playlist.png';
        }
    }

    public function getPlaylistDetails($playlistId)
    {
        $playlist = Playlist::with(['content', 'user'])->find($playlistId);
        
        if (!$playlist) {
            return response()->json([
                'success' => false,
                'message' => 'Playlist not found'
            ], 404);
        }
        
        return response()->json([
            'success' => true,
            'playlist' => $playlist
        ]);
    }
    
    public function addToPlaylist(Request $request, $playlistId)
    {
        $request->validate([
            'content_id' => 'required|string',
            'content_type' => 'required|in:track,podcast'
        ]);
        
        // Find the playlist
        $playlist = Playlist::find($playlistId);
        
        if (!$playlist) {
            return response()->json([
                'success' => false,
                'message' => 'Playlist not found'
            ], 404);
        }
        
        // Check if current user owns the playlist
        if ($playlist->user_id !== $request->user()->user_id) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to modify this playlist'
            ], 403);
        }
        
        // Ensure content type matches the playlist type
        if ($playlist->content_type !== $request->content_type) {
            return response()->json([
                'success' => false,
                'message' => "You cannot add {$request->content_type} to a {$playlist->content_type} playlist"
            ], 400);
        }
        
        // Check if item already exists in playlist to avoid duplicates
        $existingContent = PlaylistContent::where('playlist_id', $playlistId)
            ->where('content_id', $request->content_id)
            ->where('content_type', $request->content_type)
            ->first();
        
        if ($existingContent) {
            return response()->json([
                'success' => false,
                'message' => 'This item is already in the playlist'
            ], 400);
        }
        
        // Get the next position for the new item
        $maxPosition = PlaylistContent::where('playlist_id', $playlistId)->max('position') ?? 0;
        
        // Create new playlist content entry
        $playlistContent = new PlaylistContent();
        $playlistContent->id = Str::uuid();
        $playlistContent->playlist_id = $playlistId;
        $playlistContent->content_id = $request->content_id;
        $playlistContent->content_type = $request->content_type;
        $playlistContent->position = $maxPosition + 1;
        $playlistContent->save();
        
        return response()->json([
            'success' => true,
            'message' => 'Item added to playlist successfully',
            'playlistContent' => $playlistContent
        ]);
    }
    
    public function removeFromPlaylist(Request $request, $playlistId, $contentId)
    {
        // Find the playlist
        $playlist = Playlist::find($playlistId);
        
        if (!$playlist) {
            return response()->json([
                'success' => false,
                'message' => 'Playlist not found'
            ], 404);
        }
        
        // Check if current user owns the playlist
        if ($playlist->user_id !== $request->user()->user_id) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to modify this playlist'
            ], 403);
        }
        
        // Check if it's a default playlist that can't be modified
        if ($playlist->favorite && in_array($playlist->title, ['Liked Song', 'Your Episodes'])) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot remove items from default playlists'
            ], 403);
        }
        
        // Find and remove the content
        $content = PlaylistContent::where('playlist_id', $playlistId)
            ->where('content_id', $contentId)
            ->first();
        
        if (!$content) {
            return response()->json([
                'success' => false,
                'message' => 'Item not found in the playlist'
            ], 404);
        }
        
        // Save the position of the item being removed
        $removedPosition = $content->position;
        
        // Begin a transaction to ensure data consistency
        DB::beginTransaction();
        
        try {
            // Delete the item
            $content->delete();
            
            // Update positions of all items that were after the removed item
            PlaylistContent::where('playlist_id', $playlistId)
                ->where('position', '>', $removedPosition)
                ->decrement('position');
                
            DB::commit();
            
            return response()->json([
                'success' => true,
                'message' => 'Item removed from playlist'
            ]);
        } catch (\Exception $e) {
            DB::rollback();
            
            return response()->json([
                'success' => false,
                'message' => 'Failed to remove item from playlist',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    
    public function deletePlaylist(Request $request, $playlistId)
    {
        // Find the playlist
        $playlist = Playlist::find($playlistId);
        
        if (!$playlist) {
            return response()->json([
                'success' => false,
                'message' => 'Playlist not found'
            ], 404);
        }
        
        // Check if current user owns the playlist
        if ($playlist->user_id !== $request->user()->user_id) {
            return response()->json([
                'success' => false, 
                'message' => 'You do not have permission to delete this playlist'
            ], 403);
        }
        
        // Prevent deletion of default playlists
        if ($playlist->favorite && in_array($playlist->title, ['Liked Song', 'Your Episodes'])) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot delete default playlists'
            ], 403);
        }
        
        // Delete the playlist (content will be deleted via cascade)
        $playlist->delete();
        
        return response()->json([
            'success' => true,
            'message' => 'Playlist deleted successfully'
        ]);
    }
    
    public function addToFavorites(Request $request)
    {
        $request->validate([
            'content_id' => 'required|string',
            'content_type' => 'required|in:track,podcast'
        ]);
        
        $userId = $request->user()->user_id;
        $contentType = $request->content_type;
        $contentId = $request->content_id;
        
        // Determine the target playlist title based on content type
        $playlistTitle = $contentType === 'track' ? 'Liked Song' : 'Your Episodes';
        
        // Find or create the default playlist
        $playlist = Playlist::where('user_id', $userId)
            ->where('title', $playlistTitle)
            ->where('favorite', true)
            ->first();
        
        if (!$playlist) {
            // Create default playlists if they don't exist
            Playlist::createDefaultPlaylistsForUser($userId);
            
            // Try to find the playlist again
            $playlist = Playlist::where('user_id', $userId)
                ->where('title', $playlistTitle)
                ->where('favorite', true)
                ->first();
        }
        
        if (!$playlist) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to create or find default playlist'
            ], 500);
        }
        
        // Check if item already exists in the playlist
        $existingContent = PlaylistContent::where('playlist_id', $playlist->playlist_id)
            ->where('content_id', $contentId)
            ->where('content_type', $contentType)
            ->first();
        
        if ($existingContent) {
            return response()->json([
                'success' => false,
                'message' => 'This item is already in your favorites',
                'already_favorited' => true
            ], 400);
        }
        
        // Get the next position for the new item
        $maxPosition = PlaylistContent::where('playlist_id', $playlist->playlist_id)->max('position') ?? 0;
        
        // Create new playlist content entry
        $playlistContent = new PlaylistContent();
        $playlistContent->id = Str::uuid();
        $playlistContent->playlist_id = $playlist->playlist_id;
        $playlistContent->content_id = $contentId;
        $playlistContent->content_type = $contentType;
        $playlistContent->position = $maxPosition + 1;
        $playlistContent->save();
        
        return response()->json([
            'success' => true,
            'message' => 'Added to favorites successfully',
            'playlist' => $playlist,
            'playlistContent' => $playlistContent
        ]);
    }
    
    public function removeFromFavorites(Request $request)
    {
        $request->validate([
            'content_id' => 'required|string',
            'content_type' => 'required|in:track,podcast'
        ]);
        
        $userId = $request->user()->user_id;
        $contentType = $request->content_type;
        $contentId = $request->content_id;
        
        // Determine the target playlist title based on content type
        $playlistTitle = $contentType === 'track' ? 'Liked Song' : 'Your Episodes';
        
        // Find the default playlist
        $playlist = Playlist::where('user_id', $userId)
            ->where('title', $playlistTitle)
            ->where('favorite', true)
            ->first();
        
        if (!$playlist) {
            return response()->json([
                'success' => false,
                'message' => 'Default playlist not found'
            ], 404);
        }
        
        // Find and remove the content
        $content = PlaylistContent::where('playlist_id', $playlist->playlist_id)
            ->where('content_id', $contentId)
            ->where('content_type', $contentType)
            ->first();
        
        if (!$content) {
            return response()->json([
                'success' => false,
                'message' => 'Item not found in favorites'
            ], 404);
        }
        
        // Save the position of the item being removed
        $removedPosition = $content->position;
        
        // Begin a transaction to ensure data consistency
        DB::beginTransaction();
        
        try {
            // Delete the item
            $content->delete();
            
            // Update positions of all items that were after the removed item
            PlaylistContent::where('playlist_id', $playlist->playlist_id)
                ->where('position', '>', $removedPosition)
                ->decrement('position');
                
            DB::commit();
            
            return response()->json([
                'success' => true,
                'message' => 'Removed from favorites successfully'
            ]);
        } catch (\Exception $e) {
            DB::rollback();
            
            return response()->json([
                'success' => false,
                'message' => 'Failed to remove item from favorites',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    
    public function checkIfFavorited(Request $request)
    {
        $request->validate([
            'content_id' => 'required|string',
            'content_type' => 'required|in:track,podcast'
        ]);
        
        $userId = $request->user()->user_id;
        $contentType = $request->content_type;
        $contentId = $request->content_id;
        
        // Determine the target playlist title based on content type
        $playlistTitle = $contentType === 'track' ? 'Liked Song' : 'Your Episodes';
        
        // Find the default playlist
        $playlist = Playlist::where('user_id', $userId)
            ->where('title', $playlistTitle)
            ->where('favorite', true)
            ->first();
        
        if (!$playlist) {
            return response()->json([
                'success' => true,
                'is_favorited' => false
            ]);
        }
        
        // Check if item exists in the playlist
        $existingContent = PlaylistContent::where('playlist_id', $playlist->playlist_id)
            ->where('content_id', $contentId)
            ->where('content_type', $contentType)
            ->exists();
        
        return response()->json([
            'success' => true,
            'is_favorited' => $existingContent
        ]);
    }

    public function checkPlaylistMembership(Request $request)
    {
        $request->validate([
            'content_id' => 'required|string',
            'content_type' => 'required|in:track,podcast'
        ]);
        
        $userId = $request->user()->user_id;
        $contentType = $request->content_type;
        $contentId = $request->content_id;
        
        // Get all user's playlists for the specific content type (excluding favorites)
        $userPlaylists = Playlist::where('user_id', $userId)
            ->where('content_type', $contentType)
            ->where('favorite', false) // Exclude default favorites playlists
            ->get(['playlist_id', 'title']);
        
        if ($userPlaylists->isEmpty()) {
            return response()->json([
                'success' => true,
                'playlists_containing_content' => []
            ]);
        }
        
        // Get playlist IDs that contain this content
        $playlistIds = PlaylistContent::whereIn('playlist_id', $userPlaylists->pluck('playlist_id'))
            ->where('content_id', $contentId)
            ->where('content_type', $contentType)
            ->pluck('playlist_id')
            ->toArray();
        
        // Filter playlists to only include those containing the content
        $playlistsContainingContent = $userPlaylists->filter(function ($playlist) use ($playlistIds) {
            return in_array($playlist->playlist_id, $playlistIds);
        })->values();
        
        return response()->json([
            'success' => true,
            'playlists_containing_content' => $playlistsContainingContent
        ]);
    }

    public function updatePlaylist(Request $request, $playlistId)
    {
        // Add logging for debugging
        Log::info('UpdatePlaylist request received', [
            'playlist_id' => $playlistId,
            'request_data' => $request->all(),
            'has_user' => $request->user() ? 'yes' : 'no',
            'user_id' => $request->user() ? $request->user()->user_id : 'null'
        ]);
        
        // Find the playlist
        $playlist = Playlist::find($playlistId);
        
        if (!$playlist) {
            return response()->json([
                'success' => false,
                'message' => 'Playlist not found'
            ], 404);
        }
        
        // Check if current user owns the playlist
        if ($playlist->user_id !== $request->user()->user_id) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have permission to update this playlist'
            ], 403);
        }
        
        // Prevent updating default playlists
        if ($playlist->favorite && in_array($playlist->title, ['Liked Song', 'Your Episodes'])) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot update default playlists'
            ], 403);
        }
        
        // Validate request
        $request->validate([
            'title' => 'sometimes|string|max:255',
            'description' => 'sometimes|nullable|string',
            'is_public' => 'sometimes|boolean',
            'playlist_image' => 'sometimes|nullable|image|mimes:jpeg,png,jpg,gif|max:2048'
        ]);
        
        try {
            // Update basic fields
            if ($request->has('title')) {
                $playlist->title = $request->title;
            }
            
            if ($request->has('description')) {
                $playlist->description = $request->description;
            }
            
            if ($request->has('is_public')) {
                $oldValue = $playlist->is_public;
                
                // Handle FormData boolean conversion properly
                $isPublicValue = $request->get('is_public');
                if ($isPublicValue === '1' || $isPublicValue === 1 || $isPublicValue === true || $isPublicValue === 'true') {
                    $playlist->is_public = true;
                } else {
                    $playlist->is_public = false;
                }
                
                Log::info('Privacy update', [
                    'playlist_id' => $playlist->playlist_id,
                    'old_value' => $oldValue,
                    'new_value' => $playlist->is_public,
                    'request_value' => $isPublicValue,
                    'request_value_type' => gettype($isPublicValue)
                ]);
            }
            
            // Handle image upload if provided
            if ($request->hasFile('playlist_image')) {
                $image = $request->file('playlist_image');
                $filename = 'playlist_' . Str::uuid() . '.' . $image->getClientOriginalExtension();
                
                $imagePath = Storage::disk('s3')->putFileAs(
                    'images/userplaylistimage',
                    $image,
                    $filename
                );
                
                if ($imagePath) {
                    $bucket = config('filesystems.disks.s3.bucket');
                    $region = config('filesystems.disks.s3.region');
                    $playlist->playlist_image_url = "https://{$bucket}.s3.{$region}.amazonaws.com/{$imagePath}";
                }
            }
            
            $playlist->save();
            
            // Add additional logging after save
            Log::info('Playlist saved, refreshing from database', [
                'playlist_id' => $playlist->playlist_id
            ]);
            
            // Refresh from database to ensure we have the latest values
            $playlist->refresh();
            
            Log::info('Final playlist state', [
                'playlist_id' => $playlist->playlist_id,
                'is_public' => $playlist->is_public,
                'is_public_type' => gettype($playlist->is_public)
            ]);
            
            return response()->json([
                'success' => true,
                'message' => 'Playlist updated successfully',
                'playlist' => $playlist
            ]);
            
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to update playlist',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get popular artist playlists based on track play counts
     */
    public function getPopularArtistPlaylists(Request $request)
    {
        try {
            $limit = $request->get('limit', 10);
            
            // Get artist playlists with play counts from their tracks
            $playlists = \App\Models\PlaylistArtist::select('playlist_artist.*')
                ->selectRaw('COUNT(DISTINCT user_recently_played.id) as play_count')
                ->selectRaw('COUNT(DISTINCT playlist_artist_content.track_id) as track_count')
                ->leftJoin('playlist_artist_content', 'playlist_artist.id', '=', 'playlist_artist_content.playlist_id')
                ->leftJoin('tracks', 'playlist_artist_content.track_id', '=', 'tracks.track_id')
                ->leftJoin('user_recently_played', function ($join) {
                    $join->on('tracks.track_id', '=', 'user_recently_played.content_id')
                         ->where('user_recently_played.content_type', '=', 'track');
                })
                ->where('tracks.is_published', true)
                ->with(['artist', 'tracks'])
                ->groupBy('playlist_artist.id')
                ->orderByDesc('play_count')
                ->orderByDesc('track_count')
                ->orderByDesc('playlist_artist.created_at')
                ->limit($limit)
                ->get();

            // Add calculated fields
            $playlists->each(function ($playlist) {
                $playlist->total_tracks = $playlist->tracks->count();
                
                // Debug: Log the artist relationship data
                Log::info('Playlist Artist Debug', [
                    'playlist_id' => $playlist->id,
                    'playlist_title' => $playlist->title,
                    'artist_id' => $playlist->artist_id,
                    'artist_object' => $playlist->artist ? $playlist->artist->toArray() : null,
                ]);
                
                // Use artist name from Artist model 
                if ($playlist->artist) {
                    $playlist->artist_name = $playlist->artist->name ?? 'Unknown Artist';
                } else {
                    // Manual fallback: query the artist directly
                    $artist = \App\Models\Artist::where('artist_id', $playlist->artist_id)->first();
                    if ($artist) {
                        $playlist->artist_name = $artist->name ?? 'Unknown Artist';
                        Log::info('Manual artist query result:', [
                            'artist_id' => $artist->artist_id,
                            'name' => $artist->name
                        ]);
                    } else {
                        $playlist->artist_name = 'Unknown Artist';
                        Log::warning('No artist found for artist_id: ' . $playlist->artist_id);
                    }
                }
                
                $playlist->total_duration = $playlist->tracks->sum('duration');
            });

            return response()->json([
                'success' => true,
                'playlists' => $playlists
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch popular artist playlists',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get artist playlist details by ID
     */
    public function getArtistPlaylistById($playlistId)
    {
        try {
            // Get the artist playlist with related data
            $playlist = \App\Models\PlaylistArtist::with(['artist', 'tracks'])
                ->where('id', $playlistId)
                ->first();

            if (!$playlist) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Artist playlist not found'
                ], 404);
            }            // Get track IDs and order from playlist_artist_content first
            $playlistTracks = DB::table('playlist_artist_content')
                ->where('playlist_id', $playlistId)
                ->orderBy('order')
                ->get(['track_id', 'order']);

            $tracks = collect();
              // Process each track individually to avoid duplicates
            foreach ($playlistTracks as $playlistTrack) {
                $track = DB::table('tracks')
                    ->leftJoin('album_artist_content', 'tracks.track_id', '=', 'album_artist_content.track_id')
                    ->leftJoin('album_artist', 'album_artist_content.album_id', '=', 'album_artist.id')
                    ->where('tracks.track_id', $playlistTrack->track_id)
                    ->where('tracks.is_published', true)
                    ->select(
                        'tracks.*',
                        'album_artist.title as album_title',
                        'album_artist.image_url as album_image_url',
                        'album_artist.id as album_id'
                    )
                    ->first();

                if ($track) {
                    // Add playlist order
                    $track->order = $playlistTrack->order;
                    
                    // Get artist information for this track
                    $artists = DB::table('artist_tracks')
                        ->join('artists', 'artist_tracks.artist_id', '=', 'artists.artist_id')
                        ->where('artist_tracks.track_id', $track->track_id)
                        ->select('artists.artist_id', 'artists.name')
                        ->get();

                    $track->artists = $artists;
                    $track->artist_name = $artists->pluck('name')->implode(', ') ?: 'Unknown Artist';
                    $track->contentType = 'track';
                    
                    $tracks->push($track);
                }
            }

            // Add calculated fields to playlist
            $playlist->total_tracks = $tracks->count();
            $playlist->total_duration = $tracks->sum('duration');
            // Use artist name from Artist model
            if ($playlist->artist) {
                $playlist->artist_name = $playlist->artist->name ?? 'Unknown Artist';
            } else {
                $playlist->artist_name = 'Unknown Artist';
            }

            return response()->json([
                'status' => 'success',
                'data' => [
                    'playlist' => $playlist,
                    'tracks' => $tracks
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to fetch artist playlist details', [
                'playlist_id' => $playlistId,
                'error_message' => $e->getMessage(),
                'error_trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch artist playlist details',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get popular playlists based on saves and content engagement
     */
    public function getPopular(Request $request)
    {
        try {
            $limit = $request->get('limit', 10);
            
            // Get playlists with save counts and content engagement
            $playlists = Playlist::select('playlists.*')
                ->selectRaw('COUNT(DISTINCT user_saves_playlists.user_id) as saves_count')
                ->selectRaw('COUNT(DISTINCT playlist_content.id) as content_count')
                ->leftJoin('user_saves_playlists', 'playlists.playlist_id', '=', 'user_saves_playlists.playlist_id')
                ->leftJoin('playlist_content', 'playlists.playlist_id', '=', 'playlist_content.playlist_id')
                ->where('playlists.is_public', true)
                // Only show playlists that have content
                ->havingRaw('COUNT(DISTINCT playlist_content.id) > 0')
                ->with(['user', 'content'])
                ->groupBy('playlists.playlist_id')
                ->orderByDesc('saves_count')
                ->orderByDesc('content_count')
                ->orderByDesc('playlists.created_at')
                ->limit($limit)
                ->get();

            // Add calculated fields
            $playlists->each(function ($playlist) {
                $playlist->total_tracks = $playlist->content->count();
                $playlist->creator_name = $playlist->user->display_name ?? 'Unknown User';
                // Calculate total duration if tracks
                if ($playlist->content_type === 'track') {
                    $playlist->total_duration = $playlist->content->sum(function ($content) {
                        return $content->track->duration ?? 0;
                    });
                }
            });

            return response()->json([
                'success' => true,
                'playlists' => $playlists
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch popular playlists',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Save playlist to user's library
     */
    public function savePlaylist(Request $request)
    {
        try {
            $request->validate([
                'playlist_id' => 'required|string|max:36'
            ]);

            $user = Auth::user();
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'User not authenticated'
                ], 401);
            }

            $playlistId = $request->playlist_id;

            // Check if playlist exists (either regular playlist or artist playlist)
            $playlist = DB::table('playlists')->where('playlist_id', $playlistId)->first();
            $artistPlaylist = DB::table('playlist_artist')->where('id', $playlistId)->first();
            
            if (!$playlist && !$artistPlaylist) {
                return response()->json([
                    'success' => false,
                    'message' => 'Playlist not found'
                ], 404);
            }

            // Determine which table to use based on playlist type
            if ($artistPlaylist) {
                // Artist playlist - use user_saves_playlists table
                $existingSave = DB::table('user_saves_playlists')
                    ->where('user_id', $user->user_id)
                    ->where('playlist_id', $playlistId)
                    ->first();

                if ($existingSave) {
                    return response()->json([
                        'success' => true,
                        'message' => 'Playlist is already saved',
                        'already_saved' => true
                    ]);
                }

                // Save artist playlist
                DB::table('user_saves_playlists')->insert([
                    'user_id' => $user->user_id,
                    'playlist_id' => $playlistId,
                    'save_at' => now()
                ]);
            } else {
                // User playlist - use user_saves_playlists_profile table
                $existingSave = DB::table('user_saves_playlists_profile')
                    ->where('user_id', $user->user_id)
                    ->where('playlist_id', $playlistId)
                    ->first();

                if ($existingSave) {
                    return response()->json([
                        'success' => true,
                        'message' => 'Playlist is already saved',
                        'already_saved' => true
                    ]);
                }

                // Save user playlist
                DB::table('user_saves_playlists_profile')->insert([
                    'user_id' => $user->user_id,
                    'playlist_id' => $playlistId,
                    'save_at' => now(),
                    'playlist_type' => $playlist->content_type
                ]);
            }

            return response()->json([
                'success' => true,
                'message' => 'Playlist saved successfully'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to save playlist: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Remove playlist from user's library
     */
    public function unsavePlaylist(Request $request)
    {
        try {
            $request->validate([
                'playlist_id' => 'required|string|max:36'
            ]);

            $user = Auth::user();
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'User not authenticated'
                ], 401);
            }

            $playlistId = $request->playlist_id;

            // Check if playlist exists and determine type
            $playlist = DB::table('playlists')->where('playlist_id', $playlistId)->first();
            $artistPlaylist = DB::table('playlist_artist')->where('id', $playlistId)->first();

            $deleted = 0;

            if ($artistPlaylist) {
                // Remove from artist playlist saves
                $deleted = DB::table('user_saves_playlists')
                    ->where('user_id', $user->user_id)
                    ->where('playlist_id', $playlistId)
                    ->delete();
            } else if ($playlist) {
                // Remove from user playlist saves
                $deleted = DB::table('user_saves_playlists_profile')
                    ->where('user_id', $user->user_id)
                    ->where('playlist_id', $playlistId)
                    ->delete();
            }

            if ($deleted) {
                return response()->json([
                    'success' => true,
                    'message' => 'Playlist removed from library successfully'
                ]);
            } else {
                return response()->json([
                    'success' => true,
                    'message' => 'Playlist was not in your library'
                ]);
            }

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to remove playlist: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Check if playlist is saved in user's library
     */
    public function checkIfPlaylistSaved(Request $request)
    {
        try {
            $request->validate([
                'playlist_id' => 'required|string|max:36'
            ]);

            $user = Auth::user();
            if (!$user) {
                return response()->json([
                    'success' => true,
                    'is_saved' => false
                ]);
            }

            $playlistId = $request->playlist_id;

            // Check if playlist exists and determine type
            $playlist = DB::table('playlists')->where('playlist_id', $playlistId)->first();
            $artistPlaylist = DB::table('playlist_artist')->where('id', $playlistId)->first();

            $isSaved = false;

            if ($artistPlaylist) {
                // Check artist playlist saves
                $isSaved = DB::table('user_saves_playlists')
                    ->where('user_id', $user->user_id)
                    ->where('playlist_id', $playlistId)
                    ->exists();
            } else if ($playlist) {
                // Check user playlist saves
                $isSaved = DB::table('user_saves_playlists_profile')
                    ->where('user_id', $user->user_id)
                    ->where('playlist_id', $playlistId)
                    ->exists();
            }

            return response()->json([
                'success' => true,
                'is_saved' => $isSaved
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to check playlist save status: ' . $e->getMessage(),
                'is_saved' => false
            ], 500);
        }
    }

    /**
     * Increment listened count for artist playlist
     */
    public function incrementArtistPlaylistListened(Request $request, $playlistId)
    {
        try {
            $playlist = \App\Models\PlaylistArtist::where('id', $playlistId)->first();
            
            if (!$playlist) {
                return response()->json([
                    'success' => false,
                    'message' => 'Artist playlist not found'
                ], 404);
            }

            // Increment listened count
            $playlist->increment('listened');

            return response()->json([
                'success' => true,
                'message' => 'Artist playlist listened count incremented',
                'listened' => $playlist->listened
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to increment listened count: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get user's saved artist playlists
     */
    public function getUserSavedArtistPlaylists(Request $request)
    {
        try {
            $userId = $request->user()->user_id;
            
            // Get saved artist playlists with optimized query
            $savedPlaylists = DB::table('user_saves_playlists')
                ->join('playlist_artist', 'user_saves_playlists.playlist_id', '=', 'playlist_artist.id')
                ->join('artists', 'playlist_artist.artist_id', '=', 'artists.artist_id')
                ->leftJoin('playlist_artist_content', 'playlist_artist.id', '=', 'playlist_artist_content.playlist_id')
                ->where('user_saves_playlists.user_id', $userId)
                ->select(
                    'playlist_artist.id',
                    'playlist_artist.title',
                    'playlist_artist.description',
                    'playlist_artist.image_url',
                    'playlist_artist.listened',
                    'playlist_artist.created_at',
                    'artists.name as artist_name',
                    'artists.artist_id',
                    'artists.profile_image_url as artist_image',
                    DB::raw('COUNT(DISTINCT playlist_artist_content.track_id) as track_count'),
                    'user_saves_playlists.save_at'
                )
                ->groupBy(
                    'playlist_artist.id',
                    'playlist_artist.title',
                    'playlist_artist.description',
                    'playlist_artist.image_url',
                    'playlist_artist.listened',
                    'playlist_artist.created_at',
                    'artists.name',
                    'artists.artist_id',
                    'artists.profile_image_url',
                    'user_saves_playlists.save_at'
                )
                ->orderBy('user_saves_playlists.save_at', 'desc')
                ->get();

            return response()->json([
                'success' => true,
                'data' => $savedPlaylists,
                'total' => $savedPlaylists->count()
            ]);
            
        } catch (\Exception $e) {
            Log::error('Error fetching user saved artist playlists: ' . $e->getMessage());
            Log::error('Stack trace: ' . $e->getTraceAsString());
            
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch saved artist playlists',
                'error' => $e->getMessage() // Thêm error message cho debugging
            ], 500);
        }
    }

    public function getUserSavedPlaylistsProfile(Request $request)
    {
        try {
            $userId = $request->user()->user_id;
            
            // Lấy danh sách playlist đã lưu với thông tin chi tiết
            $savedPlaylists = DB::table('user_saves_playlists_profile as usp')
                ->join('playlists as p', 'usp.playlist_id', '=', 'p.playlist_id')
                ->join('users as u', 'p.user_id', '=', 'u.user_id')
                ->leftJoin('artists as a', 'u.user_id', '=', 'a.user_id')
                ->select([
                    'p.playlist_id',
                    'p.title',
                    'p.description',
                    'p.playlist_image_url',
                    'p.content_type',
                    'p.is_public',
                    'p.created_at',
                    'u.display_name as creator_name',
                    'a.name as artist_name',
                    'a.artist_id',
                    'usp.save_at',
                    // Đếm số lượng content trong playlist
                    DB::raw('(SELECT COUNT(*) FROM playlist_content WHERE playlist_id = p.playlist_id) as content_count'),
                    // Đếm số lượng người đã lưu playlist này
                    DB::raw('(SELECT COUNT(*) FROM user_saves_playlists_profile WHERE playlist_id = p.playlist_id) as saves_count')
                ])
                ->where('usp.user_id', $userId)
                ->where('p.is_public', true) // Chỉ lấy playlist public
                ->orderBy('usp.save_at', 'desc')
                ->get();

            // Format dữ liệu để phù hợp với frontend
            $formattedPlaylists = $savedPlaylists->map(function ($playlist) {
                return [
                    'id' => $playlist->playlist_id,
                    'playlist_id' => $playlist->playlist_id,
                    'title' => $playlist->title,
                    'description' => $playlist->description,
                    'image_url' => $playlist->playlist_image_url,
                    'playlist_image_url' => $playlist->playlist_image_url,
                    'content_type' => $playlist->content_type,
                    'is_public' => (bool) $playlist->is_public,
                    'created_at' => $playlist->created_at,
                    'creator_name' => $playlist->creator_name,
                    'artist_name' => $playlist->artist_name ?: $playlist->creator_name,
                    'artist_id' => $playlist->artist_id,
                    'saved_at' => $playlist->save_at,
                    'content_count' => (int) $playlist->content_count,
                    'saves_count' => (int) $playlist->saves_count,
                ];
            });

            return response()->json([
                'success' => true,
                'data' => $formattedPlaylists,
                'message' => 'Saved playlists retrieved successfully'
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching saved playlists profile: ' . $e->getMessage());
            
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch saved playlists',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}