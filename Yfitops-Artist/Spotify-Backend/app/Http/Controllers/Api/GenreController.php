<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Genre;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;

class GenreController extends Controller
{
    /**
     * Lấy danh sách tất cả thể loại nhạc
     */
    public function index()
    {
        try {
            $genres = Genre::where('type', 'track')->get();
            
            Log::info('Retrieved genres', [
                'count' => $genres->count()
            ]);
            
            return response()->json([
                'status' => 'success',
                'genres' => $genres
            ]);
        } catch (\Exception $e) {
            Log::error('Error fetching genres', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'status' => 'error',
                'message' => 'Không thể lấy danh sách thể loại nhạc: ' . $e->getMessage()
            ], 500);
        }
    }
    
    /**
     * Lấy danh sách thể loại của một bài hát
     */
    public function getTrackGenres($trackId)
    {
        try {
            $genres = DB::table('track_genres')
                ->join('genres', 'track_genres.genre_id', '=', 'genres.genre_id')
                ->where('track_genres.track_id', $trackId)
                ->select('genres.*')
                ->get();
            
            Log::info('Retrieved genres for track', [
                'track_id' => $trackId,
                'genres_count' => $genres->count()
            ]);
            
            return response()->json([
                'status' => 'success',
                'track_id' => $trackId,
                'genres' => $genres
            ]);
        } catch (\Exception $e) {
            Log::error('Error fetching track genres', [
                'track_id' => $trackId,
                'error' => $e->getMessage()
            ]);
            
            return response()->json([
                'status' => 'error',
                'message' => 'Không thể lấy thể loại của bài hát: ' . $e->getMessage()
            ], 500);
        }
    }
    
    /**
     * Debug endpoint để kiểm tra bảng track_genres
     */
    public function debugTrackGenres()
    {
        try {
            $trackGenres = DB::table('track_genres')
                ->join('tracks', 'track_genres.track_id', '=', 'tracks.track_id')
                ->join('genres', 'track_genres.genre_id', '=', 'genres.genre_id')
                ->select('tracks.track_id', 'tracks.title', 'genres.genre_id', 'genres.name')
                ->get();
            
            // Thống kê số lượng theo track_id
            $trackCounts = DB::table('track_genres')
                ->select('track_id', DB::raw('count(*) as genres_count'))
                ->groupBy('track_id')
                ->get();
            
            return response()->json([
                'status' => 'success',
                'total_associations' => count($trackGenres),
                'tracks_with_genres' => count($trackCounts),
                'track_genres' => $trackGenres,
                'tracks_summary' => $trackCounts
            ]);
        } catch (\Exception $e) {
            Log::error('Error in debug track genres', [
                'error' => $e->getMessage()
            ]);
            
            return response()->json([
                'status' => 'error',
                'message' => 'Lỗi khi debug track_genres: ' . $e->getMessage()
            ], 500);
        }
    }
    
    /**
     * Endpoint để kiểm tra và tự động thêm genres mặc định nếu bảng trống
     */
    public function checkAndSeedGenres()
    {
        try {
            $count = Genre::count();
            
            if ($count === 0) {
                // Nếu chưa có genres, tạo mới các genre mặc định
                $genres = [
                    'Pop', 'Rock', 'Hip Hop', 'R&B', 'Electronic', 'Jazz', 'Classical', 'Country', 
                    'Folk', 'Latin', 'Metal', 'Reggae', 'Blues', 'Indie', 'Soul', 'Funk', 'Disco',
                    'Dance', 'Punk', 'Alternative', 'K-Pop', 'J-Pop', 'Rap', 'Acoustic', 'EDM'
                ];
                
                $createdGenres = [];
                
                foreach ($genres as $genreName) {
                    $genre = Genre::create([
                        'genre_id' => \Illuminate\Support\Str::uuid(),
                        'name' => $genreName,
                        'type' => 'track',
                    ]);
                    
                    $createdGenres[] = [
                        'id' => $genre->genre_id,
                        'name' => $genre->name
                    ];
                }
                
                Log::info('Created default genres', [
                    'count' => count($createdGenres)
                ]);
                
                return response()->json([
                    'status' => 'success',
                    'message' => 'Đã tạo mới ' . count($createdGenres) . ' thể loại mặc định',
                    'genres' => $createdGenres
                ]);
            }
            
            // Nếu đã có genres, trả về danh sách
            $existingGenres = Genre::where('type', 'track')->get();
            
            return response()->json([
                'status' => 'success',
                'message' => 'Đã có ' . $count . ' thể loại trong cơ sở dữ liệu',
                'genres' => $existingGenres
            ]);
            
        } catch (\Exception $e) {
            Log::error('Error checking and seeding genres', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'status' => 'error',
                'message' => 'Lỗi khi kiểm tra và tạo thể loại: ' . $e->getMessage()
            ], 500);
        }
    }
    
    /**
     * Thêm thể loại cho một bài hát (endpoint riêng biệt)
     */
    public function addGenresToTrack(Request $request, $trackId)
    {
        try {
            // Kiểm tra xem track có tồn tại không
            $track = DB::table('tracks')->where('track_id', $trackId)->first();
            if (!$track) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Không tìm thấy bài hát'
                ], 404);
            }
            
            // Validate dữ liệu
            $request->validate([
                'genres' => 'required'
            ]);
            
            // Xử lý nhiều định dạng dữ liệu khác nhau
            $genres = [];
            
            Log::info('Adding genres to track - RAW DATA', [
                'track_id' => $trackId,
                'genres_raw' => $request->genres,
                'genres_type' => gettype($request->genres)
            ]);
            
            // Nếu là chuỗi JSON, parse thành mảng
            if (is_string($request->genres) && (strpos($request->genres, '[') === 0 || strpos($request->genres, '{') === 0)) {
                try {
                    $decodedGenres = json_decode($request->genres, true);
                    if (json_last_error() === JSON_ERROR_NONE && is_array($decodedGenres)) {
                        $genres = $decodedGenres;
                        Log::info('Parsed genres from JSON string', ['genres' => $genres]);
                    }
                } catch (\Exception $e) {
                    Log::error('Failed to parse genres JSON', ['error' => $e->getMessage()]);
                }
            } 
            // Nếu là mảng
            elseif (is_array($request->genres)) {
                $genres = $request->genres;
                Log::info('Genres is already an array', ['genres' => $genres]);
            }
            // Nếu là một giá trị đơn
            elseif (!empty($request->genres)) {
                $genres = [$request->genres];
                Log::info('Converted single genre to array', ['genres' => $genres]);
            }
            
            if (empty($genres)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Không có dữ liệu thể loại hợp lệ'
                ], 400);
            }
            
            $insertedCount = 0;
            $errors = [];
            
            DB::beginTransaction();
            
            try {
                // Xóa các liên kết hiện có nếu được yêu cầu
                if ($request->input('replace', false)) {
                    DB::table('track_genres')->where('track_id', $trackId)->delete();
                    Log::info('Removed existing genres for track', ['track_id' => $trackId]);
                }
                
                // Thêm các thể loại mới
                foreach ($genres as $genreId) {
                    // Kiểm tra genre có tồn tại không
                    $genre = Genre::find($genreId);
                    if ($genre) {
                        try {
                            // Kiểm tra xem liên kết đã tồn tại chưa
                            $exists = DB::table('track_genres')
                                ->where('track_id', $trackId)
                                ->where('genre_id', $genreId)
                                ->exists();
                                
                            if (!$exists) {
                                DB::table('track_genres')->insert([
                                    'track_id' => $trackId,
                                    'genre_id' => $genreId
                                ]);
                                $insertedCount++;
                                
                                Log::info('Added genre to track', [
                                    'track_id' => $trackId,
                                    'genre_id' => $genreId,
                                    'genre_name' => $genre->name
                                ]);
                            } else {
                                Log::info('Genre already associated with track', [
                                    'track_id' => $trackId,
                                    'genre_id' => $genreId
                                ]);
                            }
                        } catch (\Exception $e) {
                            $errors[] = [
                                'genre_id' => $genreId,
                                'message' => $e->getMessage()
                            ];
                            Log::error('Error adding genre to track', [
                                'track_id' => $trackId,
                                'genre_id' => $genreId,
                                'error' => $e->getMessage()
                            ]);
                        }
                    } else {
                        $errors[] = [
                            'genre_id' => $genreId,
                            'message' => 'Thể loại không tồn tại'
                        ];
                        Log::warning('Genre not found', ['genre_id' => $genreId]);
                    }
                }
                
                DB::commit();
                
                // Lấy danh sách thể loại hiện tại của track
                $currentGenres = DB::table('track_genres')
                    ->join('genres', 'track_genres.genre_id', '=', 'genres.genre_id')
                    ->where('track_genres.track_id', $trackId)
                    ->select('genres.*')
                    ->get();
                
                return response()->json([
                    'status' => 'success',
                    'message' => 'Đã thêm ' . $insertedCount . ' thể loại vào bài hát',
                    'track_id' => $trackId,
                    'errors' => $errors,
                    'current_genres' => $currentGenres
                ]);
                
            } catch (\Exception $e) {
                DB::rollBack();
                throw $e;
            }
        } catch (\Exception $e) {
            Log::error('Error adding genres to track', [
                'track_id' => $trackId,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'status' => 'error',
                'message' => 'Không thể thêm thể loại cho bài hát: ' . $e->getMessage()
            ], 500);
        }
    }
} 