<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class BannerController extends Controller
{
    /**
     * Get popular tracks from the last 3 days for banner
     */
    public function getPopularTrack(Request $request)
    {
        try {
            $fromDate = Carbon::now()->subDays(3);
            
            // Get most played track from user_recently_played in last 3 days
            $popularTrack = DB::table('user_recently_played')
                ->join('tracks', 'user_recently_played.content_id', '=', 'tracks.track_id')
                ->select([
                    'user_recently_played.content_id',
                    DB::raw('COUNT(*) as play_count')
                ])
                ->where('user_recently_played.content_type', 'track')
                ->where('tracks.is_published', true)
                ->where('user_recently_played.played_at', '>=', $fromDate)
                ->groupBy('user_recently_played.content_id')
                ->orderBy('play_count', 'desc')
                ->first();
            
            if (!$popularTrack) {
                // Fallback to latest track if no recently played
                $track = DB::table('tracks')
                    ->leftJoin('album_artist_content', 'tracks.track_id', '=', 'album_artist_content.track_id')
                    ->leftJoin('album_artist', 'album_artist_content.album_id', '=', 'album_artist.id')
                    ->where('tracks.is_published', true)
                    ->select(
                        'tracks.*',
                        'album_artist.title as album_title',
                        'album_artist.image_url as album_image_url'
                    )
                    ->orderBy('tracks.created_at', 'desc')
                    ->first();
            } else {
                // Get track details with album info
                $track = DB::table('tracks')
                    ->leftJoin('album_artist_content', 'tracks.track_id', '=', 'album_artist_content.track_id')
                    ->leftJoin('album_artist', 'album_artist_content.album_id', '=', 'album_artist.id')
                    ->where('tracks.track_id', $popularTrack->content_id)
                    ->where('tracks.is_published', true)
                    ->select(
                        'tracks.*',
                        'album_artist.title as album_title',
                        'album_artist.image_url as album_image_url'
                    )
                    ->first();
                
                if ($track) {
                    $track->play_count = $popularTrack->play_count;
                }
            }
            
            if (!$track) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'No tracks found'
                ], 404);
            }
            
            // Get artists for this track
            $artists = DB::table('artist_tracks')
                ->join('artists', 'artist_tracks.artist_id', '=', 'artists.artist_id')
                ->where('artist_tracks.track_id', $track->track_id)
                ->select('artists.artist_id', 'artists.name')
                ->get();
            
            $track->artists = $artists;
            $track->artist_name = $artists->pluck('name')->implode(', ') ?: 'Unknown Artist';
            $track->content_type = 'track';
            $track->type = 'track';
            
            return response()->json([
                'status' => 'success',
                'data' => $track
            ]);
            
        } catch (\Exception $e) {
            Log::error('Failed to get popular track for banner', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get popular track',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    
    /**
     * Get popular podcast from the last 3 days for banner
     */
    public function getPopularPodcast(Request $request)
    {
        try {
            $fromDate = Carbon::now()->subDays(3);
            
            // Get most played podcast from user_recently_played in last 3 days
            $popularPodcast = DB::table('user_recently_played')
                ->select([
                    'content_id',
                    DB::raw('COUNT(*) as play_count')
                ])
                ->where('content_type', 'podcast')
                ->where('played_at', '>=', $fromDate)
                ->groupBy('content_id')
                ->orderBy('play_count', 'desc')
                ->first();
            
            if (!$popularPodcast) {
                // Fallback to latest podcast if no recently played
                $podcast = DB::table('podcast')
                    ->leftJoin('creator', 'podcast.creator_id', '=', 'creator.creator_id')
                    ->where('podcast.status', 'published')
                    ->select(
                        'podcast.*',
                        'creator.creator_name',
                        'creator.creator_avata_url',
                        'creator.publisher_name'
                    )
                    ->orderBy('podcast.created_at', 'desc')
                    ->first();
            } else {
                // Get podcast details with creator info
                $podcast = DB::table('podcast')
                    ->leftJoin('creator', 'podcast.creator_id', '=', 'creator.creator_id')
                    ->where('podcast.podcast_id', $popularPodcast->content_id)
                    ->where('podcast.status', 'published')
                    ->select(
                        'podcast.*',
                        'creator.creator_name',
                        'creator.creator_avata_url',
                        'creator.publisher_name'
                    )
                    ->first();
                
                if ($podcast) {
                    $podcast->play_count = $popularPodcast->play_count;
                }
            }
            
            if (!$podcast) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'No podcasts found'
                ], 404);
            }
            
            $podcast->content_type = 'podcast';
            $podcast->type = 'podcast';
            $podcast->artist_name = $podcast->creator_name ?: $podcast->publisher_name ?: 'Unknown Creator';
            
            return response()->json([
                'status' => 'success',
                'data' => $podcast
            ]);
            
        } catch (\Exception $e) {
            Log::error('Failed to get popular podcast for banner', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get popular podcast',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    
    /**
     * Get popular album based on listened count for banner
     */
    public function getPopularAlbum(Request $request)
    {
        try {
            // Get album with highest listened count (including 0)
            $album = DB::table('album_artist')
                ->select('album_artist.*')
                ->orderBy('album_artist.listened', 'desc')
                ->orderBy('album_artist.created_at', 'desc')
                ->first();
            
            if (!$album) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'No albums found'
                ], 404);
            }
            
            // Get artist information separately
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
            
            $album->content_type = 'album';
            $album->type = 'album';
            
            return response()->json([
                'status' => 'success',
                'data' => $album
            ]);
            
        } catch (\Exception $e) {
            Log::error('Failed to get popular album for banner', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get popular album',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    
    /**
     * Get all banner content in a single request
     */
    public function getBannerContent(Request $request)
    {
        try {
            $bannerContent = [
                'track' => null,
                'podcast' => null,
                'album' => null
            ];
            
            // Get popular track
            $trackResponse = $this->getPopularTrack($request);
            $trackData = json_decode($trackResponse->getContent(), true);
            if ($trackData['status'] === 'success') {
                $bannerContent['track'] = $trackData['data'];
            }
            
            // Get popular podcast
            $podcastResponse = $this->getPopularPodcast($request);
            $podcastData = json_decode($podcastResponse->getContent(), true);
            if ($podcastData['status'] === 'success') {
                $bannerContent['podcast'] = $podcastData['data'];
            }
            
            // Get popular album
            $albumResponse = $this->getPopularAlbum($request);
            $albumData = json_decode($albumResponse->getContent(), true);
            if ($albumData['status'] === 'success') {
                $bannerContent['album'] = $albumData['data'];
            }
            
            return response()->json([
                'status' => 'success',
                'data' => $bannerContent
            ]);
            
        } catch (\Exception $e) {
            Log::error('Failed to get banner content', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get banner content',
                'error' => $e->getMessage()
            ], 500);
        }
    }}
