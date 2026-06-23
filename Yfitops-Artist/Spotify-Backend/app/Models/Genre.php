<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Genre extends Model
{
    use HasFactory;

    protected $table = 'genres';
    protected $primaryKey = 'genre_id';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;
    const CREATED_AT = 'created_at';

    protected $fillable = [
        'genre_id',
        'name',
        'genre_image_url',
        'type',
    ];

    /**
     * Bootstrap the model and its traits.
     */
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
     * Lấy các track thuộc thể loại này
     */
    public function tracks()
    {
        return $this->belongsToMany(Track::class, 'track_genres', 'genre_id', 'track_id');
    }

    /**
     * Lấy các podcast thuộc thể loại này
     */
    public function podcasts()
    {
        return $this->belongsToMany(Podcast::class, 'content_genres', 'genre_id', 'content_id')
                    ->where('content_genres.type', 'podcast');
    }
} 