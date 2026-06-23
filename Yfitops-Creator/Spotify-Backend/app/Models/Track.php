<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Track extends Model
{
    use HasFactory;

    protected $table = 'tracks';
    protected $primaryKey = 'track_id';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = true;
    const CREATED_AT = 'created_at';
    const UPDATED_AT = 'updated_at';

    protected $fillable = [
        'track_id',
        'title',
        'audio_url',
        'trackimage_url',
        'duration',
        'explicit',
        'isrc',
        'is_published',
    ];

    protected static function boot()
    {
        parent::boot();
        static::creating(function ($model) {
            if (empty($model->{$model->getKeyName()})) {
                $model->{$model->getKeyName()} = (string) Str::uuid();
            }
        });
        
        // Add global scope to only show published tracks
        static::addGlobalScope('published', function ($builder) {
            $builder->where('is_published', true);
        });
    }

    /**
     * Get the artists that own the track
     */
    public function artists()
    {
        return $this->belongsToMany(Artist::class, 'artist_tracks', 'track_id', 'artist_id')
            ->withPivot('role')
            ->withTimestamps();
    }

    /**
     * Get the primary artist of the track
     */
    public function primaryArtist()
    {
        return $this->belongsToMany(Artist::class, 'artist_tracks', 'track_id', 'artist_id')
            ->wherePivot('role', 'primary')
            ->withPivot('role');
    }

    /**
     * Get the genres that the track belongs to
     */
    public function genres()
    {
        return $this->belongsToMany(Genre::class, 'track_genres', 'track_id', 'genre_id');
    }

    /**
     * Get recently played records for this track
     */
    public function recentlyPlayed()
    {
        return $this->hasMany(UserRecentlyPlayed::class, 'content_id', 'track_id')
            ->where('content_type', 'track');
    }
}