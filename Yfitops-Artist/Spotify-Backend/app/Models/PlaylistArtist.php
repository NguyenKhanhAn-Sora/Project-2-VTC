<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class PlaylistArtist extends Model
{
    use HasFactory;

    protected $table = 'playlist_artist';
    protected $primaryKey = 'id';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'title',
        'description',
        'image_url',
        'artist_id'
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($model) {
            if (!$model->id) {
                $model->id = (string) Str::uuid();
            }
        });
    }

    public function artist()
    {
        return $this->belongsTo(Artist::class, 'artist_id', 'artist_id');
    }

    public function tracks()
    {
        return $this->belongsToMany(Track::class, 'playlist_artist_content', 'playlist_id', 'track_id')
                    ->withPivot('order')
                    ->orderBy('order');
    }
} 