<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\GoogleAuthController;
use App\Http\Controllers\Auth\VerifyEmailController;
use App\Http\Controllers\Auth\EmailVerificationNotificationController;

/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
|
| Here is where you can register web routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "web" middleware group. Make something great!
|
*/

Route::get('/', function () {
    return view('welcome');
});

// Handle Chrome DevTools request - return empty response quickly
Route::get('/.well-known/appspecific/com.chrome.devtools.json', function () {
    return response('', 204)->header('Content-Type', 'application/json');
});

// Handle all other .well-known requests
Route::get('/.well-known/{path?}', function () {
    return response('', 404);
})->where('path', '.*');

// Debug route để kiểm tra users
Route::get('/debug/check-users', function () {
    $allUsers = \App\Models\User::all(['user_id', 'display_name', 'role']);
    $artistsCreators = \App\Models\User::whereIn('role', ['artist', 'creator'])->get(['user_id', 'display_name', 'role']);
    
    return response()->json([
        'all_users_count' => $allUsers->count(),
        'all_users' => $allUsers,
        'artists_creators_count' => $artistsCreators->count(),
        'artists_creators' => $artistsCreators,
        'role_counts' => $allUsers->groupBy('role')->map->count()
    ]);
});

// Google OAuth Routes
Route::get('/auth/google', [GoogleAuthController::class, 'redirectToGoogle']);
Route::get('/auth/google/callback', [GoogleAuthController::class, 'handleGoogleCallback']);

// Email verification routes moved to api.php for proper handling

require __DIR__.'/auth.php';