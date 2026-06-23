<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Genre;
use App\Models\Track;
use App\Models\Podcast;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class GenreController extends Controller
{
    /**
     * Get random genres for navigation browse section
     * Returns maximum 6 random genres with type = 'track'
     */
    public function getRandomGenresForNav()
    {
        try {
            $genres = Genre::where('type', 'track')
                ->inRandomOrder()
                ->limit(6)
                ->get(['genre_id', 'name', 'genre_image_url']);

            return response()->json([
                'success' => true,
                'data' => $genres
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch genres',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get all genres
     */
    public function index()
    {
        try {
            $genres = Genre::all();

            return response()->json([
                'success' => true,
                'data' => $genres
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch genres',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get genres by type (track or podcast)
     */
    public function getByType($type)
    {
        try {
            if (!in_array($type, ['track', 'podcast'])) {
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid genre type. Must be "track" or "podcast"'
                ], 400);
            }

            $genres = Genre::where('type', $type)->get();

            return response()->json([
                'success' => true,
                'data' => $genres
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch genres',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get a specific genre by ID
     */
    public function show($id)
    {
        try {
            $genre = Genre::find($id);

            if (!$genre) {
                return response()->json([
                    'success' => false,
                    'message' => 'Genre not found'
                ], 404);
            }

            return response()->json([
                'success' => true,
                'data' => $genre
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch genre',
                'error' => $e->getMessage()
            ], 500);
        }
    }    /**
     * Get tracks by genre with different sections
     */
    public function getTracksByGenre($id, Request $request)
    {
        try {
            $genre = Genre::where('genre_id', $id)->first();
            if (!$genre) {
                return response()->json([
                    'success' => false,
                    'message' => 'Genre not found'
                ], 404);
            }

            $limit = $request->get('limit', 20);

            // Get tracks by genre using the track_genres pivot table
            $tracks = DB::table('tracks')
                ->join('track_genres', 'tracks.track_id', '=', 'track_genres.track_id')
                ->join('artist_tracks', 'tracks.track_id', '=', 'artist_tracks.track_id')
                ->join('artists', 'artist_tracks.artist_id', '=', 'artists.artist_id')
                ->where('track_genres.genre_id', $id)
                ->where('artist_tracks.role', 'primary')
                ->where('tracks.is_published', true)
                ->select(
                    'tracks.track_id',
                    'tracks.title',
                    'tracks.duration',
                    'tracks.audio_url',
                    'tracks.trackimage_url',
                    'tracks.explicit',
                    'tracks.created_at',
                    'artists.name as artist_name',
                    'artists.artist_id'
                )
                ->orderBy('tracks.created_at', 'desc')
                ->limit($limit)
                ->get()
                ->map(function ($track) {
                    return [
                        'track_id' => $track->track_id,
                        'title' => $track->title,
                        'artist_name' => $track->artist_name,
                        'artist_id' => $track->artist_id,
                        'duration' => $track->duration,
                        'audio_url' => $track->audio_url,
                        'trackimage_url' => $track->trackimage_url,
                        'explicit' => $track->explicit,
                        'created_at' => $track->created_at,
                        'content_type' => 'track',
                        'type' => 'track'
                    ];
                });

            return response()->json([
                'success' => true,
                'data' => $tracks,
                'genre' => $genre->name
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch tracks by genre',
                'error' => $e->getMessage()
            ], 500);
        }
    }    /**
     * Get podcasts by genre
     */
    public function getPodcastsByGenre($id, Request $request)
    {
        try {
            $genre = Genre::where('genre_id', $id)->first();
            if (!$genre) {
                return response()->json([
                    'success' => false,
                    'message' => 'Genre not found'
                ], 404);
            }

            $limit = $request->get('limit', 10);

            $podcasts = Podcast::where('genre_id', $id)
                ->published()
                ->with(['creator:creator_id,creator_name'])
                ->orderBy('release_date', 'desc')
                ->limit($limit)
                ->get();

            // Format podcasts data
            $formattedPodcasts = $podcasts->map(function ($podcast) {
                return [
                    'podcast_id' => $podcast->podcast_id,
                    'title' => $podcast->title,
                    'creator_name' => $podcast->creator->creator_name ?? 'Unknown Creator',
                    'creator_id' => $podcast->creator_id,
                    'podcast_image_url' => $podcast->podcast_image_url,
                    'audio_url' => $podcast->audio_url,
                    'description' => $podcast->description,
                    'duration' => $podcast->duration,
                    'explicit' => $podcast->explicit,
                    'release_date' => $podcast->release_date,
                    'content_type' => 'podcast',
                    'type' => 'podcast'
                ];
            });

            return response()->json([
                'success' => true,
                'data' => $formattedPodcasts,
                'genre' => $genre->name
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch podcasts by genre',
                'error' => $e->getMessage()
            ], 500);
        }
    }    /**
     * Get artist playlists by genre
     */
    public function getArtistPlaylistsByGenre($id, Request $request)
    {
        try {
            $genre = Genre::where('genre_id', $id)->first();
            if (!$genre) {
                return response()->json([
                    'success' => false,
                    'message' => 'Genre not found'
                ], 404);
            }

            $limit = $request->get('limit', 10);

            // First, let's check if the playlist_artist table has any data and what columns exist
            $playlists = DB::table('playlist_artist')
                ->join('playlist_artist_content', 'playlist_artist.id', '=', 'playlist_artist_content.playlist_id')
                ->join('track_genres', function($join) use ($id) {
                    $join->on('playlist_artist_content.track_id', '=', 'track_genres.track_id')
                         ->where('track_genres.genre_id', '=', $id);
                })
                ->join('users', 'playlist_artist.artist_id', '=', 'users.user_id')
                ->where('users.role', 'artist')
                ->select(
                    'playlist_artist.id as playlist_id',
                    'playlist_artist.title',
                    'playlist_artist.description',
                    'playlist_artist.image_url as playlist_image_url',
                    'users.user_id as artist_id',
                    'users.display_name as artist_name'
                )
                ->groupBy(
                    'playlist_artist.id',
                    'playlist_artist.title', 
                    'playlist_artist.description',
                    'playlist_artist.image_url',
                    'users.user_id',
                    'users.display_name'
                )
                ->orderBy('playlist_artist.listened', 'desc')
                ->limit($limit)
                ->get();

            // Format playlists data
            $formattedPlaylists = $playlists->map(function ($playlist) {
                return [
                    'playlist_id' => $playlist->playlist_id,
                    'title' => $playlist->title,
                    'description' => $playlist->description,
                    'artist_name' => $playlist->artist_name ?: 'Unknown Artist',
                    'artist_id' => $playlist->artist_id,
                    'playlist_image_url' => $playlist->playlist_image_url,
                    'content_type' => 'playlist',
                    'type' => 'artist_playlist'
                ];
            });

            return response()->json([
                'success' => true,
                'data' => $formattedPlaylists,
                'genre' => $genre->name
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch artist playlists by genre',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}
