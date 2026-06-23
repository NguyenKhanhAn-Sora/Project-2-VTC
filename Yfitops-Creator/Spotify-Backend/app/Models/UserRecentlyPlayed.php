<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class UserRecentlyPlayed extends Model
{
    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'user_recently_played';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id';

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
        'id',
        'user_id',
        'content_type',
        'content_id',
        'played_at',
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
     * Get user's recently played items with full content details
     *
     * @param string $userId
     * @param int $limit
     * @return array
     */
    public static function getRecentlyPlayedWithContent($userId, $limit = 30)
    {
        $recentlyPlayed = self::where('user_id', $userId)
            ->orderBy('played_at', 'desc')
            ->limit($limit)
            ->get();

        $result = [];
        foreach ($recentlyPlayed as $item) {
            if ($item->content_type === 'track') {
                // Get track details with artist and album info
                $track = DB::table('tracks')
                    ->leftJoin('album_artist_content', 'tracks.track_id', '=', 'album_artist_content.track_id')
                    ->leftJoin('album_artist', 'album_artist_content.album_id', '=', 'album_artist.id')
                    ->leftJoin('artist_tracks', 'tracks.track_id', '=', 'artist_tracks.track_id')
                    ->leftJoin('artists', 'artist_tracks.artist_id', '=', 'artists.artist_id')
                    ->where('tracks.track_id', $item->content_id)
                    ->where('artist_tracks.role', 'primary')
                    ->select(
                        'tracks.*',
                        'album_artist.title as album_title',
                        'album_artist.image_url as album_image_url',
                        'artists.name as artist_name'
                    )
                    ->first();

                if ($track) {
                    $track->type = 'track';
                    $result[] = $track;
                }
            } else if ($item->content_type === 'podcast') {
                // Get podcast details with creator info
                $podcast = DB::table('podcast')
                    ->leftJoin('creator', 'podcast.creator_id', '=', 'creator.creator_id')
                    ->where('podcast.podcast_id', $item->content_id)
                    ->where('podcast.status', 'published')
                    ->select(
                        'podcast.*',
                        'creator.creator_name',
                        'creator.creator_avata_url',
                        'creator.publisher_name'
                    )
                    ->first();

                if ($podcast) {
                    $podcast->type = 'podcast';
                    $result[] = $podcast;
                }
            }
        }

        return $result;
    }

    /**
     * Get user's recently played tracks only for section display
     * Optimized algorithm: 
     * - Only fetch tracks (no podcasts)
     * - Deduplicate by track_id 
     * - Limit to 10 items maximum
     * - Order by most recent play time
     *
     * @param string $userId
     * @param int $limit
     * @return array
     */
    public static function getRecentlyPlayedTracksForSection($userId, $limit = 10)
    {
        // Use optimized single query with GROUP_CONCAT for maximum performance
        $tracks = DB::select("
            SELECT 
                t.track_id,
                t.title,
                t.trackimage_url,
                t.audio_url,
                aa.title as album_title,
                aa.image_url as album_image_url,
                MAX(urp.played_at) as played_at,
                GROUP_CONCAT(
                    DISTINCT CONCAT(a.artist_id, ':', a.name) 
                    ORDER BY 
                        CASE WHEN at.role = 'primary' THEN 0 ELSE 1 END,
                        a.name
                    SEPARATOR '|'
                ) as artists_data,
                GROUP_CONCAT(
                    DISTINCT a.name 
                    ORDER BY 
                        CASE WHEN at.role = 'primary' THEN 0 ELSE 1 END,
                        a.name
                    SEPARATOR ', '
                ) as artist_names,
                MAX(CASE WHEN at.role = 'primary' THEN a.artist_id END) as primary_artist_id
            FROM user_recently_played urp
            JOIN tracks t ON urp.content_id = t.track_id
            LEFT JOIN artist_tracks at ON t.track_id = at.track_id
            LEFT JOIN artists a ON at.artist_id = a.artist_id
            LEFT JOIN album_artist_content aac ON t.track_id = aac.track_id
            LEFT JOIN album_artist aa ON aac.album_id = aa.id
            WHERE urp.user_id = ? 
                AND urp.content_type = 'track'
                AND t.is_published = 1
                AND t.moderation_status = 'approved'
            GROUP BY 
                t.track_id, t.title, t.trackimage_url, t.audio_url,
                aa.title, aa.image_url
            ORDER BY played_at DESC
            LIMIT ?
        ", [$userId, $limit]);

        // Format data for frontend with optimized processing
        $result = [];
        foreach ($tracks as $track) {
            // Parse artists data from GROUP_CONCAT
            $artists = [];
            if ($track->artists_data) {
                $artistsPairs = explode('|', $track->artists_data);
                foreach ($artistsPairs as $pair) {
                    if (strpos($pair, ':') !== false) {
                        [$artistId, $artistName] = explode(':', $pair, 2);
                        $artists[] = [
                            'id' => $artistId,
                            'name' => $artistName
                        ];
                    }
                }
            }

            // Fallback if no artists found
            if (empty($artists)) {
                $artists = [['id' => null, 'name' => 'Unknown Artist']];
            }

            $artistName = $track->artist_names ?: 'Unknown Artist';

            $result[] = [
                'track_id' => $track->track_id,
                'id' => $track->track_id,
                'title' => $track->title,
                'name' => $track->title,
                'trackimage_url' => $track->trackimage_url,
                'image' => $track->trackimage_url ?: 'https://via.placeholder.com/300?text=' . urlencode($track->title),
                'audio_url' => $track->audio_url,
                'artist_name' => $artistName,
                'artist' => $artistName,
                'artist_id' => $track->primary_artist_id,
                'album_title' => $track->album_title,
                'album_image_url' => $track->album_image_url,
                'type' => 'track',
                'content_type' => 'track',
                'played_at' => $track->played_at,
                'artists' => $artists
            ];
        }

        return $result;
    }

    /**
     * Get top artists based on recently played tracks and album/playlist listens
     * Optimized algorithm:
     * - Count plays from user_recently_played for tracks
     * - Count listens from album_artist for albums 
     * - Count listens from playlist_artist for playlists
     * - Combine and rank by total score
     *
     * @param string $userId
     * @param int $limit
     * @return array
     */
    public static function getTopArtistsForUser($userId, $limit = 10)
    {
        // Use single optimized query with UNION and scoring algorithm
        $topArtists = DB::select("
            SELECT 
                a.artist_id,
                a.name,
                a.profile_image_url,
                a.verified,
                SUM(score) as total_score
            FROM (
                -- Score from recently played tracks (weight: 1 per play)
                SELECT 
                    a.artist_id,
                    COUNT(*) as score
                FROM user_recently_played urp
                JOIN tracks t ON urp.content_id = t.track_id
                JOIN artist_tracks at ON t.track_id = at.track_id
                JOIN artists a ON at.artist_id = a.artist_id
                WHERE urp.user_id = ?
                    AND urp.content_type = 'track'
                    AND t.is_published = 1
                    AND t.moderation_status = 'approved'
                GROUP BY a.artist_id
                
                UNION ALL
                
                -- Score from album listens (weight: 5 per listen)
                SELECT 
                    aa.artist_id,
                    (aa.listened * 5) as score
                FROM album_artist aa
                WHERE aa.listened > 0
                
                UNION ALL
                
                -- Score from playlist listens (weight: 3 per listen)
                SELECT 
                    pa.artist_id,
                    (pa.listened * 3) as score
                FROM playlist_artist pa
                WHERE pa.listened > 0
            ) artist_scores
            JOIN artists a ON artist_scores.artist_id = a.artist_id
            GROUP BY a.artist_id, a.name, a.profile_image_url, a.verified
            HAVING total_score > 0
            ORDER BY total_score DESC, a.name ASC
            LIMIT ?
        ", [$userId, $limit]);

        // Format data for frontend
        $result = [];
        foreach ($topArtists as $artist) {
            $result[] = [
                'artist_id' => $artist->artist_id,
                'id' => $artist->artist_id,
                'name' => $artist->name,
                'profile_image_url' => $artist->profile_image_url,
                'image' => $artist->profile_image_url ?: 'https://via.placeholder.com/150?text=' . urlencode($artist->name),
                'verified' => (bool)$artist->verified,
                'total_score' => (int)$artist->total_score,
                'type' => 'artist',
                'content_type' => 'artist'
            ];
        }

        return $result;
    }

    /**
     * Get total count of top artists for a user (for showing "See All" button)
     *
     * @param string $userId
     * @return int
     */
    public static function getTopArtistsCountForUser($userId)
    {
        $count = DB::select("
            SELECT COUNT(DISTINCT a.artist_id) as total_count
            FROM (
                -- Artists from recently played tracks
                SELECT DISTINCT a.artist_id
                FROM user_recently_played urp
                JOIN tracks t ON urp.content_id = t.track_id
                JOIN artist_tracks at ON t.track_id = at.track_id
                JOIN artists a ON at.artist_id = a.artist_id
                WHERE urp.user_id = ?
                    AND urp.content_type = 'track'
                    AND t.is_published = 1
                    AND t.moderation_status = 'approved'
                
                UNION
                
                -- Artists from albums with listens
                SELECT DISTINCT aa.artist_id
                FROM album_artist aa
                WHERE aa.listened > 0
                
                UNION
                
                -- Artists from playlists with listens
                SELECT DISTINCT pa.artist_id
                FROM playlist_artist pa
                WHERE pa.listened > 0
            ) unique_artists
            JOIN artists a ON unique_artists.artist_id = a.artist_id
        ", [$userId]);

        return $count[0]->total_count ?? 0;
    }
}
