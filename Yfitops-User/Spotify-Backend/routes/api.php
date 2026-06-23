<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\DB;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\PasswordResetLinkController;
use App\Http\Controllers\Api\NewPasswordController;
use App\Http\Controllers\Api\GoogleAuthController;
use App\Http\Controllers\Api\TrackController;
use App\Http\Controllers\Api\ArtistController;
use App\Http\Controllers\Api\PlaybackController;
use App\Http\Controllers\PlaylistController;
use App\Http\Controllers\Api\SearchController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\CreatorController;
use App\Http\Controllers\Api\PodcastController;
use App\Http\Controllers\Api\GenreController;
use App\Http\Controllers\Api\BrowseController;
use App\Http\Controllers\Api\AlbumController;
use App\Http\Controllers\ReportController;
use Illuminate\Support\Facades\Log;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "api" middleware group. Make something great!
|
*/

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', function (Request $request) {
        return $request->user();
    });
    
    // Đăng xuất và thu hồi token hiện tại
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    
    // User follows artists routes
    Route::prefix('users/me/follows/artists')->group(function () {
        Route::post('/{artistId}', [UserController::class, 'followArtist']);
        Route::delete('/{artistId}', [UserController::class, 'unfollowArtist']);
        Route::get('/{artistId}', [UserController::class, 'checkFollowingArtist']);
    });
    
    // User follows creators routes
    Route::prefix('users/me/follows/creators')->group(function () {
        Route::post('/{creatorId}', [UserController::class, 'followCreator']);
        Route::delete('/{creatorId}', [UserController::class, 'unfollowCreator']);
        Route::get('/{creatorId}', [UserController::class, 'checkFollowingCreator']);
    });
    
    // User follows user profiles routes
    Route::prefix('users/me/follows/profiles')->group(function () {
        Route::post('/{profileId}', [UserController::class, 'followUserProfile']);
        Route::delete('/{profileId}', [UserController::class, 'unfollowUserProfile']);
        Route::get('/{profileId}', [UserController::class, 'checkFollowingUserProfile']);
    });
    
    // User saved albums routes
    Route::prefix('user')->group(function () {
        Route::get('/saved-albums', [AlbumController::class, 'getUserSavedAlbums']);
        Route::post('/save-album', [AlbumController::class, 'saveAlbum']);
        Route::post('/unsave-album', [AlbumController::class, 'unsaveAlbum']);
        Route::get('/saved-albums/check/{albumId}', [AlbumController::class, 'checkIfAlbumSaved']);
    });
});

// Playback routes - no authentication required for development/testing
Route::prefix('playback')->group(function () {
    Route::get('/recently-played', [App\Http\Controllers\Api\PlaybackController::class, 'getRecentlyPlayed']);
    Route::get('/recently-played-section', [App\Http\Controllers\Api\PlaybackController::class, 'getRecentlyPlayedTracksSection']);
    Route::get('/top-artists', [App\Http\Controllers\Api\PlaybackController::class, 'getTopArtistsForUser']);
    Route::post('/recently-played', [App\Http\Controllers\Api\PlaybackController::class, 'saveRecentlyPlayed']);
    Route::get('/state', [App\Http\Controllers\Api\PlaybackController::class, 'getPlaybackState']);
    Route::post('/state', [App\Http\Controllers\Api\PlaybackController::class, 'savePlaybackState']);
    Route::get('/history', [App\Http\Controllers\Api\PlaybackController::class, 'getPlaybackHistory']);
    Route::post('/history', [App\Http\Controllers\Api\PlaybackController::class, 'addToPlaybackHistory']);
});

// Auth routes
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/check-password', [AuthController::class, 'checkPassword']);
    Route::post('/check-email', [AuthController::class, 'checkEmail']);
    Route::post('/change-password', [AuthController::class, 'changePassword']);
    
    // Google Login Routes
    Route::get('/google', [GoogleAuthController::class, 'redirectToGoogle']);
    Route::get('/google/callback', [GoogleAuthController::class, 'handleGoogleCallback']);
    
    // Đăng xuất yêu cầu xác thực
    Route::middleware('auth:sanctum')->post('/logout', [AuthController::class, 'logout']);
});

// Additional validation routes
Route::post('/check-display-name', [AuthController::class, 'checkDisplayName']);
Route::post('/check-email-verification', [AuthController::class, 'checkEmailVerificationStatus']);

