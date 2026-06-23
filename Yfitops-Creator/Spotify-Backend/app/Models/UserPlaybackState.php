<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class UserPlaybackState extends Model
{
    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'user_playback_state';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'user_id';

    /**
     * The "type" of the primary key ID.
     *
     * @var string
     */
    protected $keyType = 'string';

    /**
     * Indicates if the IDs are auto-incrementing.
     *
     * @var bool
     */
    public $incrementing = false;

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
        'user_id',
        'current_content_id',
        'content_type',
        'current_position_ms',
        'repeat_mode',
        'shuffle_mode',
        'is_playing',
        'volume_percent',
        'updated_at',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array
     */
    protected $casts = [
        'current_position_ms' => 'integer',
        'is_playing' => 'boolean',
        'shuffle_mode' => 'boolean',
        'volume_percent' => 'integer',
        'updated_at' => 'datetime',
    ];

    /**
     * Get or create a user's playback state
     *
     * @param string $userId
     * @return UserPlaybackState
     */
    public static function getOrCreate($userId)
    {
        $state = self::where('user_id', $userId)->first();
        
        if (!$state) {
            $state = self::create([
                'user_id' => $userId,
                'content_type' => 'track',
                'current_position_ms' => 0,
                'repeat_mode' => 'off',
                'shuffle_mode' => false,
                'is_playing' => false,
                'volume_percent' => 100,
                'updated_at' => now(),
            ]);
        }
        
        return $state;
    }

    /**
     * Get the current track or podcast details
     *
     * @return object|null
     */
    public function getCurrentContent()
    {
        if (!$this->current_content_id) {
            return null;
        }
        
        if ($this->content_type === 'track') {
            $track = DB::table('tracks')
                ->select(
                    'tracks.*',
                    'album_artist.title as album_title',
                    'album_artist.image_url as album_image_url'
                )
                ->leftJoin('album_artist_content', 'tracks.track_id', '=', 'album_artist_content.track_id')
                ->leftJoin('album_artist', 'album_artist_content.album_id', '=', 'album_artist.id')
                ->where('tracks.track_id', $this->current_content_id)
                ->where('tracks.is_published', true)
                ->first();
                
            if (!$track) {
                return null;
            }
            
            // Get artists for the track
            $artists = DB::table('artist_tracks')
                ->join('artists', 'artist_tracks.artist_id', '=', 'artists.artist_id')
                ->where('artist_tracks.track_id', $track->track_id)
                ->select('artists.artist_id', 'artists.name')
                ->get();
            
            $track->artists = $artists;
            $track->contentType = 'track';
            return $track;
        } else { // podcast
            $podcast = DB::table('podcast')
                ->join('creator', 'podcast.creator_id', '=', 'creator.creator_id')
                ->where('podcast.podcast_id', $this->current_content_id)
                ->where('podcast.status', 'published')
                ->select(
                    'podcast.*',
                    'creator.creator_name',
                    'creator.publisher_name'
                )
                ->first();
                
            if (!$podcast) {
                return null;
            }
            
            $podcast->contentType = 'podcast';
            return $podcast;
        }
    }

    /**
     * Convert repeat_mode to integer (0=off, 1=playlist, 2=track)
     *
     * @return int
     */
    public function getRepeatModeIntAttribute()
    {
        return $this->repeat_mode === 'off' ? 0 : ($this->repeat_mode === 'playlist' ? 1 : 2);
    }
}
