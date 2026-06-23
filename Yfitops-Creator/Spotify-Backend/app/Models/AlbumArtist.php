<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class AlbumArtist extends Model
{
    protected $table = 'album_artist';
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

        static::creating(function ($album) {
            if (empty($album->id)) {
                $album->id = (string) Str::uuid();
            }
        });
    }

    public function artist()
    {
        return $this->belongsTo(Artist::class, 'artist_id', 'artist_id');
    }    public function tracks()
    {
        return $this->belongsToMany(Track::class, 'album_artist_content', 'album_id', 'track_id')
                    ->withPivot('order')
                    ->orderBy('album_artist_content.order');
    }

    public function content()
    {
        return $this->hasMany(AlbumArtistContent::class, 'album_id', 'id');
    }

    // Get play count for album based on its tracks
    public function getPlayCountAttribute()
    {
        return $this->tracks()
            ->join('user_recently_played', function ($join) {
                $join->on('tracks.track_id', '=', 'user_recently_played.content_id')
                     ->where('user_recently_played.content_type', '=', 'track');
            })
            ->count();
    }

    // Get total duration of album
    public function getTotalDurationAttribute()
    {
        return $this->tracks()->sum('duration');
    }

    // Scope for popular albums based on play count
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