// Giữ lại các route cũ để đảm bảo tính tương thích
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

// Queue routes
Route::prefix('queue')->group(function () {
    Route::get('/{userId}', [App\Http\Controllers\Api\QueueController::class, 'getQueue']);
    Route::post('/add', [App\Http\Controllers\Api\QueueController::class, 'addToQueue']);
    Route::post('/add-multiple', [App\Http\Controllers\Api\QueueController::class, 'addMultipleToQueue']);
    Route::post('/add-front', [App\Http\Controllers\Api\QueueController::class, 'addToQueueFront']);
    Route::delete('/item/{id}', [App\Http\Controllers\Api\QueueController::class, 'removeFromQueue']);
    Route::delete('/{userId}', [App\Http\Controllers\Api\QueueController::class, 'clearQueue']);
    Route::post('/shuffle/toggle', [App\Http\Controllers\Api\QueueController::class, 'toggleShuffle']);
    Route::post('/shuffle/reshuffle/{userId}', [App\Http\Controllers\Api\QueueController::class, 'reshuffleQueue']);
});

Route::post('/forgot-password', [PasswordResetLinkController::class, 'store'])
    ->name('password.email');

Route::get('/reset-password/{token}', function ($token) {
    return response()->json([
        'token' => $token
    ]);
})->middleware('guest')->name('password.reset');

Route::post('/reset-password', [NewPasswordController::class, 'store'])
    ->name('password.update');

// Track routes
Route::prefix('tracks')->group(function () {
    Route::get('/', [App\Http\Controllers\Api\TrackController::class, 'index']);
    Route::get('/latest', [App\Http\Controllers\Api\TrackController::class, 'getLatest']);
    Route::get('/trending', [App\Http\Controllers\Api\TrackController::class, 'getTrending']);
    Route::get('/{id}', [App\Http\Controllers\Api\TrackController::class, 'show']);
    Route::post('/upload', [App\Http\Controllers\Api\TrackController::class, 'upload']);
});

// Artist routes
Route::prefix('artists')->group(function () {
    Route::get('/', [App\Http\Controllers\Api\ArtistController::class, 'index']);
    Route::get('/popular', [App\Http\Controllers\Api\ArtistController::class, 'getPopularArtists']);
    
    // More from Artist section routes (authenticated)
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/more-from-followed', [App\Http\Controllers\Api\ArtistController::class, 'getMoreFromFollowedArtist']);
        Route::get('/all-from-followed/{artistId}', [App\Http\Controllers\Api\ArtistController::class, 'getAllFromFollowedArtist']);
    });
    
    // These must come after specific routes to avoid conflicts
    Route::get('/{id}', [App\Http\Controllers\Api\ArtistController::class, 'show']);
    Route::get('/{id}/top-tracks', [App\Http\Controllers\Api\ArtistController::class, 'getTopTracks']);
});

// Podcast routes
Route::prefix('podcasts')->group(function () {
    Route::get('/', [App\Http\Controllers\Api\PodcastController::class, 'index']);
    Route::get('/latest', [App\Http\Controllers\Api\PodcastController::class, 'getLatest']);
    Route::get('/creator/{creatorId}', [App\Http\Controllers\Api\PodcastController::class, 'byCreator']);
    Route::get('/{id}', [App\Http\Controllers\Api\PodcastController::class, 'show']);
});

// Creator routes
Route::prefix('creators')->group(function () {
    Route::get('/', [App\Http\Controllers\Api\CreatorController::class, 'index']);
    Route::get('/{id}', [App\Http\Controllers\Api\CreatorController::class, 'show']);
    Route::get('/{id}/podcasts', [App\Http\Controllers\Api\CreatorController::class, 'getPodcasts']);
});

// Genre routes
Route::prefix('genres')->group(function () {
    Route::get('/', [App\Http\Controllers\Api\GenreController::class, 'index']);
    Route::get('/nav', [App\Http\Controllers\Api\GenreController::class, 'getRandomGenresForNav']);
    Route::get('/type/{type}', [App\Http\Controllers\Api\GenreController::class, 'getByType']);
    Route::get('/{id}', [App\Http\Controllers\Api\GenreController::class, 'show']);
    Route::get('/{id}/tracks', [App\Http\Controllers\Api\GenreController::class, 'getTracksByGenre']);
    Route::get('/{id}/podcasts', [App\Http\Controllers\Api\GenreController::class, 'getPodcastsByGenre']);
    Route::get('/{id}/artist-playlists', [App\Http\Controllers\Api\GenreController::class, 'getArtistPlaylistsByGenre']);
});

