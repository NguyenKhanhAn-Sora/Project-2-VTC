<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Podcast extends Model
{
    use HasFactory;

    // Constants for status
    const STATUS_PUBLISHED = 'published';
    const STATUS_DRAFT = 'draft';
    const STATUS_BANNED = 'banned';

    protected $table = 'podcast';
    protected $primaryKey = 'podcast_id';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $fillable = [
        'podcast_id',
        'creator_id',
        'title',
        'podcast_image_url',
        'publisher_name',
        'description',
        'duration',
        'release_date',
        'audio_url',
        'explicit',
        'genre_id',
        'status',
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

    public function creator()
    {
        return $this->belongsTo(Creator::class, 'creator_id');
    }

    public function genre()
    {
        return $this->belongsTo(Genre::class, 'genre_id');
    }

    // Scope to get only published podcasts
    public function scopePublished($query)
    {
        return $query->where('status', self::STATUS_PUBLISHED);
    }

    // Scope to get published podcasts (alternative method)
    public function scopeOnlyPublished($query)
    {
        return $query->where('status', self::STATUS_PUBLISHED);
    }
}
