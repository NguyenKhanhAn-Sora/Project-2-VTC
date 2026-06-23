<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class PlaylistContent extends Model
{
    protected $table = 'playlist_content';
    protected $primaryKey = 'id';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $fillable = [
        'id',
        'playlist_id',
        'content_id',
        'position',
        'content_type',
        'added_at'
    ];

    protected $casts = [
        'added_at' => 'datetime'
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($playlistContent) {
            if (empty($playlistContent->id)) {
                $playlistContent->id = (string) Str::uuid();
            }
            if (empty($playlistContent->added_at)) {
                $playlistContent->added_at = now();
            }
        });
    }

    public function playlist()
    {
        return $this->belongsTo(Playlist::class, 'playlist_id', 'playlist_id');
    }

    /**
     * Relationship to Track model (only when content_type is 'track')
     */
    public function track()
    {
        return $this->belongsTo(Track::class, 'content_id', 'track_id')->where('is_published', true);
    }

    /**
     * Relationship to Podcast model (only when content_type is 'podcast')  
     */
    public function podcast()
    {
        return $this->belongsTo(Podcast::class, 'content_id', 'podcast_id')->where('status', 'published');
    }
}