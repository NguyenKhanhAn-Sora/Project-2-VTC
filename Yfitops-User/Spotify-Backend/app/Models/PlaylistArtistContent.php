<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PlaylistArtistContent extends Model
{
    protected $table = 'playlist_artist_content';
    public $timestamps = false;
    public $incrementing = false;

    protected $fillable = [
        'playlist_id',
        'track_id',
        'order'
    ];

    public function playlist()
    {
        return $this->belongsTo(PlaylistArtist::class, 'playlist_id', 'id');
    }

    public function track()
    {
        return $this->belongsTo(Track::class, 'track_id', 'track_id')->where('is_published', true);
    }
}