// Browse routes
Route::prefix('browse')->group(function () {
    Route::get('/tracks/{genreId}', [App\Http\Controllers\Api\BrowseController::class, 'browseTracksByGenre']);
    Route::get('/podcasts/{genreId}', [App\Http\Controllers\Api\BrowseController::class, 'browsePodcastsByGenre']);
});

// Search routes
Route::prefix('search')->group(function () {
    Route::get('/', [SearchController::class, 'search']);
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/history', [SearchController::class, 'getSearchHistory']);
        Route::delete('/history', [SearchController::class, 'clearSearchHistory']);
        Route::delete('/history/item', [SearchController::class, 'deleteSearchHistoryItem']);
    });
});

// Album routes
Route::prefix('albums')->group(function () {
    Route::get('/', [App\Http\Controllers\Api\AlbumController::class, 'index']);
    Route::get('/featured', [App\Http\Controllers\Api\AlbumController::class, 'getFeatured']);
    Route::get('/latest', [App\Http\Controllers\Api\AlbumController::class, 'getLatest']);
    Route::get('/check-saved', [App\Http\Controllers\Api\AlbumController::class, 'checkIfAlbumSaved']); // Move before /{id}
    Route::get('/artist/{artistId}', [App\Http\Controllers\Api\AlbumController::class, 'getByArtist']);
    Route::get('/{id}', [App\Http\Controllers\Api\AlbumController::class, 'show']);
    
    // Increment listened count for albums
    Route::post('/{albumId}/increment-listened', [App\Http\Controllers\Api\AlbumController::class, 'incrementListened']);
});

// Banner routes
Route::prefix('banner')->group(function () {
    Route::get('/track', [App\Http\Controllers\Api\BannerController::class, 'getPopularTrack']);
    Route::get('/podcast', [App\Http\Controllers\Api\BannerController::class, 'getPopularPodcast']);
    Route::get('/album', [App\Http\Controllers\Api\BannerController::class, 'getPopularAlbum']);
    Route::get('/content', [App\Http\Controllers\Api\BannerController::class, 'getBannerContent']);
});

// Playlist routes
Route::prefix('playlists')->group(function () {
    Route::get('/popular', [PlaylistController::class, 'getPopular']);
    Route::get('/artist/popular', [PlaylistController::class, 'getPopularArtistPlaylists']);
    Route::get('/artist/{playlistId}', [PlaylistController::class, 'getArtistPlaylistById']);
    
    // Increment listened count for artist playlists
    Route::post('/artist/{playlistId}/increment-listened', [PlaylistController::class, 'incrementArtistPlaylistListened']);
    
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/user', [PlaylistController::class, 'fetchUserPlaylists']);
        Route::get('/user/saved-artist-playlists', [PlaylistController::class, 'getUserSavedArtistPlaylists']);
        Route::get('/user/saved-playlists-profile', [PlaylistController::class, 'getUserSavedPlaylistsProfile']);
        Route::post('/create', [PlaylistController::class, 'createPlaylist']);
        
        // Favorites routes (must come before parameterized routes)
        Route::post('/favorites/add', [PlaylistController::class, 'addToFavorites']);
        Route::delete('/favorites/remove', [PlaylistController::class, 'removeFromFavorites']);
        Route::get('/favorites/check', [PlaylistController::class, 'checkIfFavorited']);
        
        // Save/unsave playlist routes
        Route::post('/save', [PlaylistController::class, 'savePlaylist']);
        Route::delete('/unsave', [PlaylistController::class, 'unsavePlaylist']);
        Route::get('/check-saved', [PlaylistController::class, 'checkIfPlaylistSaved']);
        
        // Playlist membership check route
        Route::get('/membership/check', [PlaylistController::class, 'checkPlaylistMembership']);
        
        // Parameterized routes (must come after specific routes)
        Route::post('/{playlistId}/add', [PlaylistController::class, 'addToPlaylist']);
        Route::delete('/{playlistId}/content/{contentId}', [PlaylistController::class, 'removeFromPlaylist']);
        Route::put('/{playlistId}', [PlaylistController::class, 'updatePlaylist']);
        Route::delete('/{playlistId}', [PlaylistController::class, 'deletePlaylist']);
    });
    Route::get('/{playlistId}', [PlaylistController::class, 'getPlaylistDetails']);
});

