<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RecentlyPlayed extends Model
{
    use HasFactory;

    protected $table = 'user_recently_played';
    public $timestamps = false;

    protected $fillable = [
        'user_id',
        'content_id',
        'content_type',
        'played_at',
    ];

    protected $casts = [
        'played_at' => 'datetime',
    ];

    /**
     * Get the user that played the content
     */
    public function user()
    {
        return $this->belongsTo(User::class, 'user_id', 'user_id');
    }

    /**
     * Get the track (when content_type is 'track')
     */    public function track()
    {
        return $this->belongsTo(Track::class, 'content_id', 'track_id')
                    ->where('content_type', 'track')
                    ->where('tracks.is_published', true);
    }

    /**
     * Get the podcast (when content_type is 'podcast')
     */
    public function podcast()
    {
        return $this->belongsTo(Podcast::class, 'content_id', 'podcast_id')
            ->where('content_type', 'podcast');
    }
}
