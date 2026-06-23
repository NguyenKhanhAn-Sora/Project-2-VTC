<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Playlist extends Model
{
    protected $table = 'playlists';
    protected $primaryKey = 'playlist_id';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'playlist_id',
        'title',
        'description',
        'user_id',
        'is_public',
        'playlist_image_url',
        'favorite',
        'content_type'
    ];

    protected $casts = [
        'is_public' => 'boolean',
        'favorite' => 'boolean',
        'created_at' => 'datetime',
        'updated_at' => 'datetime'
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($playlist) {
            if (empty($playlist->playlist_id)) {
                $playlist->playlist_id = (string) Str::uuid();
            }
        });
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id', 'user_id');
    }

    public function content()
    {
        return $this->hasMany(PlaylistContent::class, 'playlist_id', 'playlist_id');
    }

    public static function createDefaultPlaylistsForUser($userId)
    {
        $existingPlaylists = self::where('user_id', $userId)
            ->whereIn('title', ['Liked Song', 'Your Episodes'])
            ->pluck('title')
            ->toArray();

        $defaultPlaylists = [];

        if (!in_array('Liked Song', $existingPlaylists)) {
            $defaultPlaylists[] = [
                'playlist_id' => (string) Str::uuid(),
                'title' => 'Liked Song',
                'description' => null,
                'user_id' => $userId,
                'is_public' => false,
                'playlist_image_url' => 'https://spotify-lite-storage.s3.ap-southeast-2.amazonaws.com/images/userplaylistimage/Liked+Song.png',
                'favorite' => true,
                'content_type' => 'track',
                'created_at' => now(),
                'updated_at' => now()
            ];
        }

        if (!in_array('Your Episodes', $existingPlaylists)) {
            $defaultPlaylists[] = [
                'playlist_id' => (string) Str::uuid(),
                'title' => 'Your Episodes',
                'description' => null,
                'user_id' => $userId,
                'is_public' => false,
                'playlist_image_url' => 'https://spotify-lite-storage.s3.ap-southeast-2.amazonaws.com/images/userplaylistimage/favorite+podcast.png',
                'favorite' => true,
                'content_type' => 'podcast',
                'created_at' => now(),
                'updated_at' => now()
            ];
        }

        if (!empty($defaultPlaylists)) {
            self::insert($defaultPlaylists);
        }

        return self::where('user_id', $userId)->get();
    }
}