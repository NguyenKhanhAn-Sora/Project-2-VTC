<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Artist;
use App\Models\Creator;
use App\Models\SubscriptionPayment;
use App\Models\Subscription;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;


class AdminController extends Controller
{
    /**
     * Lấy danh sách artist và creator
     */
    public function getArtistsAndCreators(Request $request)
    {
        try {
            $perPage = $request->get('perPage', 12);
            $search = $request->get('search', '');
            $sortBy = $request->get('sortBy', 'created_at');
            $sortOrder = $request->get('sortOrder', 'desc');
            $filter = $request->get('filter', 'all');

            // Debug logging
            Log::info('AdminController::getArtistsAndCreators called', [
                'perPage' => $perPage,
                'search' => $search,
                'sortBy' => $sortBy,
                'sortOrder' => $sortOrder,
                'filter' => $filter
            ]);

            // Lấy artists từ bảng artists
            $artistsQuery = DB::table('artists as a')
                ->select([
                    'a.artist_id as id',
                    'a.name',
                    'a.profile_image_url as avatar',
                    'a.created_at',
                    'a.verified',
                    DB::raw("'artist' as type"),
                    DB::raw("'Artist' as display_type")
                ]);

            // Lấy creators từ bảng creator  
            $creatorsQuery = DB::table('creator as c')
                ->select([
                    'c.creator_id as id',
                    'c.creator_name as name',
                    'c.creator_avata_url as avatar',
                    'c.created_at',
                    DB::raw('false as verified'),
                    DB::raw("'creator' as type"),
                    DB::raw("'Creator' as display_type")
                ]);

            // Union 2 query
            $combinedQuery = $artistsQuery->unionAll($creatorsQuery);

            // Áp dụng filter
            if ($filter !== 'all') {
                $combinedQuery = ($filter === 'artist' || $filter === 'artists') ? $artistsQuery : $creatorsQuery;
            }

            // Áp dụng search
            if ($search) {
                $combinedQuery->where('name', 'like', "%{$search}%");
            }

            // Wrap trong subquery để có thể sort
            $results = DB::table(DB::raw("({$combinedQuery->toSql()}) as combined"))
                ->mergeBindings($combinedQuery)
                ->orderBy($sortBy, $sortOrder)
                ->paginate($perPage);

            // Debug logging
            Log::info('AdminController::getArtistsAndCreators results', [
                'total' => $results->total(),
                'count' => $results->count(),
                'current_page' => $results->currentPage(),
                'last_page' => $results->lastPage()
            ]);

            return response()->json([
                'success' => true,
                'data' => $results
            ]);

        } catch (\Exception $e) {
            Log::error('AdminController::getArtistsAndCreators error', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi lấy danh sách: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Test endpoint để kiểm tra dữ liệu
     */
    public function testArtistsData()
    {
        try {
            $artistsCount = DB::table('artists')->count();
            $creatorsCount = DB::table('creator')->count();
            
            $sampleArtists = DB::table('artists')->limit(3)->get();
            $sampleCreators = DB::table('creator')->limit(3)->get();
            
            return response()->json([
                'success' => true,
                'data' => [
                    'artists_count' => $artistsCount,
                    'creators_count' => $creatorsCount,
                    'sample_artists' => $sampleArtists,
                    'sample_creators' => $sampleCreators
                ]
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy thống kê tổng quan cho Dashboard
     */
    public function getDashboardStats()
    {
        try {
            // Thống kê cơ bản
            $totalAllUsers = User::count(); // Tổng tất cả users (bao gồm admin)
            $totalUsers = User::whereIn('role', ['artist', 'creator', 'user'])->count(); // Người dùng thường (không bao gồm admin)
            $totalArtists = Artist::count();
            $totalCreators = Creator::count();
            $totalPremiumUsers = User::where('account_type', 'premium')
                ->whereIn('role', ['artist', 'creator', 'user'])
                ->count();
            
            // Thống kê so với tháng trước - chỉ tính user có role artist, creator, user
            $currentMonth = Carbon::now();
            $lastMonth = Carbon::now()->subMonth();
            
            $currentMonthUsers = User::whereIn('role', ['artist', 'creator', 'user'])
                ->whereMonth('created_at', $currentMonth->month)
                ->whereYear('created_at', $currentMonth->year)
                ->count();
                
            $lastMonthUsers = User::whereIn('role', ['artist', 'creator', 'user'])
                ->whereMonth('created_at', $lastMonth->month)
                ->whereYear('created_at', $lastMonth->year)
                ->count();
                
            $currentMonthPremium = User::where('account_type', 'premium')
                ->whereIn('role', ['artist', 'creator', 'user'])
                ->whereMonth('created_at', $currentMonth->month)
                ->whereYear('created_at', $currentMonth->year)
                ->count();
                
            $lastMonthPremium = User::where('account_type', 'premium')
                ->whereIn('role', ['artist', 'creator', 'user'])
                ->whereMonth('created_at', $lastMonth->month)
                ->whereYear('created_at', $lastMonth->year)
                ->count();

            // Tính phần trăm thay đổi
            $userGrowth = $lastMonthUsers > 0 ? 
                round((($currentMonthUsers - $lastMonthUsers) / $lastMonthUsers) * 100, 1) : 0;
            $premiumGrowth = $lastMonthPremium > 0 ? 
                round((($currentMonthPremium - $lastMonthPremium) / $lastMonthPremium) * 100, 1) : 0;

            // Tổng doanh thu
            $totalRevenue = SubscriptionPayment::where('status', 'completed')
                ->sum('amount');
            
            $currentMonthRevenue = SubscriptionPayment::where('status', 'completed')
                ->whereMonth('payment_date', $currentMonth->month)
                ->whereYear('payment_date', $currentMonth->year)
                ->sum('amount');
                
            $lastMonthRevenue = SubscriptionPayment::where('status', 'completed')
                ->whereMonth('payment_date', $lastMonth->month)
                ->whereYear('payment_date', $lastMonth->year)
                ->sum('amount');
                
            $revenueGrowth = $lastMonthRevenue > 0 ? 
                round((($currentMonthRevenue - $lastMonthRevenue) / $lastMonthRevenue) * 100, 1) : 0;

            return response()->json([
                'success' => true,
                'data' => [
                    [
                        'title' => 'Tổng user',
                        'value' => number_format($totalAllUsers),
                        'change' => ($userGrowth >= 0 ? '+' : '') . $userGrowth . '%',
                        'isPositive' => $userGrowth >= 0
                    ],
                    [
                        'title' => 'Tổng số nghệ sĩ',
                        'value' => number_format($totalArtists),
                        'change' => '+' . $userGrowth . '%',
                        'isPositive' => $userGrowth >= 0
                    ],
                    [
                        'title' => 'Tổng số creator',
                        'value' => number_format($totalCreators),
                        'change' => '+' . $userGrowth . '%',
                        'isPositive' => $userGrowth >= 0
                    ],
                    [
                        'title' => 'Người dùng thường',
                        'value' => number_format($totalUsers),
                        'change' => ($userGrowth >= 0 ? '+' : '') . $userGrowth . '%',
                        'isPositive' => $userGrowth >= 0
                    ],
                    [
                        'title' => 'Người dùng Premium',
                        'value' => number_format($totalPremiumUsers),
                        'change' => ($premiumGrowth >= 0 ? '+' : '') . $premiumGrowth . '%',
                        'isPositive' => $premiumGrowth >= 0
                    ],
                    [
                        'title' => 'Tổng doanh thu',
                        'value' => '$' . number_format($totalRevenue, 2),
                        'change' => ($revenueGrowth >= 0 ? '+' : '') . $revenueGrowth . '%',
                        'isPositive' => $revenueGrowth >= 0
                    ]
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi lấy thống kê: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy dữ liệu biểu đồ doanh thu theo tháng
     */
    public function getRevenueChart()
    {
        try {
            $revenueData = [];
            $subscriptionData = [];
            
            // Lấy dữ liệu 6 tháng gần nhất
            for ($i = 5; $i >= 0; $i--) {
                $date = Carbon::now()->subMonths($i);
                $monthYear = $date->format('Y-m');
                $monthName = 'T' . $date->month;
                
                // Doanh thu từ thanh toán
                $revenue = SubscriptionPayment::where('status', 'completed')
                    ->whereMonth('payment_date', $date->month)
                    ->whereYear('payment_date', $date->year)
                    ->sum('amount');
                
                // Số lượng subscription mới
                $newSubscriptions = Subscription::whereMonth('start_date', $date->month)
                    ->whereYear('start_date', $date->year)
                    ->count();
                
                $revenueData[] = [
                    'month' => $monthName,
                    'revenue' => (float) $revenue,
                    'subscriptions' => $newSubscriptions
                ];
            }

            return response()->json([
                'success' => true,
                'data' => $revenueData
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi lấy dữ liệu biểu đồ doanh thu: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy dữ liệu phân bổ người dùng theo độ tuổi
     */
    public function getUserAgeDistribution()
    {
        try {
            $currentYear = Carbon::now()->year;
            
            // Tính độ tuổi và phân nhóm - chỉ tính user có role artist, creator, user
            $ageGroups = DB::table('users')
                ->whereIn('role', ['artist', 'creator', 'user'])
                ->select(
                    DB::raw("
                        CASE 
                            WHEN date_of_birth IS NULL THEN 'Không xác định'
                            WHEN ({$currentYear} - YEAR(date_of_birth)) < 18 THEN 'Dưới 18'
                            WHEN ({$currentYear} - YEAR(date_of_birth)) BETWEEN 18 AND 24 THEN '18-24'
                            WHEN ({$currentYear} - YEAR(date_of_birth)) BETWEEN 25 AND 34 THEN '25-34'
                            WHEN ({$currentYear} - YEAR(date_of_birth)) BETWEEN 35 AND 44 THEN '35-44'
                            WHEN ({$currentYear} - YEAR(date_of_birth)) BETWEEN 45 AND 54 THEN '45-54'
                            ELSE '55+'
                        END as age_group
                    "),
                    DB::raw('COUNT(*) as count')
                )
                ->groupBy('age_group')
                ->get();

            $totalUsers = $ageGroups->sum('count');
            $colors = [
                'Dưới 18' => '#FF6384',
                '18-24' => '#36A2EB', 
                '25-34' => '#FFCE56',
                '35-44' => '#4BC0C0',
                '45-54' => '#9966FF',
                '55+' => '#FF9F40',
                'Không xác định' => '#C9CBCF'
            ];

            $distributionData = $ageGroups->map(function ($group) use ($totalUsers, $colors) {
                $percentage = $totalUsers > 0 ? round(($group->count / $totalUsers) * 100, 1) : 0;
                return [
                    'type' => $group->age_group,
                    'percentage' => $percentage,
                    'count' => $group->count,
                    'color' => $colors[$group->age_group] ?? '#C9CBCF'
                ];
            })->toArray();

            return response()->json([
                'success' => true,
                'data' => $distributionData
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi lấy phân bổ độ tuổi: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy dữ liệu tăng trưởng người dùng theo tháng (Bar Chart)
     */
    public function getUserGrowthChart()
    {
        try {
            $growthData = [];
            
            // Lấy dữ liệu 6 tháng gần nhất
            for ($i = 5; $i >= 0; $i--) {
                $date = Carbon::now()->subMonths($i);
                $monthName = 'T' . $date->month;
                
                // Số người dùng mới trong tháng - chỉ tính user có role artist, creator, user
                $newUsers = User::whereIn('role', ['artist', 'creator', 'user'])
                    ->whereMonth('created_at', $date->month)
                    ->whereYear('created_at', $date->year)
                    ->count();
                
                // Số nghệ sĩ mới trong tháng  
                $newArtists = Artist::whereMonth('created_at', $date->month)
                    ->whereYear('created_at', $date->year)
                    ->count();
                
                // Số creator mới trong tháng
                $newCreators = Creator::whereMonth('created_at', $date->month)
                    ->whereYear('created_at', $date->year)
                    ->count();

                $growthData[] = [
                    'month' => $monthName,
                    'users' => $newUsers,
                    'artists' => $newArtists,
                    'creators' => $newCreators
                ];
            }

            return response()->json([
                'success' => true,
                'data' => $growthData
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi lấy dữ liệu tăng trưởng: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy chi tiết artist/creator theo ID
     */
    public function getArtistDetail($id)
    {
        try {
            // Thử tìm trong bảng artists trước
            $artist = Artist::find($id);
            if ($artist) {
                $data = [
                    'id' => $artist->artist_id,
                    'name' => $artist->name,
                    'bio' => $artist->bio,
                    'profile_image_url' => $artist->profile_image_url,
                    'header_image_url' => $artist->header_image_url,
                    'verified' => $artist->verified,
                    'created_at' => $artist->created_at,
                    'updated_at' => $artist->updated_at,
                    'type' => 'artist',
                    'display_type' => 'Artist'
                ];

                return response()->json([
                    'success' => true,
                    'data' => $data
                ]);
            }

            // Nếu không tìm thấy artist, thử tìm creator
            $creator = Creator::find($id);
            if ($creator) {
                $data = [
                    'id' => $creator->creator_id,
                    'name' => $creator->creator_name,
                    'bio' => $creator->description,
                    'profile_image_url' => $creator->creator_avata_url,
                    'header_image_url' => null,
                    'verified' => false,
                    'created_at' => $creator->created_at,
                    'updated_at' => $creator->updated_at,
                    'type' => 'creator',
                    'display_type' => 'Creator'
                ];

                return response()->json([
                    'success' => true,
                    'data' => $data
                ]);
            }

            return response()->json([
                'success' => false,
                'message' => 'Không tìm thấy artist hoặc creator'
            ], 404);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi lấy chi tiết artist/creator',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Đổi mật khẩu cho admin
     */
    public function changePassword(Request $request)
    {
        try {
            // Validate input
            $request->validate([
                'current_password' => 'required|string',
                'new_password' => 'required|string|min:8|confirmed',
            ], [
                'current_password.required' => 'Vui lòng nhập mật khẩu hiện tại',
                'new_password.required' => 'Vui lòng nhập mật khẩu mới',
                'new_password.min' => 'Mật khẩu mới phải có ít nhất 8 ký tự',
                'new_password.confirmed' => 'Xác nhận mật khẩu không khớp',
            ]);

            $user = Auth::user();
            
            // Debug logging
            Log::info('AdminController::changePassword', [
                'user_id' => $user->user_id,
                'user_email' => $user->email,
                'user_role' => $user->role,
                'current_password_input' => $request->current_password,
                'password_hash_exists' => !empty($user->password_hash),
                'password_hash_length' => strlen($user->password_hash ?? ''),
            ]);
            
            // Kiểm tra user có phải admin không
            if ($user->role !== 'admin') {
                return response()->json([
                    'success' => false,
                    'message' => 'Chỉ admin mới được đổi mật khẩu'
                ], 403);
            }

            // Kiểm tra mật khẩu hiện tại
            $passwordCheck = Hash::check($request->current_password, $user->password_hash);
            Log::info('Password check result', [
                'password_check' => $passwordCheck,
                'input_password' => $request->current_password,
                'stored_hash' => substr($user->password_hash, 0, 20) . '...',
            ]);
            
            if (!$passwordCheck) {
                return response()->json([
                    'success' => false,
                    'message' => 'Mật khẩu hiện tại không đúng'
                ], 400);
            }

            // Cập nhật mật khẩu mới
            $user->password_hash = Hash::make($request->new_password);
            $user->save();

            return response()->json([
                'success' => true,
                'message' => 'Đổi mật khẩu thành công'
            ]);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Dữ liệu không hợp lệ',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('AdminController::changePassword error', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'user_id' => Auth::id()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Có lỗi xảy ra khi đổi mật khẩu'
            ], 500);
        }
    }
} 