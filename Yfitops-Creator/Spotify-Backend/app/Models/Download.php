<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Download extends Model
{
    protected $fillable = [
        'user_id',
        'content_id', 
        'content_type',
        'path',
        'status',
        'download_token',
        'file_size',
        'original_filename',
        'safe_filename'
    ];

    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    public $timestamps = true;

    // Relationships
    public function user()
    {
        return $this->belongsTo(User::class, 'user_id', 'user_id');
    }

    public function track()
    {
        return $this->belongsTo(Track::class, 'content_id', 'track_id');
    }

    public function podcast()
    {
        return $this->belongsTo(Podcast::class, 'content_id', 'podcast_id');
    }

    // Generate unique download token
    public static function generateDownloadToken()
    {
        return Str::uuid()->toString();
    }

    // Get content details
    public function getContentAttribute()
    {
        if ($this->content_type === 'track') {
            return $this->track;
        } elseif ($this->content_type === 'podcast') {
            return $this->podcast;
        }
        return null;
    }
}
