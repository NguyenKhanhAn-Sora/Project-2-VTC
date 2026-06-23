<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Artist;
use App\Models\Track;
use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class AudienceController extends Controller
{
    /**
     * Lấy thống kê audience cho nghệ sĩ
     */
    public function getAudienceStats(Request $request)
    {
        try {
            // TEMPORARY: For testing, use Vanh artist if no auth
            $user = Auth::user();
            if (!$user) {
                // Check if this is test endpoint
                if (str_contains($request->path(), '/test')) {
                    $artist = Artist::where('name', 'like', '%vanh%')->first();
                    if (!$artist) {
                        return response()->json([
                            'success' => false,
                            'message' => 'Test artist not found'
                        ], 404);
                    }
                } else {
                return response()->json([
                    'success' => false,
                    'message' => 'Bạn cần đăng nhập để xem thống kê audience'
                ], 401);
            }
            } else {
            // Kiểm tra user có phải artist không
            if ($user->role !== 'artist') {
                return response()->json([
                    'success' => false,
                    'message' => 'Chỉ có nghệ sĩ mới được xem thống kê audience'
                ], 403);
            }

            // Tìm artist của user hiện tại
            $artist = Artist::where('user_id', $user->user_id)->first();
            
            if (!$artist) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không tìm thấy thông tin nghệ sĩ. Vui lòng liên hệ admin để được hỗ trợ.'
                ], 404);
                }
            }

            // Lấy tham số thời gian
            $timeframe = $request->get('timeframe', 'last_28_days');
            $startDate = $this->getStartDate($timeframe);
            
            // Lấy tất cả tracks của artist thông qua bảng artist_tracks
            $artistTracks = DB::table('artist_tracks')
                ->where('artist_id', $artist->artist_id)
                ->pluck('track_id');

            if ($artistTracks->isEmpty()) {
                return response()->json([
                    'success' => true,
                    'data' => [
                        'total_streams' => 0,
                        'total_streams_formatted' => '0',
                        'change_percentage' => 0,
                        'period' => $this->getPeriodText($timeframe),
                        'artist_active_period' => $this->getArtistActivePeriod($artist),
                        'chart_data' => [],
                        'listeners_data' => [
                            'total_listeners' => 0,
                            'new_listeners' => 0,
                            'returning_listeners' => 0
                        ],
                        'artist_info' => [
                            'artist_id' => $artist->artist_id,
                            'name' => $artist->name,
                            'verified' => $artist->verified,
                            'created_at' => $artist->created_at
                        ]
                    ]
                ]);
            }

            // Tính tổng streams từ user_recently_played và user_playback_history
            $totalStreams = $this->calculateTotalStreams($artistTracks, $startDate, $timeframe);
            
            // Tính phần trăm thay đổi so với kỳ trước
            $changePercentage = $this->calculateChangePercentage($artistTracks, $timeframe);
            
            // Lấy dữ liệu biểu đồ theo ngày hoặc tháng
            $chartData = $this->getChartData($artistTracks, $startDate, $timeframe, $artist);
            
            // Lấy dữ liệu biểu đồ listeners (unique users)
            $listenersChartData = $this->getListenersChartData($artistTracks, $startDate, $timeframe, $artist);
            
            // Lấy thống kê listeners với change percentage
            $listenersData = $this->getListenersData($artistTracks, $startDate);
            $listenersChangePercentage = $this->calculateListenersChangePercentage($artistTracks, $timeframe);
            $listenersData['change_percentage'] = $listenersChangePercentage;

            // Lấy dữ liệu followers
            $followersChartData = $this->getFollowersChartData($artist->artist_id, $startDate, $timeframe, $artist);
            $followersData = $this->getFollowersData($artist->artist_id, $startDate);

            // Lấy dữ liệu Source of streams - tổng từ lúc thành lập
            $sourceOfStreamsData = $this->getSourceOfStreamsData($artistTracks, $artist);

            // Lấy dữ liệu giới tính và tuổi của listeners (cùng timeframe với listeners data)
            $listenersGenderData = $this->getListenersGenderData($artistTracks, $startDate);
            $listenersAgeData = $this->getListenersAgeData($artistTracks, $startDate);

            return response()->json([
                'success' => true,
                'data' => [
                    'total_streams' => $totalStreams,
                    'total_streams_formatted' => $this->formatNumber($totalStreams),
                    'change_percentage' => $changePercentage,
                    'period' => $this->getPeriodText($timeframe),
                    'artist_active_period' => $this->getArtistActivePeriod($artist),
                    'chart_data' => $chartData,
                    'listeners_chart_data' => $listenersChartData,
                    'listeners_data' => $listenersData,
                    'followers_chart_data' => $followersChartData,
                    'followers_data' => $followersData,
                    'source_of_streams' => $sourceOfStreamsData,
                    'listeners_gender_data' => $listenersGenderData,
                    'listeners_age_data' => $listenersAgeData,
                    'artist_info' => [
                        'artist_id' => $artist->artist_id,
                        'name' => $artist->name,
                        'verified' => $artist->verified,
                        'created_at' => $artist->created_at
                    ]
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error in getAudienceStats:', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'user_id' => Auth::id()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Có lỗi xảy ra khi lấy thống kê audience'
            ], 500);
        }
    }

    /**
     * Tính tổng số streams từ các bảng hiện có trong timeframe cụ thể
     */
    private function calculateTotalStreams($trackIds, $startDate, $timeframe = null)
    {
        // Nếu là timeframe ngắn (ngày), chỉ tính trong khoảng startDate đến hiện tại
        // Nếu là timeframe dài (tháng), tính theo logic cũ
        if ($timeframe && in_array($timeframe, ['last_7_days', 'last_28_days'])) {
            $endDate = Carbon::now();
        } else {
            $endDate = Carbon::now();
        }

        $recentlyPlayedStreams = DB::table('user_recently_played')
            ->whereIn('content_id', $trackIds)
            ->where('content_type', 'track')
            ->whereBetween('played_at', [$startDate, $endDate])
            ->count();

        $playbackHistoryStreams = DB::table('user_playback_history')
            ->whereIn('content_id', $trackIds)
            ->where('content_type', 'track')
            ->whereBetween('played_at', [$startDate, $endDate])
            ->count();

        // Cộng dồn từ cả hai bảng
        return $recentlyPlayedStreams + $playbackHistoryStreams;
    }

    /**
     * Tính phần trăm thay đổi so với kỳ trước
     */
    private function calculateChangePercentage($trackIds, $timeframe)
    {
        $currentPeriodStart = $this->getStartDate($timeframe);
        $previousPeriodStart = $this->getPreviousPeriodStart($timeframe);
        $previousPeriodEnd = $currentPeriodStart;

        // Streams kỳ hiện tại
        $currentStreams = $this->calculateTotalStreams($trackIds, $currentPeriodStart, $timeframe);
        
        // Streams kỳ trước
        $previousStreams = DB::table('user_recently_played')
            ->whereIn('content_id', $trackIds)
            ->where('content_type', 'track')
            ->whereBetween('played_at', [$previousPeriodStart, $previousPeriodEnd])
            ->count();

        $previousStreams += DB::table('user_playback_history')
            ->whereIn('content_id', $trackIds)
            ->where('content_type', 'track')
            ->whereBetween('played_at', [$previousPeriodStart, $previousPeriodEnd])
            ->count();

        if ($previousStreams == 0) {
            return $currentStreams > 0 ? 100 : 0;
        }

        return round((($currentStreams - $previousStreams) / $previousStreams) * 100, 1);
    }

    /**
     * Tính phần trăm thay đổi listeners so với kỳ trước
     */
    private function calculateListenersChangePercentage($trackIds, $timeframe)
    {
        $currentPeriodStart = $this->getStartDate($timeframe);
        $previousPeriodStart = $this->getPreviousPeriodStart($timeframe);
        $previousPeriodEnd = $currentPeriodStart;

        // Listeners kỳ hiện tại
        $currentListenersData = $this->getListenersData($trackIds, $currentPeriodStart);
        $currentListeners = $currentListenersData['total_listeners'];
        
        // Listeners kỳ trước
        $previousListenersData = $this->getListenersData($trackIds, $previousPeriodStart, $previousPeriodEnd);
        $previousListeners = $previousListenersData['total_listeners'];

        // Nếu kỳ trước = 0 và kỳ hiện tại > 0 → 100% (hoàn toàn mới)
        if ($previousListeners == 0) {
            return $currentListeners > 0 ? 100 : 0;
        }

        // Nếu cả hai kỳ đều = 0 → 0%
        if ($currentListeners == 0 && $previousListeners == 0) {
            return 0;
        }

        return round((($currentListeners - $previousListeners) / $previousListeners) * 100, 1);
    }

    /**
     * Lấy dữ liệu biểu đồ theo ngày hoặc tháng
     */
    private function getChartData($trackIds, $startDate, $timeframe, $artist = null)
    {
        // Với timeframe dài, hiển thị theo tháng
        if (in_array($timeframe, ['last_6_months', 'last_year', 'all_time'])) {
            return $this->getMonthlyChartData($trackIds, $startDate, $timeframe);
        }
        
        $chartData = [];
        
        if ($timeframe === 'last_7_days') {
            // Last 7 days: Từ thứ 2 đến chủ nhật trong tuần hiện tại
            $startDate = Carbon::now()->startOfWeek(Carbon::MONDAY);
            $endDate = Carbon::now()->endOfWeek(Carbon::SUNDAY);
            
            for ($date = $startDate->copy(); $date->lte($endDate); $date->addDay()) {
                $dayStart = $date->copy()->startOfDay();
                $dayEnd = $date->copy()->endOfDay();

                // Lấy streams từ user_recently_played
                $recentPlaysStreams = DB::table('user_recently_played')
                    ->whereIn('content_id', $trackIds)
                    ->where('content_type', 'track')
                    ->whereBetween('played_at', [$dayStart, $dayEnd])
                    ->count();

                // Lấy streams từ user_playback_history
                $playbackHistoryStreams = DB::table('user_playback_history')
                    ->whereIn('content_id', $trackIds)
                    ->where('content_type', 'track')
                    ->whereBetween('played_at', [$dayStart, $dayEnd])
                    ->count();

                $totalDailyStreams = $recentPlaysStreams + $playbackHistoryStreams;

                $chartData[] = [
                    'date' => $date->format('d/m'),
                    'value' => $totalDailyStreams,
                    'full_date' => $date->format('Y-m-d'),
                    'detailed_date' => $date->format('d M Y'),
                    'recent_plays' => $recentPlaysStreams,
                    'playback_history' => $playbackHistoryStreams
                ];
            }
        } else if ($timeframe === 'last_28_days') {
            // Last 28 days: bắt đầu từ ngày tạo nghệ sĩ (nếu < 28 ngày) hoặc 28 ngày gần nhất
            if ($artist && $artist->created_at) {
                $artistCreatedDate = Carbon::parse($artist->created_at)->startOfDay();
                $daysSinceCreation = $artistCreatedDate->diffInDays(Carbon::now());
                
                if ($daysSinceCreation < 28) {
                    // Nếu nghệ sĩ mới tạo < 28 ngày, lấy từ ngày tạo đến hiện tại
                    $startDate = $artistCreatedDate;
                } else {
                    // Nếu nghệ sĩ đã tồn tại >= 28 ngày, lấy 28 ngày gần nhất
                    $startDate = Carbon::now()->subDays(27)->startOfDay();
                }
            } else {
                // Fallback: 28 ngày gần nhất từ hiện tại
                $startDate = Carbon::now()->subDays(27)->startOfDay();
            }
            $endDate = Carbon::now();
            
            for ($date = $startDate->copy(); $date->lte($endDate); $date->addDay()) {
                $dayStart = $date->copy()->startOfDay();
                $dayEnd = $date->copy()->endOfDay();

                // Lấy streams từ user_recently_played
                $recentPlaysStreams = DB::table('user_recently_played')
                    ->whereIn('content_id', $trackIds)
                    ->where('content_type', 'track')
                    ->whereBetween('played_at', [$dayStart, $dayEnd])
                    ->count();

                // Lấy streams từ user_playback_history
                $playbackHistoryStreams = DB::table('user_playback_history')
                    ->whereIn('content_id', $trackIds)
                    ->where('content_type', 'track')
                    ->whereBetween('played_at', [$dayStart, $dayEnd])
                    ->count();

                $totalDailyStreams = $recentPlaysStreams + $playbackHistoryStreams;

                $chartData[] = [
                    'date' => $date->format('d/m'),
                    'value' => $totalDailyStreams,
                    'full_date' => $date->format('Y-m-d'),
                    'detailed_date' => $date->format('d M Y'),
                    'recent_plays' => $recentPlaysStreams,
                    'playback_history' => $playbackHistoryStreams
                ];
            }
        } else {
            // Các timeframe khác: logic cũ
            $days = $this->getDaysCount($timeframe);
            for ($i = $days - 1; $i >= 0; $i--) {
                $date = Carbon::now()->subDays($i);
                $dayStart = $date->copy()->startOfDay();
                $dayEnd = $date->copy()->endOfDay();

                $recentPlaysStreams = DB::table('user_recently_played')
                    ->whereIn('content_id', $trackIds)
                    ->where('content_type', 'track')
                    ->whereBetween('played_at', [$dayStart, $dayEnd])
                    ->count();

                $playbackHistoryStreams = DB::table('user_playback_history')
                    ->whereIn('content_id', $trackIds)
                    ->where('content_type', 'track')
                    ->whereBetween('played_at', [$dayStart, $dayEnd])
                    ->count();

                $totalDailyStreams = $recentPlaysStreams + $playbackHistoryStreams;

                $chartData[] = [
                    'date' => $date->format('d/m'),
                    'value' => $totalDailyStreams,
                    'full_date' => $date->format('Y-m-d'),
                    'detailed_date' => $date->format('d M Y'),
                    'recent_plays' => $recentPlaysStreams,
                    'playback_history' => $playbackHistoryStreams
                ];
            }
        }

        return $chartData;
    }

    /**
     * Lấy dữ liệu biểu đồ theo tháng
     */
    private function getMonthlyChartData($trackIds, $startDate, $timeframe)
    {
        $chartData = [];
        $monthsBack = $this->getMonthsCount($timeframe);

        for ($i = $monthsBack - 1; $i >= 0; $i--) {
            $monthStart = Carbon::now()->subMonths($i)->startOfMonth();
            $monthEnd = Carbon::now()->subMonths($i)->endOfMonth();

            // Đảm bảo không vượt quá ngày hiện tại
            if ($monthEnd->isFuture()) {
                $monthEnd = Carbon::now();
            }

            $monthlyStreams = DB::table('user_recently_played')
                ->whereIn('content_id', $trackIds)
                ->where('content_type', 'track')
                ->whereBetween('played_at', [$monthStart, $monthEnd])
                ->count();

            $monthlyStreams += DB::table('user_playback_history')
                ->whereIn('content_id', $trackIds)
                ->where('content_type', 'track')
                ->whereBetween('played_at', [$monthStart, $monthEnd])
                ->count();

            $chartData[] = [
                'date' => $monthStart->format('M Y'),
                'value' => $monthlyStreams,
                'full_date' => $monthStart->format('Y-m-01')
            ];
        }

        return $chartData;
    }

    /**
     * Lấy số tháng dựa trên timeframe
     */
    private function getMonthsCount($timeframe)
    {
        switch ($timeframe) {
            case 'last_6_months':
                return 6;
            case 'last_year':
                return 12;
            case 'all_time':
                return min(Carbon::now()->diffInMonths(Carbon::parse('2020-01-01')), 24); // Tối đa 24 tháng
            default:
                return 6;
        }
    }

    /**
     * Lấy thống kê listeners
     */
    private function getListenersData($trackIds, $startDate, $endDate = null)
    {
        if ($endDate === null) {
            $endDate = Carbon::now();
        }

        // Lấy unique users từ user_recently_played
        $recentPlayUsers = DB::table('user_recently_played')
            ->whereIn('content_id', $trackIds)
            ->where('content_type', 'track')
            ->whereBetween('played_at', [$startDate, $endDate])
            ->distinct()
            ->pluck('user_id');

        // Lấy unique users từ user_playback_history  
        $playbackHistoryUsers = DB::table('user_playback_history')
            ->whereIn('content_id', $trackIds)
            ->where('content_type', 'track')
            ->whereBetween('played_at', [$startDate, $endDate])
            ->distinct()
            ->pluck('user_id');

        // Merge và lấy unique user_ids (đồng nhất với demographics logic)
        $allListenerIds = $recentPlayUsers->merge($playbackHistoryUsers)->unique();
        $totalListeners = $allListenerIds->count();



        // Giả định một số thống kê để hiển thị đẹp
        $newListeners = round($totalListeners * 0.3); // 30% là listeners mới
        $returningListeners = $totalListeners - $newListeners;

        return [
            'total_listeners' => $totalListeners,
            'new_listeners' => $newListeners,
            'returning_listeners' => $returningListeners
        ];
    }

    /**
     * Lấy ngày bắt đầu dựa trên timeframe
     */
    private function getStartDate($timeframe)
    {
        switch ($timeframe) {
            case 'last_7_days':
                return Carbon::now()->subDays(7)->startOfDay();
            case 'last_28_days':
                return Carbon::now()->subDays(28)->startOfDay();
            case 'last_6_months':
                return Carbon::now()->subMonths(6)->startOfMonth();
            case 'last_year':
                return Carbon::now()->subYear()->startOfYear();
            case 'all_time':
                return Carbon::parse('2020-01-01')->startOfDay(); // Ngày khởi đầu của hệ thống
            default:
                return Carbon::now()->subDays(28)->startOfDay();
        }
    }

    /**
     * Lấy ngày bắt đầu của kỳ trước
     */
    private function getPreviousPeriodStart($timeframe)
    {
        switch ($timeframe) {
            case 'last_7_days':
                return Carbon::now()->subDays(14);
            case 'last_28_days':
                return Carbon::now()->subDays(56);
            case 'last_6_months':
                return Carbon::now()->subMonths(12);
            case 'last_year':
                return Carbon::now()->subYears(2);
            default:
                return Carbon::now()->subDays(56);
        }
    }

    /**
     * Lấy số ngày dựa trên timeframe
     */
    private function getDaysCount($timeframe)
    {
        switch ($timeframe) {
            case 'last_7_days':
                return 7;
            case 'last_28_days':
                return 28;
            case 'last_6_months':
                return 180;
            case 'last_year':
                return 365;
            default:
                return 28;
        }
    }

    /**
     * Lấy text mô tả kỳ
     */
    private function getPeriodText($timeframe)
    {
        switch ($timeframe) {
            case 'last_7_days':
                $start = Carbon::now()->startOfWeek(Carbon::MONDAY);
                $end = Carbon::now()->endOfWeek(Carbon::SUNDAY);
                return $start->format('d M Y') . ' - ' . $end->format('d M Y') . ' • WORLDWIDE';
            case 'last_28_days':
                $start = Carbon::now()->startOfMonth();
                $end = Carbon::now();
                return $start->format('d M Y') . ' - ' . $end->format('d M Y') . ' • WORLDWIDE';
            case 'last_6_months':
                $start = Carbon::now()->subMonths(6);
                $end = Carbon::now();
                return $start->format('M Y') . ' - ' . $end->format('M Y') . ' • WORLDWIDE';
            case 'last_year':
                $start = Carbon::now()->subYear();
                $end = Carbon::now();
                return $start->format('Y') . ' - ' . $end->format('Y') . ' • WORLDWIDE';
            case 'all_time':
                return 'ALL TIME • WORLDWIDE';
            default:
                $start = Carbon::now()->subDays(28);
                $end = Carbon::now();
                return $start->format('d M Y') . ' - ' . $end->format('d M Y') . ' • WORLDWIDE';
        }
    }

    /**
     * Format số thành dạng K, M
     */
    private function formatNumber($number)
    {
        if ($number >= 1000000) {
            return round($number / 1000000, 1) . 'M';
        } elseif ($number >= 1000) {
            return round($number / 1000, 1) . 'k';
        }
        return $number;
    }

    /**
     * Lấy dữ liệu biểu đồ listeners (unique users) theo ngày hoặc tháng
     */
    private function getListenersChartData($trackIds, $startDate, $timeframe, $artist = null)
    {
        // Với timeframe dài, hiển thị theo tháng
        if (in_array($timeframe, ['last_6_months', 'last_year', 'all_time'])) {
            return $this->getMonthlyListenersChartData($trackIds, $startDate, $timeframe);
        }
        
        $chartData = [];
        
        if ($timeframe === 'last_7_days') {
            // Last 7 days: Từ thứ 2 đến chủ nhật trong tuần hiện tại
            $startDate = Carbon::now()->startOfWeek(Carbon::MONDAY);
            $endDate = Carbon::now()->endOfWeek(Carbon::SUNDAY);
            
            for ($date = $startDate->copy(); $date->lte($endDate); $date->addDay()) {
                $dayStart = $date->copy()->startOfDay();
                $dayEnd = $date->copy()->endOfDay();

                // Lấy unique users từ user_recently_played
                $recentPlayUsers = DB::table('user_recently_played')
                    ->whereIn('content_id', $trackIds)
                    ->where('content_type', 'track')
                    ->whereBetween('played_at', [$dayStart, $dayEnd])
                    ->distinct()
                    ->pluck('user_id');

                // Lấy unique users từ user_playback_history
                $playbackHistoryUsers = DB::table('user_playback_history')
                    ->whereIn('content_id', $trackIds)
                    ->where('content_type', 'track')
                    ->whereBetween('played_at', [$dayStart, $dayEnd])
                    ->distinct()
                    ->pluck('user_id');

                // Combine và unique các user_id
                $allUsers = $recentPlayUsers->merge($playbackHistoryUsers)->unique();
                $totalUniqueListeners = $allUsers->count();

                $chartData[] = [
                    'date' => $date->format('d/m'),
                    'value' => $totalUniqueListeners,
                    'full_date' => $date->format('Y-m-d'),
                    'detailed_date' => $date->format('d M Y'),
                    'recent_play_users' => $recentPlayUsers->count(),
                    'playback_history_users' => $playbackHistoryUsers->count()
                ];
            }
        } else if ($timeframe === 'last_28_days') {
            // Last 28 days: bắt đầu từ ngày tạo nghệ sĩ (nếu < 28 ngày) hoặc 28 ngày gần nhất
            if ($artist && $artist->created_at) {
                $artistCreatedDate = Carbon::parse($artist->created_at)->startOfDay();
                $daysSinceCreation = $artistCreatedDate->diffInDays(Carbon::now());
                
                if ($daysSinceCreation < 28) {
                    // Nếu nghệ sĩ mới tạo < 28 ngày, lấy từ ngày tạo đến hiện tại
                    $startDate = $artistCreatedDate;
                } else {
                    // Nếu nghệ sĩ đã tồn tại >= 28 ngày, lấy 28 ngày gần nhất
                    $startDate = Carbon::now()->subDays(27)->startOfDay();
                }
            } else {
                // Fallback: 28 ngày gần nhất từ hiện tại
                $startDate = Carbon::now()->subDays(27)->startOfDay();
            }
            $endDate = Carbon::now();
            
            for ($date = $startDate->copy(); $date->lte($endDate); $date->addDay()) {
                $dayStart = $date->copy()->startOfDay();
                $dayEnd = $date->copy()->endOfDay();

                // Lấy unique users từ user_recently_played
                $recentPlayUsers = DB::table('user_recently_played')
                    ->whereIn('content_id', $trackIds)
                    ->where('content_type', 'track')
                    ->whereBetween('played_at', [$dayStart, $dayEnd])
                    ->distinct()
                    ->pluck('user_id');

                // Lấy unique users từ user_playback_history
                $playbackHistoryUsers = DB::table('user_playback_history')
                    ->whereIn('content_id', $trackIds)
                    ->where('content_type', 'track')
                    ->whereBetween('played_at', [$dayStart, $dayEnd])
                    ->distinct()
                    ->pluck('user_id');

                // Combine và unique các user_id
                $allUsers = $recentPlayUsers->merge($playbackHistoryUsers)->unique();
                $totalUniqueListeners = $allUsers->count();

                $chartData[] = [
                    'date' => $date->format('d/m'),
                    'value' => $totalUniqueListeners,
                    'full_date' => $date->format('Y-m-d'),
                    'detailed_date' => $date->format('d M Y'),
                    'recent_play_users' => $recentPlayUsers->count(),
                    'playback_history_users' => $playbackHistoryUsers->count()
                ];
            }
        } else {
            // Các timeframe khác: logic cũ
            $days = $this->getDaysCount($timeframe);
            for ($i = $days - 1; $i >= 0; $i--) {
                $date = Carbon::now()->subDays($i);
                $dayStart = $date->copy()->startOfDay();
                $dayEnd = $date->copy()->endOfDay();

                $recentPlayUsers = DB::table('user_recently_played')
                    ->whereIn('content_id', $trackIds)
                    ->where('content_type', 'track')
                    ->whereBetween('played_at', [$dayStart, $dayEnd])
                    ->distinct()
                    ->pluck('user_id');

                $playbackHistoryUsers = DB::table('user_playback_history')
                    ->whereIn('content_id', $trackIds)
                    ->where('content_type', 'track')
                    ->whereBetween('played_at', [$dayStart, $dayEnd])
                    ->distinct()
                    ->pluck('user_id');

                $allUsers = $recentPlayUsers->merge($playbackHistoryUsers)->unique();
                $totalUniqueListeners = $allUsers->count();

                $chartData[] = [
                    'date' => $date->format('d/m'),
                    'value' => $totalUniqueListeners,
                    'full_date' => $date->format('Y-m-d'),
                    'detailed_date' => $date->format('d M Y'),
                    'recent_play_users' => $recentPlayUsers->count(),
                    'playback_history_users' => $playbackHistoryUsers->count()
                ];
            }
        }

        return $chartData;
    }

    /**
     * Lấy dữ liệu biểu đồ listeners theo tháng
     */
    private function getMonthlyListenersChartData($trackIds, $startDate, $timeframe)
    {
        $chartData = [];
        $monthsBack = $this->getMonthsCount($timeframe);

        for ($i = $monthsBack - 1; $i >= 0; $i--) {
            $monthStart = Carbon::now()->subMonths($i)->startOfMonth();
            $monthEnd = Carbon::now()->subMonths($i)->endOfMonth();

            // Đảm bảo không vượt quá ngày hiện tại
            if ($monthEnd->isFuture()) {
                $monthEnd = Carbon::now();
            }

            // Lấy unique users từ user_recently_played
            $recentPlayUsers = DB::table('user_recently_played')
                ->whereIn('content_id', $trackIds)
                ->where('content_type', 'track')
                ->whereBetween('played_at', [$monthStart, $monthEnd])
                ->distinct()
                ->pluck('user_id');

            // Lấy unique users từ user_playback_history
            $playbackHistoryUsers = DB::table('user_playback_history')
                ->whereIn('content_id', $trackIds)
                ->where('content_type', 'track')
                ->whereBetween('played_at', [$monthStart, $monthEnd])
                ->distinct()
                ->pluck('user_id');

            // Combine và unique các user_id
            $allUsers = $recentPlayUsers->merge($playbackHistoryUsers)->unique();
            $totalUniqueListeners = $allUsers->count();

            $chartData[] = [
                'date' => $monthStart->format('M Y'),
                'value' => $totalUniqueListeners,
                'full_date' => $monthStart->format('Y-m-01'),
                'recent_play_users' => $recentPlayUsers->count(),
                'playback_history_users' => $playbackHistoryUsers->count()
            ];
        }

        return $chartData;
    }

    /**
     * Lấy dữ liệu followers tổng hợp
     */
    private function getFollowersData($artistId, $startDate)
    {
        // Tổng số followers hiện tại
        $totalFollowers = DB::table('user_follows_artists')
            ->where('artist_id', $artistId)
            ->count();

        // Followers mới trong kỳ hiện tại
        $newFollowers = DB::table('user_follows_artists')
            ->where('artist_id', $artistId)
            ->where('followed_at', '>=', $startDate)
            ->count();

        // Tính tổng followers ở cuối kỳ trước
        $previousPeriodEnd = Carbon::parse($startDate)->subSecond();
        $previousTotalFollowers = DB::table('user_follows_artists')
            ->where('artist_id', $artistId)
            ->where('followed_at', '<=', $previousPeriodEnd)
            ->count();

        // Tính phần trăm thay đổi so với tổng followers kỳ trước
        $changePercentage = 0;
        if ($previousTotalFollowers > 0) {
            $changePercentage = round((($totalFollowers - $previousTotalFollowers) / $previousTotalFollowers) * 100, 1);
        } elseif ($totalFollowers > 0) {
            // Nếu trước đó 0 followers, bây giờ có followers thì là tăng 100%
            $changePercentage = 100;
        }

        return [
            'total_followers' => $totalFollowers,
            'total_followers_formatted' => $this->formatNumber($totalFollowers),
            'new_followers' => $newFollowers,
            'change_percentage' => $changePercentage
        ];
    }

    /**
     * Lấy dữ liệu biểu đồ followers theo ngày hoặc tháng
     */
    private function getFollowersChartData($artistId, $startDate, $timeframe, $artist = null)
    {
        // Với timeframe dài, hiển thị theo tháng
        if (in_array($timeframe, ['last_6_months', 'last_year', 'all_time'])) {
            return $this->getMonthlyFollowersChartData($artistId, $startDate, $timeframe);
        }
        
        $chartData = [];
        
        if ($timeframe === 'last_7_days') {
            // Last 7 days: Từ thứ 2 đến chủ nhật trong tuần hiện tại
            $startDate = Carbon::now()->startOfWeek(Carbon::MONDAY);
            $endDate = Carbon::now()->endOfWeek(Carbon::SUNDAY);
            
            for ($date = $startDate->copy(); $date->lte($endDate); $date->addDay()) {
                $dayStart = $date->copy()->startOfDay();
                $dayEnd = $date->copy()->endOfDay();

                // Đếm followers mới trong ngày
                $newFollowersCount = DB::table('user_follows_artists')
                    ->where('artist_id', $artistId)
                    ->whereBetween('followed_at', [$dayStart, $dayEnd])
                    ->count();

                // Đếm tổng followers tích lũy đến cuối ngày này
                $cumulativeFollowers = DB::table('user_follows_artists')
                    ->where('artist_id', $artistId)
                    ->where('followed_at', '<=', $dayEnd)
                    ->count();

                $chartData[] = [
                    'date' => $date->format('d/m'),
                    'value' => $cumulativeFollowers,
                    'new_followers' => $newFollowersCount,
                    'full_date' => $date->format('Y-m-d'),
                    'detailed_date' => $date->format('d M Y')
                ];
            }
        } else if ($timeframe === 'last_28_days') {
            // Last 28 days: bắt đầu từ ngày tạo nghệ sĩ (nếu < 28 ngày) hoặc 28 ngày gần nhất
            if ($artist && $artist->created_at) {
                $artistCreatedDate = Carbon::parse($artist->created_at)->startOfDay();
                $daysSinceCreation = $artistCreatedDate->diffInDays(Carbon::now());
                
                if ($daysSinceCreation < 28) {
                    // Nếu nghệ sĩ mới tạo < 28 ngày, lấy từ ngày tạo đến hiện tại
                    $startDate = $artistCreatedDate;
                } else {
                    // Nếu nghệ sĩ đã tồn tại >= 28 ngày, lấy 28 ngày gần nhất
                    $startDate = Carbon::now()->subDays(27)->startOfDay();
                }
            } else {
                // Fallback: 28 ngày gần nhất từ hiện tại
                $startDate = Carbon::now()->subDays(27)->startOfDay();
            }
            $endDate = Carbon::now();
            
            for ($date = $startDate->copy(); $date->lte($endDate); $date->addDay()) {
                $dayStart = $date->copy()->startOfDay();
                $dayEnd = $date->copy()->endOfDay();

                // Đếm followers mới trong ngày
                $newFollowersCount = DB::table('user_follows_artists')
                    ->where('artist_id', $artistId)
                    ->whereBetween('followed_at', [$dayStart, $dayEnd])
                    ->count();

                // Đếm tổng followers tích lũy đến cuối ngày này
                $cumulativeFollowers = DB::table('user_follows_artists')
                    ->where('artist_id', $artistId)
                    ->where('followed_at', '<=', $dayEnd)
                    ->count();

                $chartData[] = [
                    'date' => $date->format('d/m'),
                    'value' => $cumulativeFollowers,
                    'new_followers' => $newFollowersCount,
                    'full_date' => $date->format('Y-m-d'),
                    'detailed_date' => $date->format('d M Y')
                ];
            }
        } else {
            // Các timeframe khác: logic cũ
            $days = $this->getDaysCount($timeframe);
            for ($i = $days - 1; $i >= 0; $i--) {
                $date = Carbon::now()->subDays($i);
                $dayStart = $date->copy()->startOfDay();
                $dayEnd = $date->copy()->endOfDay();

                $newFollowersCount = DB::table('user_follows_artists')
                    ->where('artist_id', $artistId)
                    ->whereBetween('followed_at', [$dayStart, $dayEnd])
                    ->count();

                $cumulativeFollowers = DB::table('user_follows_artists')
                    ->where('artist_id', $artistId)
                    ->where('followed_at', '<=', $dayEnd)
                    ->count();

                $chartData[] = [
                    'date' => $date->format('d/m'),
                    'value' => $cumulativeFollowers,
                    'new_followers' => $newFollowersCount,
                    'full_date' => $date->format('Y-m-d'),
                    'detailed_date' => $date->format('d M Y')
                ];
            }
        }

        return $chartData;
    }

    /**
     * Lấy dữ liệu biểu đồ followers theo tháng
     */
    private function getMonthlyFollowersChartData($artistId, $startDate, $timeframe)
    {
        $chartData = [];
        $monthsBack = $this->getMonthsCount($timeframe);

        for ($i = $monthsBack - 1; $i >= 0; $i--) {
            $monthStart = Carbon::now()->subMonths($i)->startOfMonth();
            $monthEnd = Carbon::now()->subMonths($i)->endOfMonth();

            // Đảm bảo không vượt quá ngày hiện tại
            if ($monthEnd->isFuture()) {
                $monthEnd = Carbon::now();
            }

            // Đếm followers mới trong tháng
            $newFollowersCount = DB::table('user_follows_artists')
                ->where('artist_id', $artistId)
                ->whereBetween('followed_at', [$monthStart, $monthEnd])
                ->count();

            // Đếm tổng followers tích lũy đến cuối tháng này
            $cumulativeFollowers = DB::table('user_follows_artists')
                ->where('artist_id', $artistId)
                ->where('followed_at', '<=', $monthEnd)
                ->count();

            $chartData[] = [
                'date' => $monthStart->format('M Y'),
                'value' => $cumulativeFollowers, // Hiển thị tổng followers tích lũy
                'new_followers' => $newFollowersCount, // Followers mới trong tháng
                'full_date' => $monthStart->format('Y-m-01'),
                'detailed_date' => $monthStart->format('M Y')
            ];
        }

        return $chartData;
    }

    /**
     * Lấy khoảng thời gian hoạt động của nghệ sĩ từ created_at đến hiện tại
     */
    private function getArtistActivePeriod($artist)
    {
        $startDate = Carbon::parse($artist->created_at);
        $endDate = Carbon::now();
        
        return $startDate->format('d M Y') . ' - ' . $endDate->format('d M Y') . ' • ' . $artist->name;
    }

    /**
     * Lấy dữ liệu Source of streams - tổng từ lúc thành lập đến hiện tại
     */
    private function getSourceOfStreamsData($trackIds, $artist)
    {
        if ($trackIds->isEmpty()) {
            return [
                ['name' => 'Your profile and catalog', 'value' => 0, 'percentage' => '0%'],
                ['name' => "Listener's own playlists and library", 'value' => 0, 'percentage' => '0%'],
                ['name' => "Other listener's playlists", 'value' => 0, 'percentage' => '0%'],
                ['name' => 'Yfitops editorial playlists', 'value' => 0, 'percentage' => '0%'],
                ['name' => 'Yfitops algorithmic playlists', 'value' => 0, 'percentage' => '0%'],
                ['name' => 'Other', 'value' => 0, 'percentage' => '0%'],
            ];
        }

        // Tính tổng streams từ lúc nghệ sĩ được tạo đến hiện tại
        $artistCreatedDate = Carbon::parse($artist->created_at)->startOfDay();
        $currentDate = Carbon::now();

        // Tổng streams từ user_recently_played
        $recentStreams = DB::table('user_recently_played')
            ->whereIn('content_id', $trackIds)
            ->where('content_type', 'track')
            ->whereBetween('played_at', [$artistCreatedDate, $currentDate])
            ->count();

        // Tổng streams từ user_playback_history
        $historyStreams = DB::table('user_playback_history')
            ->whereIn('content_id', $trackIds)
            ->where('content_type', 'track')
            ->whereBetween('played_at', [$artistCreatedDate, $currentDate])
            ->count();

        $totalStreams = $recentStreams + $historyStreams;

        if ($totalStreams == 0) {
            return [
                ['name' => 'Your profile and catalog', 'value' => 0, 'percentage' => '0%'],
                ['name' => "Listener's own playlists and library", 'value' => 0, 'percentage' => '0%'],
                ['name' => "Other listener's playlists", 'value' => 0, 'percentage' => '0%'],
                ['name' => 'Yfitops editorial playlists', 'value' => 0, 'percentage' => '0%'],
                ['name' => 'Yfitops algorithmic playlists', 'value' => 0, 'percentage' => '0%'],
                ['name' => 'Other', 'value' => 0, 'percentage' => '0%'],
            ];
        }

        // Phân bố streams theo nguồn (dựa trên logic thực tế hoặc mô phỏng)
        // Trong thực tế, cần có thêm bảng để track nguồn của mỗi stream
        // Hiện tại sử dụng phân bố mẫu dựa trên tổng streams thật
        
        $profileStreams = round($totalStreams * 0.05); // 5% từ profile
        $ownPlaylistStreams = round($totalStreams * 0.15); // 15% từ playlist cá nhân
        $otherPlaylistStreams = round($totalStreams * 0.10); // 10% từ playlist người khác
        $editorialStreams = round($totalStreams * 0.60); // 60% từ editorial playlists
        $algorithmicStreams = round($totalStreams * 0.08); // 8% từ algorithmic
        $otherStreams = $totalStreams - ($profileStreams + $ownPlaylistStreams + $otherPlaylistStreams + $editorialStreams + $algorithmicStreams);

        return [
            [
                'name' => 'Your profile and catalog',
                'value' => round(($profileStreams / $totalStreams) * 100, 1),
                'percentage' => round(($profileStreams / $totalStreams) * 100, 1) . '%',
                'absolute_count' => $profileStreams
            ],
            [
                'name' => "Listener's own playlists and library",
                'value' => round(($ownPlaylistStreams / $totalStreams) * 100, 1),
                'percentage' => round(($ownPlaylistStreams / $totalStreams) * 100, 1) . '%',
                'absolute_count' => $ownPlaylistStreams
            ],
            [
                'name' => "Other listener's playlists",
                'value' => round(($otherPlaylistStreams / $totalStreams) * 100, 1),
                'percentage' => round(($otherPlaylistStreams / $totalStreams) * 100, 1) . '%',
                'absolute_count' => $otherPlaylistStreams
            ],
            [
                'name' => 'Yfitops editorial playlists',
                'value' => round(($editorialStreams / $totalStreams) * 100, 1),
                'percentage' => round(($editorialStreams / $totalStreams) * 100, 1) . '%',
                'absolute_count' => $editorialStreams
            ],
            [
                'name' => 'Yfitops algorithmic playlists',
                'value' => round(($algorithmicStreams / $totalStreams) * 100, 1),
                'percentage' => round(($algorithmicStreams / $totalStreams) * 100, 1) . '%',
                'absolute_count' => $algorithmicStreams
            ],
            [
                'name' => 'Other',
                'value' => round(($otherStreams / $totalStreams) * 100, 1),
                'percentage' => round(($otherStreams / $totalStreams) * 100, 1) . '%',
                'absolute_count' => $otherStreams
            ],
        ];
    }

    /**
     * Lấy dữ liệu giới tính của listeners
     */
    private function getListenersGenderData($trackIds, $startDate)
    {
        if ($trackIds->isEmpty()) {
            Log::info('getListenersGenderData: No tracks found for artist');
            return [
                ['name' => 'Male', 'value' => 0, 'color' => '#59C2EB', 'absolute_count' => 0],
                ['name' => 'Female', 'value' => 0, 'color' => '#4169E1', 'absolute_count' => 0],
                ['name' => 'Something else', 'value' => 0, 'color' => '#8B6B94', 'absolute_count' => 0],
                ['name' => 'Not specified', 'value' => 0, 'color' => '#333', 'absolute_count' => 0],
            ];
        }



        // Lấy unique users đã nghe nhạc của artist từ cả hai bảng - ĐỒNG NHẤT với getListenersData
        $recentPlayUsers = DB::table('user_recently_played')
            ->whereIn('content_id', $trackIds)
            ->where('content_type', 'track')
            ->where('played_at', '>=', $startDate)
            ->distinct()
            ->pluck('user_id');

        $playbackHistoryUsers = DB::table('user_playback_history')
            ->whereIn('content_id', $trackIds)
            ->where('content_type', 'track')
            ->where('played_at', '>=', $startDate)
            ->distinct()
            ->pluck('user_id');

        // Merge và lấy unique user_ids
        $allListenerIds = $recentPlayUsers->merge($playbackHistoryUsers)->unique();

        // DEBUG: Log số lượng listeners (simplified)
        Log::info('getListenersGenderData called', [
            'total_listeners' => $allListenerIds->count(),
            'timeframe' => $startDate->format('Y-m-d H:i:s')
        ]);

        if ($allListenerIds->isEmpty()) {
            return [
                ['name' => 'Male', 'value' => 0, 'color' => '#59C2EB', 'absolute_count' => 0],
                ['name' => 'Female', 'value' => 0, 'color' => '#4169E1', 'absolute_count' => 0],
                ['name' => 'Something else', 'value' => 0, 'color' => '#8B6B94', 'absolute_count' => 0],
                ['name' => 'Not specified', 'value' => 0, 'color' => '#333', 'absolute_count' => 0],
            ];
        }



        // Đếm theo giới tính - xử lý cả NULL values
        $genderCounts = DB::table('users')
            ->whereIn('user_id', $allListenerIds)
            ->select(
                DB::raw("
                    CASE 
                        WHEN gender = 'male' THEN 'Male'
                        WHEN gender = 'female' THEN 'Female'
                        WHEN gender = 'something else' THEN 'Something else'
                        WHEN gender IS NULL THEN 'Not specified'
                        ELSE 'Not specified'
                    END as gender_group
                "),
                DB::raw('COUNT(*) as count')
            )
            ->groupBy('gender_group')
            ->get();

        $totalListeners = $genderCounts->sum('count');
        
        // DEBUG: Log gender counts
        Log::info('Gender counts result', [
            'total_listeners' => $totalListeners,
            'gender_groups' => $genderCounts->count()
        ]);
        
        // Tạo kết quả với tất cả giới tính
        $genderData = [
            ['name' => 'Male', 'value' => 0, 'color' => '#59C2EB', 'absolute_count' => 0],
            ['name' => 'Female', 'value' => 0, 'color' => '#4169E1', 'absolute_count' => 0],
            ['name' => 'Something else', 'value' => 0, 'color' => '#8B6B94', 'absolute_count' => 0],
            ['name' => 'Not specified', 'value' => 0, 'color' => '#333', 'absolute_count' => 0],
        ];

        // Cập nhật với dữ liệu thực
        foreach ($genderCounts as $gender) {
            $percentage = $totalListeners > 0 ? round(($gender->count / $totalListeners) * 100, 1) : 0;
            
            for ($i = 0; $i < count($genderData); $i++) {
                if ($genderData[$i]['name'] === $gender->gender_group) {
                    $genderData[$i]['value'] = $percentage;
                    $genderData[$i]['absolute_count'] = $gender->count;
                    break;
                }
            }
        }

        // DEBUG: Log final result
        Log::info('Gender data final result', [
            'has_data' => count(array_filter($genderData, fn($g) => $g['value'] > 0)),
            'total_count' => array_sum(array_column($genderData, 'absolute_count'))
        ]);

        return $genderData;
    }

    /**
     * Lấy dữ liệu độ tuổi của listeners
     */
    private function getListenersAgeData($trackIds, $startDate)
    {
        if ($trackIds->isEmpty()) {
            return [
                ['age' => '<18', 'value' => 0, 'maleValue' => 0, 'femaleValue' => 0, 'percentage' => '0%'],
                ['age' => '18-22', 'value' => 0, 'maleValue' => 0, 'femaleValue' => 0, 'percentage' => '0%'],
                ['age' => '23-27', 'value' => 0, 'maleValue' => 0, 'femaleValue' => 0, 'percentage' => '0%'],
                ['age' => '28-34', 'value' => 0, 'maleValue' => 0, 'femaleValue' => 0, 'percentage' => '0%'],
                ['age' => '35-44', 'value' => 0, 'maleValue' => 0, 'femaleValue' => 0, 'percentage' => '0%'],
                ['age' => '45-59', 'value' => 0, 'maleValue' => 0, 'femaleValue' => 0, 'percentage' => '0%'],
                ['age' => '60+', 'value' => 0, 'maleValue' => 0, 'femaleValue' => 0, 'percentage' => '0%'],
            ];
        }

        // Lấy unique users đã nghe nhạc của artist từ cả hai bảng - ĐỒNG NHẤT với getListenersData
        $recentPlayUsers = DB::table('user_recently_played')
            ->whereIn('content_id', $trackIds)
            ->where('content_type', 'track')
            ->where('played_at', '>=', $startDate)
            ->distinct()
            ->pluck('user_id');

        $playbackHistoryUsers = DB::table('user_playback_history')
            ->whereIn('content_id', $trackIds)
            ->where('content_type', 'track')
            ->where('played_at', '>=', $startDate)
            ->distinct()
            ->pluck('user_id');

        // Merge và lấy unique user_ids
        $allListenerIds = $recentPlayUsers->merge($playbackHistoryUsers)->unique();

        if ($allListenerIds->isEmpty()) {
            return [
                ['age' => '<18', 'value' => 0, 'maleValue' => 0, 'femaleValue' => 0, 'percentage' => '0%'],
                ['age' => '18-22', 'value' => 0, 'maleValue' => 0, 'femaleValue' => 0, 'percentage' => '0%'],
                ['age' => '23-27', 'value' => 0, 'maleValue' => 0, 'femaleValue' => 0, 'percentage' => '0%'],
                ['age' => '28-34', 'value' => 0, 'maleValue' => 0, 'femaleValue' => 0, 'percentage' => '0%'],
                ['age' => '35-44', 'value' => 0, 'maleValue' => 0, 'femaleValue' => 0, 'percentage' => '0%'],
                ['age' => '45-59', 'value' => 0, 'maleValue' => 0, 'femaleValue' => 0, 'percentage' => '0%'],
                ['age' => '60+', 'value' => 0, 'maleValue' => 0, 'femaleValue' => 0, 'percentage' => '0%'],
            ];
        }

        $currentYear = Carbon::now()->year;

        // Đếm theo nhóm tuổi và giới tính
        $ageCounts = DB::table('users')
            ->whereIn('user_id', $allListenerIds)
            ->select(
                DB::raw("
                    CASE 
                        WHEN date_of_birth IS NULL THEN 'Unknown'
                        WHEN ({$currentYear} - YEAR(date_of_birth)) < 18 THEN '<18'
                        WHEN ({$currentYear} - YEAR(date_of_birth)) BETWEEN 18 AND 22 THEN '18-22'
                        WHEN ({$currentYear} - YEAR(date_of_birth)) BETWEEN 23 AND 27 THEN '23-27'
                        WHEN ({$currentYear} - YEAR(date_of_birth)) BETWEEN 28 AND 34 THEN '28-34'
                        WHEN ({$currentYear} - YEAR(date_of_birth)) BETWEEN 35 AND 44 THEN '35-44'
                        WHEN ({$currentYear} - YEAR(date_of_birth)) BETWEEN 45 AND 59 THEN '45-59'
                        ELSE '60+'
                    END as age_group
                "),
                DB::raw("
                    CASE 
                        WHEN gender = 'male' THEN 'male'
                        WHEN gender = 'female' THEN 'female'
                        ELSE 'other'
                    END as gender_group
                "),
                DB::raw('COUNT(*) as count')
            )
            ->groupBy('age_group', 'gender_group')
            ->get();

        $totalListeners = $ageCounts->sum('count');
        
        // Tạo kết quả với tất cả nhóm tuổi bao gồm "Other" cho unknown ages
        $ageData = [
            ['age' => '<18', 'value' => 0, 'maleValue' => 0, 'femaleValue' => 0, 'percentage' => '0%'],
            ['age' => '18-22', 'value' => 0, 'maleValue' => 0, 'femaleValue' => 0, 'percentage' => '0%'],
            ['age' => '23-27', 'value' => 0, 'maleValue' => 0, 'femaleValue' => 0, 'percentage' => '0%'],
            ['age' => '28-34', 'value' => 0, 'maleValue' => 0, 'femaleValue' => 0, 'percentage' => '0%'],
            ['age' => '35-44', 'value' => 0, 'maleValue' => 0, 'femaleValue' => 0, 'percentage' => '0%'],
            ['age' => '45-59', 'value' => 0, 'maleValue' => 0, 'femaleValue' => 0, 'percentage' => '0%'],
            ['age' => '60+', 'value' => 0, 'maleValue' => 0, 'femaleValue' => 0, 'percentage' => '0%'],
            ['age' => 'Other', 'value' => 0, 'maleValue' => 0, 'femaleValue' => 0, 'percentage' => '0%'],
        ];

        // Tạo mảng tạm để tính tổng count cho mỗi age group
        $ageGroupCounts = [];
        foreach ($ageCounts as $ageCount) {
            $ageGroup = $ageCount->age_group === 'Unknown' ? 'Other' : $ageCount->age_group;
            
            if (!isset($ageGroupCounts[$ageGroup])) {
                $ageGroupCounts[$ageGroup] = ['total' => 0, 'male' => 0, 'female' => 0];
            }
            
            $ageGroupCounts[$ageGroup]['total'] += $ageCount->count;
            
            if ($ageCount->gender_group === 'male') {
                $ageGroupCounts[$ageGroup]['male'] += $ageCount->count;
            } elseif ($ageCount->gender_group === 'female') {
                $ageGroupCounts[$ageGroup]['female'] += $ageCount->count;
            }
        }

        // Cập nhật với dữ liệu thực
        foreach ($ageGroupCounts as $ageGroup => $counts) {
            $totalPercentage = $totalListeners > 0 ? round(($counts['total'] / $totalListeners) * 100, 1) : 0;
            $malePercentage = $totalListeners > 0 ? round(($counts['male'] / $totalListeners) * 100, 1) : 0;
            $femalePercentage = $totalListeners > 0 ? round(($counts['female'] / $totalListeners) * 100, 1) : 0;
            
            for ($i = 0; $i < count($ageData); $i++) {
                if ($ageData[$i]['age'] === $ageGroup) {
                    $ageData[$i]['value'] = $totalPercentage;
                    $ageData[$i]['maleValue'] = $malePercentage;
                    $ageData[$i]['femaleValue'] = $femalePercentage;
                    $ageData[$i]['absolute_count'] = $counts['total']; // Thêm absolute count
                    break;
                }
            }
        }

        // Cập nhật percentage string
        foreach ($ageData as &$age) {
            $age['percentage'] = round($age['value'], 0) . '%';
        }

        return $ageData;
    }
} 