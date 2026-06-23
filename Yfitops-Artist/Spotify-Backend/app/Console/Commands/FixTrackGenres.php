<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Track;
use App\Models\Genre;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class FixTrackGenres extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'fix:track-genres {track_id? : ID của track cần sửa} {--all : Sửa tất cả tracks}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Sửa chữa liên kết giữa tracks và genres';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        // Kiểm tra cấu trúc bảng track_genres
        $this->info('Kiểm tra cấu trúc bảng track_genres...');
        $tableStructure = DB::select('DESCRIBE track_genres');
        $this->table(['Field', 'Type', 'Null', 'Key', 'Default', 'Extra'], 
            array_map(function($column) {
                return (array)$column;
            }, $tableStructure)
        );
        
        // Kiểm tra số lượng thể loại có sẵn
        $genresCount = Genre::where('type', 'track')->count();
        $this->info("Có {$genresCount} thể loại nhạc trong hệ thống.");
        
        // Chọn track để sửa
        $trackId = $this->argument('track_id');
        $fixAll = $this->option('all');
        
        if ($fixAll) {
            $this->info('Bắt đầu sửa tất cả tracks...');
            $tracks = Track::all();
            $this->info("Tìm thấy {$tracks->count()} tracks cần xử lý.");
            
            $progressBar = $this->output->createProgressBar($tracks->count());
            $progressBar->start();
            
            $successCount = 0;
            $errorCount = 0;
            
            foreach ($tracks as $track) {
                $result = $this->fixTrackGenre($track);
                if ($result['success']) {
                    $successCount++;
                } else {
                    $errorCount++;
                    $this->error($result['message']);
                }
                $progressBar->advance();
            }
            
            $progressBar->finish();
            $this->newLine(2);
            $this->info("Đã sửa thành công {$successCount} tracks, {$errorCount} lỗi.");
        } 
        elseif ($trackId) {
            $track = Track::find($trackId);
            if (!$track) {
                $this->error("Không tìm thấy track với ID: {$trackId}");
                return 1;
            }
            
            $this->info("Bắt đầu sửa track: {$track->title} (ID: {$track->track_id})");
            $result = $this->fixTrackGenre($track);
            
            if ($result['success']) {
                $this->info($result['message']);
                $this->info("Các thể loại đã thêm: " . implode(', ', $result['genres']));
                return 0;
            } else {
                $this->error($result['message']);
                return 1;
            }
        }
        else {
            // Hiển thị danh sách track để chọn
            $tracks = Track::select('track_id', 'title')->get();
            $this->info("Danh sách tracks:");
            
            $tracksData = [];
            foreach ($tracks as $index => $track) {
                $tracksData[] = [$index + 1, $track->track_id, $track->title];
            }
            
            $this->table(['#', 'ID', 'Title'], $tracksData);
            
            $choice = $this->ask('Chọn số thứ tự track cần sửa (0 để thoát)');
            
            if ($choice == 0) {
                $this->info('Đã hủy thao tác.');
                return 0;
            }
            
            if ($choice > 0 && $choice <= count($tracks)) {
                $selectedTrack = $tracks[$choice - 1];
                $this->info("Bắt đầu sửa track: {$selectedTrack->title} (ID: {$selectedTrack->track_id})");
                
                $result = $this->fixTrackGenre(Track::find($selectedTrack->track_id));
                
                if ($result['success']) {
                    $this->info($result['message']);
                    $this->info("Các thể loại đã thêm: " . implode(', ', $result['genres']));
                    return 0;
                } else {
                    $this->error($result['message']);
                    return 1;
                }
            } else {
                $this->error('Lựa chọn không hợp lệ.');
                return 1;
            }
        }
        
        return 0;
    }
    
    /**
     * Sửa thể loại cho một track
     */
    private function fixTrackGenre(Track $track)
    {
        try {
            // Lấy thể loại hiện tại
            $currentGenres = DB::table('track_genres')
                ->where('track_id', $track->track_id)
                ->get();
                
            // Nếu đã có thể loại, không cần sửa
            if ($currentGenres->count() > 0) {
                return [
                    'success' => true,
                    'message' => "Track {$track->title} đã có {$currentGenres->count()} thể loại, không cần sửa.",
                    'genres' => []
                ];
            }
            
            // Lấy danh sách thể loại
            $genres = Genre::where('type', 'track')->inRandomOrder()->limit(3)->get();
            
            if ($genres->isEmpty()) {
                return [
                    'success' => false,
                    'message' => 'Không có thể loại nào trong hệ thống.',
                    'genres' => []
                ];
            }
            
            // Thêm các thể loại cho track
            $addedGenres = [];
            
            foreach ($genres as $genre) {
                // Thêm liên kết vào bảng track_genres
                DB::table('track_genres')->insert([
                    'track_id' => $track->track_id,
                    'genre_id' => $genre->genre_id
                ]);
                
                $addedGenres[] = $genre->name;
            }
            
            return [
                'success' => true,
                'message' => "Đã thêm {$genres->count()} thể loại cho track {$track->title}.",
                'genres' => $addedGenres
            ];
        } catch (\Exception $e) {
            Log::error('Error fixing track genre', [
                'track_id' => $track->track_id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return [
                'success' => false,
                'message' => 'Lỗi: ' . $e->getMessage(),
                'genres' => []
            ];
        }
    }
}
