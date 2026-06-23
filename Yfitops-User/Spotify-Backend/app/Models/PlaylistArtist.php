<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class PlaylistArtist extends Model
{
    protected $table = 'playlist_artist';
    protected $primaryKey = 'id';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'title',
        'description',
        'image_url',
        'artist_id'
    ];

    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime'
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($playlist) {
            if (empty($playlist->id)) {
                $playlist->id = (string) Str::uuid();
            }
        });
    }

    public function artist()
    {
        return $this->belongsTo(\App\Models\Artist::class, 'artist_id', 'artist_id');
    }

    public function content()
    {
        return $this->hasMany(PlaylistArtistContent::class, 'playlist_id', 'id');
    }

    public function tracks()
    {
        return $this->belongsToMany(Track::class, 'playlist_artist_content', 'playlist_id', 'track_id')
                    ->where('tracks.is_published', true)
                    ->withPivot('order')
                    ->orderBy('playlist_artist_content.order');
    }

    // Get play count for playlist based on its tracks
    public function getPlayCountAttribute()
    {
        return $this->tracks()
            ->join('user_recently_played', function ($join) {
                $join->on('tracks.track_id', '=', 'user_recently_played.content_id')
                     ->where('user_recently_played.content_type', '=', 'track');
            })
            ->count();
    }

    // Get total duration of playlist
    public function getTotalDurationAttribute()
    {
        return $this->tracks()->sum('duration');
    }

    // Scope for popular playlists based on play count
    public function scopePopular($query, $limit = 10)
    {
        return $query->withCount(['tracks as play_count' => function ($query) {
            $query->join('user_recently_played', function ($join) {
                $join->on('tracks.track_id', '=', 'user_recently_played.content_id')
                     ->where('user_recently_played.content_type', '=', 'track');
            });
        }])
        ->orderByDesc('play_count')
        ->limit($limit);
    }
}
