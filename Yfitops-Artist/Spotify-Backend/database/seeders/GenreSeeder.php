<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class GenreSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run()
    {
        $genres = [
            'Pop', 'Rock', 'Hip Hop', 'R&B', 'Country', 'Electronic', 'Jazz', 'Classical', 
            'Folk', 'Blues', 'Reggae', 'Metal', 'Punk', 'Indie', 'K-Pop', 'V-Pop', 'Ballad'
        ];
        
        foreach ($genres as $genreName) {
            // Kiểm tra xem genre đã tồn tại chưa
            $existingGenre = DB::table('genres')
                ->where('name', $genreName)
                ->where('type', 'track')
                ->first();

            // Nếu chưa tồn tại thì thêm mới
            if (!$existingGenre) {
                DB::table('genres')->insert([
                    'genre_id' => Str::uuid(),
                    'name' => $genreName,
                    'type' => 'track',
                    'created_at' => now()
                ]);
                
                $this->command->info("Đã thêm thể loại: {$genreName}");
            } else {
                $this->command->info("Thể loại đã tồn tại: {$genreName}");
            }
        }
        
        $totalGenres = DB::table('genres')->where('type', 'track')->count();
        $this->command->info("Tổng cộng có {$totalGenres} thể loại nhạc trong hệ thống.");
    }
} 