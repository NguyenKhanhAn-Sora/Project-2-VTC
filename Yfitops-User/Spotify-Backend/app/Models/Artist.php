<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Artist extends Model
{
    use HasFactory;

    protected $table = 'artists';
    protected $primaryKey = 'artist_id';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = true;

    protected $fillable = [
        'artist_id',
        'name',
        'bio',
        'verified',
        'profile_image_url',
        'header_image_url',
        'user_id',
    ];

    protected $casts = [
        'verified' => 'boolean',
    ];

    protected static function boot()
    {
        parent::boot();
        static::creating(function ($model) {
            if (empty($model->{$model->getKeyName()})) {
                $model->{$model->getKeyName()} = (string) Str::uuid();
            }
        });
    }

    /**
     * Get the user that owns the artist profile
     */
    public function user()
    {
        return $this->belongsTo(User::class, 'user_id', 'user_id');
    }

    /**
     * Get all tracks for this artist
     */
    public function tracks()
    {
        return $this->belongsToMany(Track::class, 'artist_tracks', 'artist_id', 'track_id')
            ->withPivot('role')
            ->withTimestamps();
    }

    /**
     * Get primary tracks for this artist
     */
    public function primaryTracks()
    {
        return $this->belongsToMany(Track::class, 'artist_tracks', 'artist_id', 'track_id')
            ->wherePivot('role', 'primary')
            ->withPivot('role');
    }

    /**
     * Get albums for this artist
     */
    public function albums()
    {
        return $this->hasMany(AlbumArtist::class, 'artist_id', 'artist_id');
    }

    /**
     * Get playlists created by this artist
     */
    public function playlists()
    {
        return $this->hasMany(PlaylistArtist::class, 'artist_id', 'artist_id');
    }

    /**
     * Get followers of this artist
     */
    public function followers()
    {
        return $this->belongsToMany(User::class, 'user_follows_artists', 'artist_id', 'user_id')
            ->withPivot('followed_at');
    }
}