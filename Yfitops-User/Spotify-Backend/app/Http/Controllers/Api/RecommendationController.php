<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class RecommendationController extends Controller
{
    /**
     * Get personalized recommendations for the authenticated user
     * Algorithm: Content-based filtering using followed artists, listening history, and genres
     */
    public function getRecommendationsForUser(Request $request)
    {
        try {
            $user = $request->user();
            $userId = $user ? $user->user_id : null;
            $limit = min((int) $request->get('limit', 10), 20);
            
            if (!$userId) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Authentication required'
                ], 401);
            }

            // 1. Get user's followed artists
            $followedArtists = DB::table('user_follows_artists')
                ->where('user_id', $userId)
                ->pluck('artist_id')
                ->toArray();

            // 2. Get user's top listened artists from last 30 days
            $topListenedArtists = DB::table('user_recently_played')
                ->join('artist_tracks', function($join) {
                    $join->on('user_recently_played.content_id', '=', 'artist_tracks.track_id')
                         ->where('user_recently_played.content_type', '=', 'track');
                })
                ->where('user_recently_played.user_id', $userId)
                ->where('user_recently_played.played_at', '>=', Carbon::now()->subDays(30))
                ->select('artist_tracks.artist_id', DB::raw('COUNT(*) as listen_count'))
                ->groupBy('artist_tracks.artist_id')
                ->orderBy('listen_count', 'desc')
                ->limit(10)
                ->pluck('artist_id')
                ->toArray();

            // 3. Get user's favorite genres from listening history
            $favoriteGenres = DB::table('user_recently_played')
                ->join('track_genres', function($join) {
                    $join->on('user_recently_played.content_id', '=', 'track_genres.track_id')
                         ->where('user_recently_played.content_type', '=', 'track');
                })
                ->where('user_recently_played.user_id', $userId)
                ->where('user_recently_played.played_at', '>=', Carbon::now()->subDays(30))
                ->select('track_genres.genre_id', DB::raw('COUNT(*) as genre_count'))
                ->groupBy('track_genres.genre_id')
                ->orderBy('genre_count', 'desc')
                ->limit(5)
                ->pluck('genre_id')
                ->toArray();

            // 4. Get tracks user already played (to exclude them)
            $playedTracks = DB::table('user_recently_played')
                ->where('user_id', $userId)
                ->where('content_type', 'track')
                ->where('played_at', '>=', Carbon::now()->subDays(7))
                ->pluck('content_id')
                ->toArray();

            // 5. Smart approach: Get tracks with multiple fallback strategies
            $recommendations = collect();
            
            // Strategy 1: Tracks from followed artists (highest priority)
            if (!empty($followedArtists)) {
                $followedArtistTracks = DB::table('tracks')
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
                    ->whereIn('artist_tracks.artist_id', $followedArtists)
                    ->where('tracks.is_published', true)
                    ->whereNotIn('tracks.track_id', $playedTracks)
                    ->orderBy('tracks.created_at', 'desc')
                    ->limit($limit)
                    ->get();
                
                foreach ($followedArtistTracks as $track) {
                    $track->recommendation_score = 100;
                }
                
                $recommendations = $recommendations->merge($followedArtistTracks);
            }

            // Strategy 2: Tracks from top listened artists
            if ($recommendations->count() < $limit && !empty($topListenedArtists)) {
                $remaining = $limit - $recommendations->count();
                $topArtistTracks = DB::table('tracks')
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
                    ->whereIn('artist_tracks.artist_id', $topListenedArtists)
                    ->where('tracks.is_published', true)
                    ->whereNotIn('tracks.track_id', $playedTracks)
                    ->whereNotIn('tracks.track_id', $recommendations->pluck('track_id')->toArray())
                    ->orderBy('tracks.created_at', 'desc')
                    ->limit($remaining)
                    ->get();

                foreach ($topArtistTracks as $track) {
                    $track->recommendation_score = 80;
                }

                $recommendations = $recommendations->merge($topArtistTracks);
            }

            // Strategy 3: Tracks from favorite genres
            if ($recommendations->count() < $limit && !empty($favoriteGenres)) {
                $remaining = $limit - $recommendations->count();
                $genreTracks = DB::table('tracks')
                    ->select(
                        'tracks.track_id',
                        'tracks.title',
                        'tracks.duration',
                        'tracks.audio_url',
                        'tracks.trackimage_url',
                        'tracks.explicit',
                        'tracks.created_at'
                    )
                    ->join('track_genres', 'tracks.track_id', '=', 'track_genres.track_id')
                    ->whereIn('track_genres.genre_id', $favoriteGenres)
                    ->where('tracks.is_published', true)
                    ->whereNotIn('tracks.track_id', $playedTracks)
                    ->whereNotIn('tracks.track_id', $recommendations->pluck('track_id')->toArray())
                    ->orderBy('tracks.created_at', 'desc')
                    ->limit($remaining)
                    ->get();

                foreach ($genreTracks as $track) {
                    $track->recommendation_score = 60;
                }

                $recommendations = $recommendations->merge($genreTracks);
            }

            // Strategy 4: Popular tracks (based on play count) - Good for new users
            if ($recommendations->count() < $limit) {
                $remaining = $limit - $recommendations->count();
                $popularTracks = DB::table('tracks')
                    ->select(
                        'tracks.track_id',
                        'tracks.title',
                        'tracks.duration',
                        'tracks.audio_url',
                        'tracks.trackimage_url',
                        'tracks.explicit',
                        'tracks.created_at',
                        DB::raw('COUNT(urp.id) as play_count')
                    )
                    ->leftJoin('user_recently_played as urp', function($join) {
                        $join->on('tracks.track_id', '=', 'urp.content_id')
                             ->where('urp.content_type', '=', 'track');
                    })
                    ->where('tracks.is_published', true)
                    ->whereNotIn('tracks.track_id', $playedTracks)
                    ->whereNotIn('tracks.track_id', $recommendations->pluck('track_id')->toArray())
                    ->groupBy('tracks.track_id', 'tracks.title', 'tracks.duration', 'tracks.audio_url', 'tracks.trackimage_url', 'tracks.explicit', 'tracks.created_at')
                    ->orderBy('play_count', 'desc')
                    ->orderBy('tracks.created_at', 'desc')
                    ->limit($remaining)
                    ->get();

                foreach ($popularTracks as $track) {
                    $track->recommendation_score = 50;
                }

                $recommendations = $recommendations->merge($popularTracks);
            }

            // Strategy 5: Recent tracks (ultimate fallback for completely new users)
            if ($recommendations->count() < $limit) {
                $remaining = $limit - $recommendations->count();
                $recentTracks = DB::table('tracks')
                    ->select(
                        'tracks.track_id',
                        'tracks.title',
                        'tracks.duration',
                        'tracks.audio_url',
                        'tracks.trackimage_url',
                        'tracks.explicit',
                        'tracks.created_at'
                    )
                    ->where('tracks.is_published', true)
                    ->whereNotIn('tracks.track_id', $playedTracks)
                    ->whereNotIn('tracks.track_id', $recommendations->pluck('track_id')->toArray())
                    ->orderBy('tracks.created_at', 'desc')
                    ->limit($remaining)
                    ->get();

                foreach ($recentTracks as $track) {
                    $track->recommendation_score = 40;
                }

                $recommendations = $recommendations->merge($recentTracks);
            }

            // Strategy 6: Absolute fallback - any tracks (if no exclusions work)
            if ($recommendations->count() === 0) {
                $absoluteFallback = DB::table('tracks')
                    ->select(
                        'tracks.track_id',
                        'tracks.title',
                        'tracks.duration',
                        'tracks.audio_url',
                        'tracks.trackimage_url',
                        'tracks.explicit',
                        'tracks.created_at'
                    )
                    ->where('tracks.is_published', true)
                    ->orderBy('tracks.created_at', 'desc')
                    ->limit($limit)
                    ->get();

                foreach ($absoluteFallback as $track) {
                    $track->recommendation_score = 30;
                }

                $recommendations = collect($absoluteFallback);
            }

            // Debug: Log recommendation sources for troubleshooting
            \Log::info('Recommendation Debug', [
                'user_id' => $userId,
                'followed_artists' => count($followedArtists),
                'top_artists' => count($topListenedArtists),
                'favorite_genres' => count($favoriteGenres),
                'final_recommendations' => $recommendations->count(),
                'recommendation_scores' => $recommendations->pluck('recommendation_score')->toArray()
            ]);

            // 6. Enrich recommendations with artist data
            foreach ($recommendations as $track) {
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

                // Format for frontend compatibility
                $track->image = $track->trackimage_url;
                $track->name = $track->title;
                $track->id = $track->track_id;
                $track->type = 'track';
                $track->content_type = 'track';

                // Add recommendation metadata
                $track->is_recommended = true;
                $track->recommendation_reason = $this->getRecommendationReason(
                    $track->recommendation_score ?? 40, 
                    $followedArtists, 
                    $topListenedArtists,
                    $track->track_id,
                    $favoriteGenres
                );
            }

            return response()->json([
                'status' => 'success',
                'data' => $recommendations,
                'meta' => [
                    'algorithm' => 'content_based_simple_v1',
                    'based_on' => [
                        'followed_artists_count' => count($followedArtists),
                        'top_artists_count' => count($topListenedArtists),
                        'favorite_genres_count' => count($favoriteGenres),
                        'excluded_tracks_count' => count($playedTracks)
                    ],
                    'generated_at' => now()->toISOString(),
                    'refresh_interval' => 3600 // 1 hour in seconds
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to generate recommendations',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Determine why a track was recommended
     */
    private function getRecommendationReason($score, $followedArtists, $topArtists, $trackId, $favoriteGenres)
    {
        if ($score >= 100) {
            return 'Based on artists you follow';
        } elseif ($score >= 80) {
            return 'Based on your listening history';
        } elseif ($score >= 60) {
            return 'Based on your favorite genres';
        } elseif ($score >= 50) {
            return 'Popular tracks others love';
        } elseif ($score >= 40) {
            return 'Fresh releases for you';
        } else {
            return 'Discover new music';
        }
    }

    /**
     * Get detailed recommendation analytics for user (optional endpoint)
     */
    public function getRecommendationInsights(Request $request)
    {
        try {
            $user = $request->user();
            $userId = $user ? $user->user_id : null;
            
            if (!$userId) {
                return response()->json([
                    'status' => 'error', 
                    'message' => 'Authentication required'
                ], 401);
            }

            // Get user's music taste profile
            $insights = [
                'followed_artists' => DB::table('user_follows_artists')
                    ->join('artists', 'user_follows_artists.artist_id', '=', 'artists.artist_id')
                    ->where('user_follows_artists.user_id', $userId)
                    ->select('artists.name', 'user_follows_artists.followed_at')
                    ->orderBy('user_follows_artists.followed_at', 'desc')
                    ->limit(10)
                    ->get(),

                'top_genres' => DB::table('user_recently_played')
                    ->join('track_genres', function($join) {
                        $join->on('user_recently_played.content_id', '=', 'track_genres.track_id')
                             ->where('user_recently_played.content_type', '=', 'track');
                    })
                    ->join('genres', 'track_genres.genre_id', '=', 'genres.genre_id')
                    ->where('user_recently_played.user_id', $userId)
                    ->where('user_recently_played.played_at', '>=', Carbon::now()->subDays(30))
                    ->select('genres.name', DB::raw('COUNT(*) as play_count'))
                    ->groupBy('genres.genre_id', 'genres.name')
                    ->orderBy('play_count', 'desc')
                    ->limit(10)
                    ->get(),

                'listening_activity' => [
                    'total_tracks_played' => DB::table('user_recently_played')
                        ->where('user_id', $userId)
                        ->where('content_type', 'track')
                        ->where('played_at', '>=', Carbon::now()->subDays(30))
                        ->count(),
                        
                    'unique_artists_played' => DB::table('user_recently_played')
                        ->join('artist_tracks', function($join) {
                            $join->on('user_recently_played.content_id', '=', 'artist_tracks.track_id')
                                 ->where('user_recently_played.content_type', '=', 'track');
                        })
                        ->where('user_recently_played.user_id', $userId)
                        ->where('user_recently_played.played_at', '>=', Carbon::now()->subDays(30))
                        ->distinct('artist_tracks.artist_id')
                        ->count()
                ]
            ];

            return response()->json([
                'status' => 'success',
                'data' => $insights
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get recommendation insights',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}
