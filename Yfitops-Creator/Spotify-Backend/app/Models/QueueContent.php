<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class QueueContent extends Model
{
    use HasFactory;
    
    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'queue_content';

    /**
     * Indicates if the model's ID is auto-incrementing.
     *
     * @var bool
     */
    public $incrementing = false;

    /**
     * The data type of the auto-incrementing ID.
     *
     * @var string
     */
    protected $keyType = 'string';

    /**
     * Indicates if the model should be timestamped.
     *
     * @var bool
     */
    public $timestamps = false;

    /**
     * The attributes that are mass assignable.
     *
     * @var array
     */
    protected $fillable = [
        'id',
        'queue_id',
        'content_type',
        'content_id',
        'original_order',
        'shuffle_order',
        'created_at',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array
     */
    protected $casts = [
        'created_at' => 'datetime',
    ];

    /**
     * Get the queue that owns this content item.
     */
    public function queue()
    {
        return $this->belongsTo(UserQueue::class, 'queue_id');
    }
    
    /**
     * Get the track content if the content type is 'track'.
     */
    public function track()
    {
        if ($this->content_type === 'track') {
            return $this->belongsTo(Track::class, 'content_id')->where('is_published', true);
        }
        return null;
    }
    
    /**
     * Get the podcast content if the content type is 'podcast'.
     */
    public function podcast()
    {
        if ($this->content_type === 'podcast') {
            return $this->belongsTo(Podcast::class, 'content_id');
        }
        return null;
    }
}