// User routes
Route::prefix('users')->group(function () {
    // Public routes - accessible without authentication
    Route::get('/{userId}/profile', [UserController::class, 'getUserProfile']);
    Route::get('/{userId}/playlists/public', [UserController::class, 'getUserPublicPlaylists']);
    Route::get('/{userId}/stats', [UserController::class, 'getUserStats']);
    Route::get('/{userId}/followers', [UserController::class, 'getUserFollowers']);
    Route::get('/{userId}/following', [UserController::class, 'getUserFollowing']);
    
    // Temporary public route for testing top tracks
    Route::get('/{userId}/top-tracks', [UserController::class, 'getTopTracks']);
    
    // Update profile route - temporarily public for testing
    Route::post('/{userId}/profile/update', [UserController::class, 'updateProfile']);
    Route::put('/update-profile', [UserController::class, 'updateUserProfile']);
    
    // Protected routes - require authentication to verify it's the user's own profile
    // Route::middleware('auth:sanctum')->group(function () {
    //     Route::get('/{userId}/top-tracks', [UserController::class, 'getTopTracks']);
    //     Route::post('/{userId}/profile/update', [UserController::class, 'updateProfile']);
    // });
});

// Test route for playlist update without auth (temporary)
Route::put('/test-playlist-update/{playlistId}', function(Request $request, $playlistId) {
    Log::info('Test playlist update route hit', [
        'playlist_id' => $playlistId,
        'request_data' => $request->all()
    ]);
    
    try {
        $playlist = \App\Models\Playlist::find($playlistId);
        
        if (!$playlist) {
            return response()->json([
                'success' => false,
                'message' => 'Playlist not found'
            ], 404);
        }
        
        // Update basic fields without authentication check
        if ($request->has('title')) {
            $playlist->title = $request->title;
        }
        
        if ($request->has('description')) {
            $playlist->description = $request->description;
        }
        
        if ($request->has('is_public')) {
            $playlist->is_public = $request->boolean('is_public');
        }
        
        $playlist->save();
        
        Log::info('Test playlist updated successfully', [
            'playlist_id' => $playlistId,
            'new_title' => $playlist->title,
            'new_description' => $playlist->description,
            'is_public' => $playlist->is_public
        ]);
        
        return response()->json([
            'success' => true,
            'message' => 'Playlist updated successfully (test mode)',
            'playlist' => $playlist
        ]);
        
    } catch (\Exception $e) {
        Log::error('Test playlist update failed', [
            'error' => $e->getMessage(),
            'playlist_id' => $playlistId
        ]);
        
        return response()->json([
            'success' => false,
            'message' => 'Failed to update playlist',
            'error' => $e->getMessage()
        ], 500);
    }
});

// Removed duplicate user routes - they are already defined above in the users prefix group

// Database check route
Route::get('/check-database', function() {
    try {
        $tracksCount = \App\Models\Track::where('is_published', true)->count();
        return response()->json([
            'status' => 'success',
            'message' => 'Database connection successful',
            'tracks_count' => $tracksCount
        ]);
    } catch (\Exception $e) {
        return response()->json([
            'status' => 'error',
            'message' => 'Database connection failed',
            'error' => $e->getMessage()
        ], 500);
    }
});

// Album save/unsave routes (authenticated)
Route::middleware('auth:sanctum')->prefix('albums')->group(function () {
    Route::post('/save', [App\Http\Controllers\Api\AlbumController::class, 'saveAlbum']);
    Route::delete('/unsave', [App\Http\Controllers\Api\AlbumController::class, 'unsaveAlbum']);
    Route::get('/check-saved', [App\Http\Controllers\Api\AlbumController::class, 'checkIfAlbumSaved']);
});

// Playlist save/unsave routes
Route::middleware('auth:sanctum')->prefix('playlists')->group(function () {
    Route::post('/save', [PlaylistController::class, 'savePlaylist']);
    Route::delete('/unsave', [PlaylistController::class, 'unsavePlaylist']);
    Route::get('/check-saved', [PlaylistController::class, 'checkIfPlaylistSaved']);
});

