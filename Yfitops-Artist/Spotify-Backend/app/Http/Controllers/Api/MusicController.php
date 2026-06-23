<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Track;
use App\Models\Artist;
use App\Models\ContentApproval;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class MusicController extends Controller
{
    /**
     * Lấy danh sách tất cả bài hát
     */
    public function getSongs(Request $request)
    {
        try {
            // Lấy chỉ những tracks đã được approved và published
            $tracks = Track::with(['artists' => function($query) {
                $query->select('artists.artist_id', 'artists.name', 'artists.profile_image_url', 'artist_tracks.role');
            }])
            ->approved()
            ->get();
            
            // Định dạng lại dữ liệu
            $formattedTracks = $tracks->map(function($track) {
                // Lấy nghệ sĩ chính
                $primaryArtist = $track->artists->where('pivot.role', 'primary')->first();
                // Lấy nghệ sĩ tham gia
                $featuredArtists = $track->artists->where('pivot.role', 'featured')->values();
                
                return [
                    'id' => $track->track_id,
                    'title' => $track->title,
                    'audio_url' => $track->audio_url,
                    'duration' => $track->duration,
                    'artistId' => $primaryArtist ? $primaryArtist->artist_id : null,
                    'artistName' => $primaryArtist ? $primaryArtist->name : 'Unknown Artist',
                    'artistImage' => $primaryArtist ? $primaryArtist->profile_image_url : null,
                    'featuredArtists' => $featuredArtists->map(function($artist) {
                        return [
                            'artist_id' => $artist->artist_id,
                            'name' => $artist->name,
                            'role' => $artist->pivot->role
                        ];
                    }),
                    'isrc' => $track->isrc,
                    'explicit' => $track->explicit,
                    'created_at' => $track->created_at,
                    'firstAdded' => $track->created_at->format('d M Y')
                ];
            });
            
            return response()->json($formattedTracks);
        } catch (\Exception $e) {
            Log::error('Error getting songs: ' . $e->getMessage());
            return response()->json(['error' => 'Lỗi khi lấy danh sách bài hát: ' . $e->getMessage()], 500);
        }
    }
    
    /**
     * Lấy thông tin chi tiết của một bài hát
     */
    public function getSongDetails($id)
    {
        try {
            $track = Track::with(['artists', 'album'])->find($id);
            
            if (!$track || !$track->isApproved()) {
                return response()->json(['error' => 'Bài hát không tồn tại hoặc chưa được phê duyệt'], 404);
            }
            
            // Định dạng dữ liệu
            $trackDetails = [
                'id' => $track->track_id,
                'title' => $track->title,
                'audio_url' => $track->audio_url,
                'duration' => $track->duration,
                'artists' => $track->artists->map(function($artist) {
                    return [
                        'id' => $artist->artist_id,
                        'name' => $artist->name,
                        'image' => $artist->profile_image_url,
                        'role' => $artist->pivot->role
                    ];
                }),
                'album' => $track->album ? [
                    'id' => $track->album->album_id,
                    'title' => $track->album->title,
                    'image' => $track->album->album_image_url,
                    'release_date' => $track->album->release_date
                ] : null,
                'isrc' => $track->isrc,
                'explicit' => $track->explicit,
                'created_at' => $track->created_at,
                'updated_at' => $track->updated_at
            ];
            
            return response()->json($trackDetails);
        } catch (\Exception $e) {
            Log::error('Error getting song details: ' . $e->getMessage());
            return response()->json(['error' => 'Lỗi khi lấy thông tin bài hát: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Lấy danh sách nghệ sĩ cùng với một bài hát tiêu biểu
     */
    public function getArtistTracks()
    {
        try {
            // Lấy danh sách nghệ sĩ
            $artists = Artist::orderBy('name')->get();
            
            $formattedArtists = [];
            
            foreach ($artists as $artist) {
                // Lấy một bài hát đã được approve của nghệ sĩ
                $track = Track::whereHas('artists', function($query) use ($artist) {
                    $query->where('artists.artist_id', $artist->artist_id);
                })
                ->approved()
                ->first();
                
                if ($track) {
                    $formattedArtists[] = [
                        'id' => $artist->artist_id,
                        'name' => $artist->name,
                        'image' => $artist->profile_image_url,
                        'videoId' => '',
                        'episodeUrl' => '',
                        'preview_url' => $track->audio_url,
                        'trackName' => $track->title,
                        'description' => "Bài hát của " . $artist->name,
                        'duration' => $track->duration,
                        'releaseDate' => $track->created_at ? $track->created_at->format('Y-m-d') : date('Y-m-d')
                    ];
                }
            }
            
            return response()->json($formattedArtists);
            
        } catch (\Exception $e) {
            Log::error('Lỗi khi lấy thông tin nghệ sĩ: ' . $e->getMessage());
            return response()->json([], 500);
        }
    }

    /**
     * Tìm kiếm nghệ sĩ và bài hát 
     */
    public function searchContent(Request $request)
    {
        $query = $request->input('query');
        
        if (empty($query)) {
            return response()->json([]);
        }
        
        try {
            // Tìm kiếm bài hát có title chứa query
            $tracks = Track::with(['artists' => function($query) {
                $query->select('artists.artist_id', 'artists.name', 'artists.profile_image_url');
            }])
            ->where('title', 'like', "%{$query}%")
            ->approved()
            ->get();
            
            // Tìm kiếm nghệ sĩ có tên chứa query
            $artistTracks = Track::whereHas('artists', function($q) use ($query) {
                $q->where('name', 'like', "%{$query}%");
            })
            ->with(['artists' => function($q) use ($query) {
                $q->where('name', 'like', "%{$query}%")
                  ->select('artists.artist_id', 'artists.name', 'artists.profile_image_url');
            }])
            ->approved()
            ->get();
            
            // Kết hợp kết quả
            $mergedTracks = $tracks->merge($artistTracks)->unique('track_id');
            
            $results = [];
            
            foreach ($mergedTracks as $track) {
                $artist = $track->artists->first();
                
                $results[] = [
                    'id' => $track->track_id,
                    'name' => $artist ? $artist->name : 'Unknown Artist',
                    'image' => $artist ? $artist->profile_image_url : null,
                    'trackName' => $track->title,
                    'preview_url' => $track->audio_url,
                    'external_url' => '',
                    'duration' => $track->duration,
                    'release_date' => $track->created_at ? $track->created_at->format('Y-m-d') : date('Y-m-d')
                ];
            }
            
            return response()->json($results);
            
        } catch (\Exception $e) {
            Log::error('Lỗi khi tìm kiếm: ' . $e->getMessage());
            return response()->json([], 500);
        }
    }
}
