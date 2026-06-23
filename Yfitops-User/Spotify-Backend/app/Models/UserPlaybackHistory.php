<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class UserPlaybackHistory extends Model
{
    use HasFactory;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'user_playback_history';

    /**
     * The primary key associated with the table.
     *
     * @var string
     */
    protected $primaryKey = 'id';

    /**
     * The "type" of the auto-incrementing ID.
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
     * The attributes that should be cast to native types.
     *
     * @var array
     */
    protected $casts = [
        'played_at' => 'datetime',
    ];

    /**
     * The attributes that are mass assignable.
     *
     * @var array
     */
    protected $fillable = [
        'user_id',
        'content_type',
        'content_id',
        'played_at',
        'position_in_session',
        'session_id',
    ];
    
    /**
     * Boot function from Laravel.
     */
    protected static function boot()
    {
        parent::boot();

        static::creating(function ($model) {
            if (!$model->id) {
                $model->id = Str::uuid()->toString();
            }
        });
    }

    /**
     * Get user's playback history for previous track functionality
     * This includes ALL tracks played, not just those with 30+ seconds
     * Optimized version with bulk queries to prevent timeout
     *
     * @param string $userId
     * @param int $limit
     * @return array
     */
    public static function getPlaybackHistoryWithContent($userId, $limit = 50)
    {
        $history = self::where('user_id', $userId)
            ->orderBy('played_at', 'desc')
            ->limit($limit)
            ->get();

        if ($history->isEmpty()) {
            return [];
        }

        // Separate track and podcast IDs for bulk queries
        $trackIds = [];
        $podcastIds = [];
        $historyMap = [];

        foreach ($history as $item) {
            $historyMap[$item->content_type . '_' . $item->content_id] = $item;
            if ($item->content_type === 'track') {
                $trackIds[] = $item->content_id;
            } else if ($item->content_type === 'podcast') {
                $podcastIds[] = $item->content_id;
            }
        }

        $result = [];

        // Bulk query for tracks with optimized joins
        if (!empty($trackIds)) {
            $tracks = DB::table('tracks')
                ->leftJoin('album_artist_content', 'tracks.track_id', '=', 'album_artist_content.track_id')
                ->leftJoin('album_artist', 'album_artist_content.album_id', '=', 'album_artist.id')
                ->leftJoin('artist_tracks', function($join) {
                    $join->on('tracks.track_id', '=', 'artist_tracks.track_id')
                         ->where('artist_tracks.role', '=', 'primary');
                })
                ->leftJoin('artists', 'artist_tracks.artist_id', '=', 'artists.artist_id')
                ->whereIn('tracks.track_id', $trackIds)
                ->where('tracks.is_published', true)
                ->select(
                    'tracks.*',
                    'album_artist.title as album_title',
                    'album_artist.image_url as album_image_url',
                    'artists.name as artist_name'
                )
                ->get();

            foreach ($tracks as $track) {
                $historyItem = $historyMap['track_' . $track->track_id];
                $track->content_type = 'track';
                $track->played_at = $historyItem->played_at;
                $result[] = $track;
            }
        }

        // Bulk query for podcasts
        if (!empty($podcastIds)) {
            $podcasts = DB::table('podcast')
                ->leftJoin('creator', 'podcast.creator_id', '=', 'creator.creator_id')
                ->whereIn('podcast.podcast_id', $podcastIds)
                ->where('podcast.status', 'published')
                ->select(
                    'podcast.*',
                    'creator.creator_name',
                    'creator.creator_avata_url',
                    'creator.publisher_name'
                )
                ->get();

            foreach ($podcasts as $podcast) {
                $historyItem = $historyMap['podcast_' . $podcast->podcast_id];
                $podcast->content_type = 'podcast';
                $podcast->played_at = $historyItem->played_at;
                $result[] = $podcast;
            }
        }

        // Sort by played_at to maintain chronological order
        usort($result, function($a, $b) {
            return strtotime($b->played_at) - strtotime($a->played_at);
        });

        return $result;
    }

    /**
     * Add a track to playback history immediately when it starts playing
     * This is for the comprehensive history used by previous track functionality
     *
     * @param string $userId
     * @param string $contentType
     * @param string $contentId
     * @param string|null $sessionId
     * @return void
     */
    public static function addToHistory($userId, $contentType, $contentId, $sessionId = null)
    {
        // Check if this exact content was already added in the last 10 seconds to prevent duplicates
        $recentEntry = self::where('user_id', $userId)
            ->where('content_type', $contentType)
            ->where('content_id', $contentId)
            ->where('played_at', '>', now()->subSeconds(10))
            ->first();

        if ($recentEntry) {
            return; // Skip duplicate entry
        }

        // Get the current position in session
        $positionInSession = 1;
        if ($sessionId) {
            $lastPosition = self::where('user_id', $userId)
                ->where('session_id', $sessionId)
                ->max('position_in_session');
            $positionInSession = $lastPosition ? $lastPosition + 1 : 1;
        }

        self::create([
            'user_id' => $userId,
            'content_type' => $contentType,
            'content_id' => $contentId,
            'played_at' => now(),
            'position_in_session' => $positionInSession,
            'session_id' => $sessionId
        ]);
    }
}
