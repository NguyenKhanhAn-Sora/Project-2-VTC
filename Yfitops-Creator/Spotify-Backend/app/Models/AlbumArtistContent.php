<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AlbumArtistContent extends Model
{
    protected $table = 'album_artist_content';
    public $timestamps = false;
    public $incrementing = false;

    protected $fillable = [
        'album_id',
        'track_id',
        'order'
    ];

    public function album()
    {
        return $this->belongsTo(AlbumArtist::class, 'album_id', 'id');
    }

    public function track()
    {
        return $this->belongsTo(Track::class, 'track_id', 'track_id');
    }
}
