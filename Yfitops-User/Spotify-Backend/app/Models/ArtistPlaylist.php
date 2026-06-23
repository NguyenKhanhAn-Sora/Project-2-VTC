<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class ArtistPlaylist extends Model
{
    use HasFactory;

    protected $table = 'playlist_artist';
    protected $primaryKey = 'playlist_id';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = true;

    protected $fillable = [
        'playlist_id',
        'artist_id',
        'title',
        'description',
        'playlist_image_url',
        'is_public',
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
     * Get the artist that owns the playlist
     */
    public function artist()
    {
        return $this->belongsTo(Artist::class, 'artist_id', 'artist_id');
    }

    /**
     * Get the tracks in this playlist
     */
    public function tracks()
    {
        return $this->belongsToMany(Track::class, 'playlist_artist_content', 'playlist_id', 'track_id');
    }
}