// Report routes
Route::middleware('auth:sanctum')->prefix('reports')->group(function () {
    Route::get('/check-cooldown', [App\Http\Controllers\ReportController::class, 'checkReportCooldown']);
    Route::post('/track', [App\Http\Controllers\ReportController::class, 'reportTrack']);
    Route::get('/user', [App\Http\Controllers\ReportController::class, 'getUserReports']);
    Route::get('/stats', [App\Http\Controllers\ReportController::class, 'getReportStats']);
});

// No duplicate playback routes - they're already defined above
// Route::prefix('playback')->middleware('auth:sanctum')->group(function () {
//     Route::get('/state', [PlaybackController::class, 'getPlaybackState']);
//     Route::post('/state', [PlaybackController::class, 'savePlaybackState']);
//     Route::get('/recently-played', [PlaybackController::class, 'getRecentlyPlayed']);
// });

// Payment routes
Route::prefix('payments')->middleware('auth:sanctum')->group(function () {
    Route::post('/paypal/process', [App\Http\Controllers\Api\PaymentController::class, 'processPayPalPayment']);
    Route::get('/history', [App\Http\Controllers\Api\PaymentController::class, 'getPaymentHistory']);
});

// Subscription routes
Route::prefix('subscriptions')->middleware('auth:sanctum')->group(function () {
    Route::get('/status', [App\Http\Controllers\Api\PaymentController::class, 'getSubscriptionStatus']);
    Route::post('/cancel', [App\Http\Controllers\Api\PaymentController::class, 'cancelSubscription']);
});

// Download routes - only for premium users  
Route::prefix('download')->middleware('auth:sanctum')->group(function () {
    Route::get('/audio', [App\Http\Controllers\Api\DownloadController::class, 'downloadAudio']);
    Route::get('/stream', [App\Http\Controllers\Api\DownloadController::class, 'streamAudio']);
    Route::post('/confirm', [App\Http\Controllers\Api\DownloadController::class, 'confirmDownload']);
    Route::get('/history', [App\Http\Controllers\Api\DownloadController::class, 'getDownloadHistory']);
});

// User status routes
Route::prefix('user-status')->middleware('auth:sanctum')->group(function () {
    Route::get('/premium', [App\Http\Controllers\Api\UserStatusController::class, 'checkPremiumStatus']);
});

// Recommendation routes (authenticated)
Route::middleware('auth:sanctum')->prefix('recommendations')->group(function () {
    Route::get('/for-you', [App\Http\Controllers\Api\RecommendationController::class, 'getRecommendationsForUser']);
    Route::get('/insights', [App\Http\Controllers\Api\RecommendationController::class, 'getRecommendationInsights']);
});

// Test recommendation route (temporary - for development)
Route::get('/test-recommendations', function(Request $request) {
    try {
        $limit = 5;
        
        // Get some tracks as sample recommendations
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
            ->where('tracks.is_published', true)
            ->orderBy('tracks.created_at', 'desc')
            ->limit($limit)
            ->get();

        // Format tracks
        foreach ($tracks as $track) {
            // Get artists for this track
            $artistsData = DB::table('artists')
                ->select('artists.artist_id', 'artists.name')
                ->join('artist_tracks', 'artists.artist_id', '=', 'artist_tracks.artist_id')
                ->where('artist_tracks.track_id', $track->track_id)
                ->get();

            $artists = [];
            $artistNames = [];
            foreach ($artistsData as $artist) {
                $artists[] = [
                    'id' => $artist->artist_id,
                    'name' => $artist->name
                ];
                $artistNames[] = $artist->name;
            }

            $track->artists = $artists;
            $track->artist_name = implode(', ', $artistNames);
            $track->artist = $track->artist_name;
            $track->image = $track->trackimage_url;
            $track->name = $track->title;
            $track->id = $track->track_id;
            $track->type = 'track';
            $track->content_type = 'track';
            $track->is_recommended = true;
            $track->recommendation_reason = 'Test recommendation';
        }

        return response()->json([
            'status' => 'success',
            'data' => $tracks,
            'meta' => [
                'algorithm' => 'test_fallback',
                'message' => 'Test recommendations generated successfully'
            ]
        ]);

    } catch (\Exception $e) {
        return response()->json([
            'status' => 'error',
            'message' => 'Failed to generate test recommendations',
            'error' => $e->getMessage()
        ], 500);
    }
});
