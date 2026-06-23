<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use App\Models\Genre;

class ManageGenres extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'genres:manage 
                            {action : Action to perform (list, add, remove, seed)}
                            {name? : Genre name (required for add/remove)}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Manage music genres in the database';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $action = $this->argument('action');
        $name = $this->argument('name');

        switch ($action) {
            case 'list':
                $this->listGenres();
                break;
            case 'add':
                if (!$name) {
                    $this->error('Genre name is required for add action');
                    return 1;
                }
                $this->addGenre($name);
                break;
            case 'remove':
                if (!$name) {
                    $this->error('Genre name is required for remove action');
                    return 1;
                }
                $this->removeGenre($name);
                break;
            case 'seed':
                $this->seedAllGenres();
                break;
            default:
                $this->error('Invalid action. Use: list, add, remove, seed');
                return 1;
        }

        return 0;
    }

    private function listGenres()
    {
        $genres = DB::table('genres')
            ->where('type', 'track')
            ->orderBy('name')
            ->get();

        $this->info('📀 Danh sách thể loại nhạc hiện có:');
        $this->info('');

        $headers = ['ID', 'Tên thể loại', 'Ngày tạo'];
        $rows = [];

        foreach ($genres as $genre) {
            $rows[] = [
                substr($genre->genre_id, 0, 8) . '...',
                $genre->name,
                $genre->created_at
            ];
        }

        $this->table($headers, $rows);
        $this->info("Tổng cộng: {$genres->count()} thể loại");
    }

    private function addGenre($name)
    {
        // Kiểm tra xem genre đã tồn tại chưa
        $existingGenre = DB::table('genres')
            ->where('name', $name)
            ->where('type', 'track')
            ->first();

        if ($existingGenre) {
            $this->warn("Thể loại '{$name}' đã tồn tại!");
            return;
        }

        // Thêm genre mới
        DB::table('genres')->insert([
            'genre_id' => Str::uuid(),
            'name' => $name,
            'type' => 'track',
            'created_at' => now()
        ]);

        $this->info("✅ Đã thêm thể loại '{$name}' thành công!");
    }

    private function removeGenre($name)
    {
        // Kiểm tra xem genre có tồn tại không
        $genre = DB::table('genres')
            ->where('name', $name)
            ->where('type', 'track')
            ->first();

        if (!$genre) {
            $this->error("Thể loại '{$name}' không tồn tại!");
            return;
        }

        // Kiểm tra xem có track nào đang sử dụng genre này không
        $tracksCount = DB::table('track_genres')
            ->where('genre_id', $genre->genre_id)
            ->count();

        if ($tracksCount > 0) {
            $this->warn("Cảnh báo: Có {$tracksCount} bài hát đang sử dụng thể loại này!");
            
            if (!$this->confirm('Bạn có chắc chắn muốn xóa?')) {
                $this->info('Đã hủy thao tác xóa.');
                return;
            }

            // Xóa các liên kết trong track_genres trước
            DB::table('track_genres')
                ->where('genre_id', $genre->genre_id)
                ->delete();
            
            $this->info("Đã xóa {$tracksCount} liên kết trong bảng track_genres.");
        }

        // Xóa genre
        DB::table('genres')
            ->where('genre_id', $genre->genre_id)
            ->delete();

        $this->info("🗑️ Đã xóa thể loại '{$name}' thành công!");
    }

    private function seedAllGenres()
    {
        $this->info('🌱 Bắt đầu seed tất cả thể loại nhạc...');

        $genres = [
            'Pop', 'Rock', 'Hip Hop', 'R&B', 'Country', 'Electronic', 'Jazz', 'Classical', 
            'Folk', 'Blues', 'Reggae', 'Metal', 'Punk', 'Indie', 'K-Pop', 'V-Pop', 'Ballad'
        ];

        $addedCount = 0;
        $existingCount = 0;

        foreach ($genres as $genreName) {
            $existingGenre = DB::table('genres')
                ->where('name', $genreName)
                ->where('type', 'track')
                ->first();

            if (!$existingGenre) {
                DB::table('genres')->insert([
                    'genre_id' => Str::uuid(),
                    'name' => $genreName,
                    'type' => 'track',
                    'created_at' => now()
                ]);
                
                $this->line("  ✅ Đã thêm: {$genreName}");
                $addedCount++;
            } else {
                $this->line("  ⏭️ Đã có: {$genreName}");
                $existingCount++;
            }
        }

        $this->info('');
        $this->info("🎉 Hoàn thành! Đã thêm {$addedCount} thể loại mới, {$existingCount} thể loại đã tồn tại.");
        
        $totalGenres = DB::table('genres')->where('type', 'track')->count();
        $this->info("📊 Tổng cộng có {$totalGenres} thể loại trong hệ thống.");
    }
}
