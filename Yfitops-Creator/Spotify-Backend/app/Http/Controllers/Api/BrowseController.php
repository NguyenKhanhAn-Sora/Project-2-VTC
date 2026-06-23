<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Genre;
use App\Models\Track;
use App\Models\Podcast;
use App\Models\PlaylistArtist;
use App\Models\UserRecentlyPlayed;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class BrowseController extends Controller
{
    /**
     * Browse tracks by genre with different sections
     */
    public function browseTracksByGenre($genreId)
    {
        try {
            // Verify genre exists and is for tracks
            $genre = Genre::where('genre_id', $genreId)
                ->where('type', 'track')
                ->first();

            if (!$genre) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Genre not found or is not for tracks'
                ], 404);
            }

            $data = [
                'genre' => $genre,
                'newReleases' => $this->getNewReleases($genreId),
                'popular' => $this->getPopularTracks($genreId),
                'featured' => $this->getFeaturedTracks($genreId),
                'bestEver' => $this->getBestEverTracks($genreId),
                'playlistFeatured' => $this->getFeaturedPlaylists($genreId)
            ];

            return response()->json([
                'status' => 'success',
                'data' => $data
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch browse data',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Browse podcasts by genre (similar to PodcastPage)
     */
    public function browsePodcastsByGenre($genreId)
    {
        try {
            // Verify genre exists and is for podcasts
            $genre = Genre::where('genre_id', $genreId)
                ->where('type', 'podcast')
                ->first();

            if (!$genre) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Genre not found or is not for podcasts'
                ], 404);
            }

            // Get all podcasts for this genre
            $podcasts = DB::table('podcast')
                ->join('creator', 'podcast.creator_id', '=', 'creator.creator_id')
                ->where('podcast.genre_id', $genreId)
                ->where('podcast.status', 'published')
                ->select(
                    'podcast.*',
                    'creator.creator_name',
                    'creator.creator_avata_url',
                    'creator.publisher_name',
                    'creator.description as creator_description'
                )
                ->orderBy('podcast.release_date', 'desc')
                ->get()
                ->map(function ($podcast) {
                    return [
                        'podcast_id' => $podcast->podcast_id,
                        'title' => $podcast->title,
                        'description' => $podcast->description,
                        'duration' => $podcast->duration,
                        'audio_url' => $podcast->audio_url,
                        'podcast_image_url' => $podcast->podcast_image_url,
                        'explicit' => $podcast->explicit,
                        'release_date' => $podcast->release_date,
                        'status' => $podcast->status,
                        'creator_name' => $podcast->creator_name,
                        'creator_avata_url' => $podcast->creator_avata_url,
                        'publisher_name' => $podcast->publisher_name,
                        'creator_id' => $podcast->creator_id,
                        'content_type' => 'podcast',
                        'type' => 'podcast'
                    ];
                });

            return response()->json([
                'status' => 'success',
                'data' => [
                    'genre' => $genre,
                    'podcasts' => $podcasts
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch podcast browse data',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get new releases - tracks with most recent created_at
     */
    private function getNewReleases($genreId, $limit = 20)
    {
        return DB::table('tracks')
            ->join('track_genres', 'tracks.track_id', '=', 'track_genres.track_id')
            ->join('artist_tracks', 'tracks.track_id', '=', 'artist_tracks.track_id')
            ->join('artists', 'artist_tracks.artist_id', '=', 'artists.artist_id')
            ->where('track_genres.genre_id', $genreId)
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
    }

    /**
     * Get popular tracks - most played in last 30 days
     */
    private function getPopularTracks($genreId, $limit = 20)
    {
        $thirtyDaysAgo = Carbon::now()->subDays(30);

        return DB::table('tracks')
            ->join('track_genres', 'tracks.track_id', '=', 'track_genres.track_id')
            ->join('artist_tracks', 'tracks.track_id', '=', 'artist_tracks.track_id')
            ->join('artists', 'artist_tracks.artist_id', '=', 'artists.artist_id')
            ->leftJoin('user_recently_played', function($join) use ($thirtyDaysAgo) {
                $join->on('tracks.track_id', '=', 'user_recently_played.content_id')
                     ->where('user_recently_played.content_type', '=', 'track')
                     ->where('user_recently_played.played_at', '>=', $thirtyDaysAgo);
            })
            ->where('track_genres.genre_id', $genreId)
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
                'artists.artist_id',
                DB::raw('COUNT(user_recently_played.id) as play_count')
            )
            ->groupBy(
                'tracks.track_id',
                'tracks.title',
                'tracks.duration',
                'tracks.audio_url',
                'tracks.trackimage_url',
                'tracks.explicit',
                'tracks.created_at',
                'artists.name',
                'artists.artist_id'
            )
            ->orderBy('play_count', 'desc')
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
                    'play_count' => $track->play_count,
                    'content_type' => 'track',
                    'type' => 'track'
                ];
            });
    }

    /**
     * Get featured tracks - most played in last 3 days
     */
    private function getFeaturedTracks($genreId, $limit = 20)
    {
        $threeDaysAgo = Carbon::now()->subDays(3);

        return DB::table('tracks')
            ->join('track_genres', 'tracks.track_id', '=', 'track_genres.track_id')
            ->join('artist_tracks', 'tracks.track_id', '=', 'artist_tracks.track_id')
            ->join('artists', 'artist_tracks.artist_id', '=', 'artists.artist_id')
            ->leftJoin('user_recently_played', function($join) use ($threeDaysAgo) {
                $join->on('tracks.track_id', '=', 'user_recently_played.content_id')
                     ->where('user_recently_played.content_type', '=', 'track')
                     ->where('user_recently_played.played_at', '>=', $threeDaysAgo);
            })
            ->where('track_genres.genre_id', $genreId)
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
                'artists.artist_id',
                DB::raw('COUNT(user_recently_played.id) as play_count')
            )
            ->groupBy(
                'tracks.track_id',
                'tracks.title',
                'tracks.duration',
                'tracks.audio_url',
                'tracks.trackimage_url',
                'tracks.explicit',
                'tracks.created_at',
                'artists.name',
                'artists.artist_id'
            )
            ->orderBy('play_count', 'desc')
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
                    'play_count' => $track->play_count,
                    'content_type' => 'track',
                    'type' => 'track'
                ];
            });
    }

    /**
     * Get best ever tracks - most played all time
     */
    private function getBestEverTracks($genreId, $limit = 20)
    {
        return DB::table('tracks')
            ->join('track_genres', 'tracks.track_id', '=', 'track_genres.track_id')
            ->join('artist_tracks', 'tracks.track_id', '=', 'artist_tracks.track_id')
            ->join('artists', 'artist_tracks.artist_id', '=', 'artists.artist_id')
            ->leftJoin('user_recently_played', function($join) {
                $join->on('tracks.track_id', '=', 'user_recently_played.content_id')
                     ->where('user_recently_played.content_type', '=', 'track');
            })
            ->where('track_genres.genre_id', $genreId)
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
                'artists.artist_id',
                DB::raw('COUNT(user_recently_played.id) as play_count')
            )
            ->groupBy(
                'tracks.track_id',
                'tracks.title',
                'tracks.duration',
                'tracks.audio_url',
                'tracks.trackimage_url',
                'tracks.explicit',
                'tracks.created_at',
                'artists.name',
                'artists.artist_id'
            )
            ->orderBy('play_count', 'desc')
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
                    'play_count' => $track->play_count,
                    'content_type' => 'track',
                    'type' => 'track'
                ];
            });
    }

    /**
     * Get featured playlists - artist playlists with tracks in this genre
     */
    private function getFeaturedPlaylists($genreId, $limit = 10)
    {
        return DB::table('playlist_artist')
            ->join('playlist_artist_content', 'playlist_artist.id', '=', 'playlist_artist_content.playlist_id')
            ->join('track_genres', 'playlist_artist_content.track_id', '=', 'track_genres.track_id')
            ->join('users', 'playlist_artist.artist_id', '=', 'users.user_id')
            ->where('track_genres.genre_id', $genreId)
            ->select(
                'playlist_artist.id',
                'playlist_artist.title',
                'playlist_artist.description',
                'playlist_artist.image_url',
                'playlist_artist.listened',
                'playlist_artist.created_at',
                'users.display_name as artist_name',
                'users.user_id as artist_id',
                DB::raw('COUNT(DISTINCT playlist_artist_content.track_id) as track_count')
            )
            ->groupBy(
                'playlist_artist.id',
                'playlist_artist.title',
                'playlist_artist.description',
                'playlist_artist.image_url',
                'playlist_artist.listened',
                'playlist_artist.created_at',
                'users.display_name',
                'users.user_id'
            )
            ->orderBy('playlist_artist.listened', 'desc')
            ->limit($limit)
            ->get()
            ->map(function ($playlist) {
                return [
                    'id' => $playlist->id,
                    'title' => $playlist->title,
                    'description' => $playlist->description,
                    'image_url' => $playlist->image_url,
                    'listened' => $playlist->listened,
                    'created_at' => $playlist->created_at,
                    'artist_name' => $playlist->artist_name,
                    'artist_id' => $playlist->artist_id,
                    'track_count' => $playlist->track_count,
                    'content_type' => 'playlist',
                    'type' => 'artist_playlist'
                ];
            });
    }
}
