<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Track;
use Illuminate\Support\Facades\DB;

class TrackStatsSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Lấy danh sách tất cả tracks
        $tracks = Track::all();
        
        foreach ($tracks as $track) {
            // Tạo dữ liệu thống kê có ý nghĩa dựa trên ID để đảm bảo dữ liệu nhất quán
            $trackId = substr($track->track_id, 0, 8); // Lấy 8 ký tự đầu của UUID
            $trackIdNum = hexdec($trackId); // Chuyển thành số
            
            // Tạo số ngẫu nhiên nhưng nhất quán dựa trên ID
            $streams = $trackIdNum % 10000000 + 100000; // Từ 100,000 đến 10,100,000
            $listeners = intval($streams * 0.45); // Khoảng 45% của streams
            $views = intval($streams * 0.1); // Khoảng 10% của streams
            $saves = intval($streams * 0.02); // Khoảng 2% của streams
            
            // Cập nhật track
            $track->update([
                'streams' => $streams,
                'listeners' => $listeners,
                'views' => $views,
                'saves' => $saves
            ]);
        }
        
        $this->command->info('Đã cập nhật thông tin thống kê cho ' . $tracks->count() . ' bài hát.');
    }
}
