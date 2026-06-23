<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\TrackReport;
use App\Models\TrackViolation;
use App\Models\TrackRestorationHistory;
use App\Models\Track;
use App\Models\Admin;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Validator;

class TrackReportController extends Controller
{
    /**
     * Lấy danh sách báo cáo vi phạm (cho admin)
     */
    public function getReports(Request $request)
    {
        try {
            $query = TrackReport::with(['user', 'track', 'admin'])
                ->orderBy('report_date', 'desc');

            // Filter theo status nếu có
            if ($request->has('status') && $request->status !== 'all') {
                $query->where('status', $request->status);
            }

            // Filter theo reason nếu có
            if ($request->has('reason') && $request->reason !== 'all') {
                $query->where('reason', $request->reason);
            }

            // Search theo track title hoặc user name
            if ($request->has('search') && !empty($request->search)) {
                $search = $request->search;
                $query->whereHas('track', function($q) use ($search) {
                    $q->where('title', 'like', "%{$search}%");
                })->orWhereHas('user', function($q) use ($search) {
                    $q->where('display_name', 'like', "%{$search}%");
                });
            }

            $reports = $query->paginate(15);

            return response()->json([
                'success' => true,
                'data' => $reports
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi lấy danh sách báo cáo: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy chi tiết báo cáo
     */
    public function getReportDetail($reportId)
    {
        try {
            $report = TrackReport::with(['user', 'track.artists', 'admin'])
                ->where('report_id', $reportId)
                ->first();

            if (!$report) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không tìm thấy báo cáo'
                ], 404);
            }

            return response()->json([
                'success' => true,
                'data' => $report
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi lấy chi tiết báo cáo: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Ban track (Cấm bài hát)
     */
    public function banTrack(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'report_id' => 'required|exists:track_reports,report_id',
            'violation_type' => 'required|in:copyright,inappropriate_content,spam,hate_speech,violence,other',
            'action_type' => 'required|in:warning,temporary_ban,permanent_ban,content_removal',
            'violation_details' => 'required|string|max:1000',
            'action_reason' => 'required|string|max:1000',
            'ban_duration_days' => 'nullable|integer|min:1'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Dữ liệu không hợp lệ',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            DB::beginTransaction();

            // Lấy thông tin báo cáo
            $report = TrackReport::findOrFail($request->report_id);
            $track = Track::with('artists')->findOrFail($report->track_id);

            // Lấy thông tin admin đang đăng nhập
            $currentUser = Auth::user();
            if (!$currentUser || $currentUser->role !== 'admin') {
                return response()->json([
                    'success' => false,
                    'message' => 'Không có quyền thực hiện hành động này'
                ], 403);
            }
            
            // Tìm admin_id từ bảng admin dựa trên email của user
            $admin = \App\Models\Admin::where('email', $currentUser->email)->first();
            if (!$admin) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không tìm thấy thông tin admin'
                ], 403);
            }
            
            $adminId = $admin->admin_id;

            // Tạo vi phạm mới
            $violation = new TrackViolation();
            $violation->track_id = $track->track_id;
            $violation->report_id = $report->report_id;
            $violation->violation_type = $request->violation_type;
            $violation->action_type = $request->action_type;
            $violation->violation_details = $request->violation_details;
            $violation->actioned_by = $adminId;
            $violation->action_reason = $request->action_reason;
            $violation->is_active = true;

            // Xử lý thời gian ban nếu có
            if ($request->action_type === 'temporary_ban' && $request->ban_duration_days) {
                $violation->ban_start_date = now();
                $violation->ban_end_date = now()->addDays((int) $request->ban_duration_days);
            } elseif ($request->action_type === 'permanent_ban') {
                $violation->ban_start_date = now();
                $violation->ban_end_date = null;
            }

            $violation->save();

            // Cập nhật track - set is_published = false
            $track->is_published = false;
            $track->save();

            // Cập nhật status cho TẤT CẢ báo cáo liên quan đến track này
            $resolutionNote = "Track đã bị cấm do vi phạm: " . $request->violation_details;
            TrackReport::where('track_id', $track->track_id)
                ->where('status', 'pending')
                ->update([
                    'status' => 'resolved_valid',
                    'resolved_at' => now(),
                    'resolved_by' => $adminId,
                    'resolution_note' => $resolutionNote
                ]);

            // Tạo thông báo cho nghệ sĩ về việc track bị ban
            \App\Models\ReportNotification::createTrackBannedNotification($track, $violation, $admin);

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Đã cấm track thành công',
                'data' => [
                    'violation' => $violation,
                    'track' => $track,
                    'report' => $report
                ]
            ]);

        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi cấm track: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy danh sách track đã bị ban
     */
    public function getBannedTracks(Request $request)
    {
        try {
            $query = TrackViolation::with(['track', 'report', 'admin'])
                ->active()
                ->whereIn('action_type', ['temporary_ban', 'permanent_ban', 'content_removal'])
                ->orderBy('violation_date', 'desc');

            // Filter theo violation_type nếu có
            if ($request->has('violation_type') && $request->violation_type !== 'all') {
                $query->where('violation_type', $request->violation_type);
            }

            // Search theo track title
            if ($request->has('search') && !empty($request->search)) {
                $search = $request->search;
                $query->whereHas('track', function($q) use ($search) {
                    $q->where('title', 'like', "%{$search}%");
                });
            }

            $violations = $query->paginate(15);

            return response()->json([
                'success' => true,
                'data' => $violations
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi lấy danh sách track bị ban: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Khôi phục track
     */
    public function restoreTrack(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'violation_id' => 'required|exists:track_violations,violation_id',
            'restoration_reason' => 'required|string|max:1000',
            'restoration_notes' => 'nullable|string|max:1000'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Dữ liệu không hợp lệ',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            DB::beginTransaction();

            // Lấy thông tin vi phạm
            $violation = TrackViolation::with('track.artists')->findOrFail($request->violation_id);
            
            // Lấy thông tin admin đang đăng nhập
            $currentUser = Auth::user();
            if (!$currentUser || $currentUser->role !== 'admin') {
                return response()->json([
                    'success' => false,
                    'message' => 'Không có quyền thực hiện hành động này'
                ], 403);
            }
            
            // Tìm admin_id từ bảng admin dựa trên email của user
            $admin = \App\Models\Admin::where('email', $currentUser->email)->first();
            if (!$admin) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không tìm thấy thông tin admin'
                ], 403);
            }
            
            $adminId = $admin->admin_id;

            // Tạo lịch sử khôi phục
            $restoration = new TrackRestorationHistory();
            $restoration->track_id = $violation->track_id;
            $restoration->violation_id = $violation->violation_id;
            $restoration->restored_by = $adminId;
            $restoration->restoration_reason = $request->restoration_reason;
            $restoration->restoration_notes = $request->restoration_notes;
            $restoration->restored_at = now(); // Set explicitly để tránh lỗi null
            $restoration->save();

            // Cập nhật violation - set is_active = false
            $violation->is_active = false;
            $violation->save();

            // Khôi phục track - set is_published = true
            $track = $violation->track;
            $track->is_published = true;
            $track->save();

            // Kiểm tra xem còn violation nào active cho track này không
            $remainingActiveViolations = TrackViolation::where('track_id', $track->track_id)
                ->where('is_active', true)
                ->count();

            // Nếu không còn violation nào active, cập nhật các báo cáo liên quan
            if ($remainingActiveViolations == 0) {
                $restorationNote = "Track đã được khôi phục: " . $request->restoration_reason;
                TrackReport::where('track_id', $track->track_id)
                    ->whereIn('status', ['resolved_valid'])
                    ->update([
                        'status' => 'resolved_invalid',
                        'resolved_at' => now(),
                        'resolved_by' => $adminId,
                        'resolution_note' => $restorationNote
                    ]);
            }

            // Tạo thông báo cho nghệ sĩ về việc track đã được khôi phục
            \App\Models\ReportNotification::createTrackRestoredNotification($track, $restoration, $admin);

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Đã khôi phục track thành công',
                'data' => [
                    'restoration' => $restoration,
                    'violation' => $violation,
                    'track' => $track
                ]
            ]);

        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi khôi phục track: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy lịch sử khôi phục
     */
    public function getRestorationHistory(Request $request)
    {
        try {
            $query = TrackRestorationHistory::with(['track', 'violation', 'admin'])
                ->orderBy('restored_at', 'desc');

            // Search theo track title
            if ($request->has('search') && !empty($request->search)) {
                $search = $request->search;
                $query->whereHas('track', function($q) use ($search) {
                    $q->where('title', 'like', "%{$search}%");
                });
            }

            $restorations = $query->paginate(15);

            return response()->json([
                'success' => true,
                'data' => $restorations
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi lấy lịch sử khôi phục: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Từ chối báo cáo (dismiss report)
     */
    public function dismissReport(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'report_id' => 'required|exists:track_reports,report_id',
            'resolution_note' => 'required|string|max:1000'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Dữ liệu không hợp lệ',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $report = TrackReport::findOrFail($request->report_id);
            
            // Lấy thông tin admin đang đăng nhập
            $currentUser = Auth::user();
            if (!$currentUser || $currentUser->role !== 'admin') {
                return response()->json([
                    'success' => false,
                    'message' => 'Không có quyền thực hiện hành động này'
                ], 403);
            }
            
            // Tìm admin_id từ bảng admin dựa trên email của user
            $admin = \App\Models\Admin::where('email', $currentUser->email)->first();
            if (!$admin) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không tìm thấy thông tin admin'
                ], 403);
            }
            
            $adminId = $admin->admin_id;

            // Cập nhật TẤT CẢ báo cáo liên quan đến track này
            TrackReport::where('track_id', $report->track_id)
                ->where('status', 'pending')
                ->update([
                    'status' => 'dismissed',
                    'resolved_at' => now(),
                    'resolved_by' => $adminId,
                    'resolution_note' => $request->resolution_note
                ]);

            return response()->json([
                'success' => true,
                'message' => 'Đã từ chối báo cáo thành công',
                'data' => $report
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi từ chối báo cáo: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Đánh dấu báo cáo đang được xem xét
     */
    public function markAsInvestigating(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'report_id' => 'required|exists:track_reports,report_id'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Dữ liệu không hợp lệ',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $report = TrackReport::findOrFail($request->report_id);
            
            // Lấy thông tin admin đang đăng nhập
            $currentUser = Auth::user();
            if (!$currentUser || $currentUser->role !== 'admin') {
                return response()->json([
                    'success' => false,
                    'message' => 'Không có quyền thực hiện hành động này'
                ], 403);
            }
            
            // Cập nhật báo cáo thành investigating
            $report->status = 'investigating';
            $report->save();

            return response()->json([
                'success' => true,
                'message' => 'Đã đánh dấu báo cáo đang được xem xét',
                'data' => $report
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi cập nhật báo cáo: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy thông báo về track cho nghệ sĩ hiện tại (bao gồm báo cáo và vi phạm)
     */
    public function getArtistNotifications(Request $request)
    {
        try {
            $currentUser = Auth::user();
            if (!$currentUser) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không có thông tin người dùng'
                ], 401);
            }

            // Tìm artist_id từ user hiện tại
            $artist = \App\Models\Artist::where('user_id', $currentUser->user_id)->first();
            if (!$artist) {
                return response()->json([
                    'success' => true,
                    'data' => []
                ]);
            }

            $notifications = collect();

            // 1. Lấy thông báo từ bảng report_notifications
            $reportNotifications = \App\Models\ReportNotification::with(['track', 'violation', 'restoration'])
                ->where('artist_id', $artist->artist_id)
                ->where('created_at', '>=', now()->subDays(30))
                ->orderBy('created_at', 'desc')
                ->get();

            $formattedReportNotifications = $reportNotifications->map(function($notification) {
                $baseData = [
                    'id' => $notification->notification_id,
                    'type' => $notification->notification_type,
                    'title' => $notification->title,
                    'message' => $notification->message,
                    'track_id' => $notification->track_id,
                    'track_title' => $notification->track->title ?? 'Unknown Track',
                    'created_at' => $notification->created_at,
                    'priority' => $notification->priority,
                    'is_read' => $notification->is_read,
                    'read' => $notification->is_read
                ];

                // Thêm dữ liệu specific cho từng loại thông báo
                if ($notification->additional_data) {
                    $baseData = array_merge($baseData, $notification->additional_data);
                }

                return $baseData;
            });

            // LUÔN LUÔN lấy cả track_reported notifications, không phụ thuộc vào report_notifications
            // 2. Lấy các track bị báo cáo chưa xử lý của nghệ sĩ này trong vòng 30 ngày gần đây
            $reports = \App\Models\TrackReport::with(['track', 'user'])
                ->whereHas('track.artists', function($query) use ($artist) {
                    $query->where('artists.artist_id', $artist->artist_id);
                })
                ->whereIn('status', ['pending', 'investigating'])
                ->where('report_date', '>=', now()->subDays(30))
                ->orderBy('report_date', 'desc')
                ->get();

            // Nhóm các báo cáo theo track_id để tránh spam thông báo
            $groupedReports = $reports->groupBy('track_id');

            $trackReportedNotifications = $groupedReports->map(function($trackReports, $trackId) {
                $latestReport = $trackReports->first();
                $reportCount = $trackReports->count();
                
                return [
                    'id' => $latestReport->report_id,
                    'type' => 'track_reported',
                    'title' => $latestReport->status === 'investigating' ? 'Track đang được xem xét' : 'Track bị báo cáo vi phạm',
                    'message' => $latestReport->status === 'investigating' 
                        ? "Track '{$latestReport->track->title}' đang được admin xem xét do có {$reportCount} báo cáo vi phạm"
                        : "Track '{$latestReport->track->title}' đã nhận được {$reportCount} báo cáo vi phạm và đang chờ admin xem xét",
                    'track_id' => $latestReport->track_id,
                    'track_title' => $latestReport->track->title,
                    'reason' => $latestReport->reason,
                    'report_count' => $reportCount,
                    'status' => $latestReport->status,
                    'created_at' => $latestReport->report_date,
                    'reporter_name' => $reportCount > 1 ? "{$reportCount} người dùng" : ($latestReport->user->display_name ?? 'Người dùng ẩn danh'),
                    'priority' => $latestReport->status === 'investigating' ? 'high' : 'medium',
                    'read' => false
                ];
            })->values();

            // Kết hợp CẢ HAI loại thông báo: từ report_notifications VÀ track_reported
            $allNotifications = $formattedReportNotifications
                ->concat($trackReportedNotifications)
                ->sortByDesc('created_at')
                ->values();

            return response()->json([
                'success' => true,
                'data' => $allNotifications
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi lấy thông báo: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Helper method để chuyển đổi action_type thành text
     */
    private function getActionTypeText($actionType)
    {
        $actionMap = [
            'warning' => 'cảnh báo',
            'temporary_ban' => 'cấm tạm thời',
            'permanent_ban' => 'cấm vĩnh viễn',
            'content_removal' => 'xóa nội dung'
        ];
        return $actionMap[$actionType] ?? $actionType;
    }

    /**
     * Helper method để chuyển đổi violation_type thành text
     */
    private function getViolationTypeText($violationType)
    {
        $violationMap = [
            'copyright' => 'vi phạm bản quyền',
            'inappropriate_content' => 'nội dung không phù hợp',
            'spam' => 'spam',
            'hate_speech' => 'ngôn từ thù địch',
            'violence' => 'bạo lực',
            'other' => 'vi phạm khác'
        ];
        return $violationMap[$violationType] ?? $violationType;
    }

    /**
     * Đánh dấu thông báo đã đọc
     */
    public function markNotificationAsRead(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'notification_id' => 'required|string',
            'type' => 'required|in:track_banned,track_reported,track_restored,track_under_review,track_warning'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Dữ liệu không hợp lệ',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $currentUser = Auth::user();
            if (!$currentUser) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không có thông tin người dùng'
                ], 401);
            }

            // Tìm artist_id từ user hiện tại
            $artist = \App\Models\Artist::where('user_id', $currentUser->user_id)->first();
            if (!$artist) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không tìm thấy thông tin nghệ sĩ'
                ], 404);
            }

            // Tìm thông báo trong bảng report_notifications trước
            $reportNotification = \App\Models\ReportNotification::where('notification_id', $request->notification_id)
                ->where('artist_id', $artist->artist_id)
                ->where('notification_type', $request->type)
                ->first();

            if ($reportNotification) {
                // Đánh dấu đã đọc trong bảng report_notifications
                $reportNotification->markAsRead();
                
                return response()->json([
                    'success' => true,
                    'message' => 'Đã đánh dấu thông báo đã đọc'
                ]);
            }

            // Nếu không tìm thấy trong report_notifications, fallback về cách cũ
            $found = false;

            if ($request->type === 'track_banned') {
                // Kiểm tra xem violation có thuộc về nghệ sĩ này không
                $violation = \App\Models\TrackViolation::with('track.artists')
                    ->where('violation_id', $request->notification_id)
                    ->whereHas('track.artists', function($query) use ($artist) {
                        $query->where('artists.artist_id', $artist->artist_id);
                    })
                    ->first();
                
                $found = !!$violation;
            } elseif ($request->type === 'track_reported') {
                // Kiểm tra xem report có thuộc về nghệ sĩ này không
                $report = \App\Models\TrackReport::with('track.artists')
                    ->where('report_id', $request->notification_id)
                    ->whereHas('track.artists', function($query) use ($artist) {
                        $query->where('artists.artist_id', $artist->artist_id);
                    })
                    ->first();
                
                $found = !!$report;
            }

            if (!$found) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không tìm thấy thông báo'
                ], 404);
            }

            // Tạo hoặc cập nhật bản ghi đánh dấu đã đọc
            // Tạm thời return success để không làm phức tạp database
            // Có thể mở rộng sau bằng cách tạo bảng notification_reads
            
            return response()->json([
                'success' => true,
                'message' => 'Đã đánh dấu thông báo đã đọc'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi đánh dấu thông báo: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Debug method để kiểm tra dữ liệu
     */
    public function debugNotifications(Request $request)
    {
        try {
            $currentUser = Auth::user();
            if (!$currentUser) {
                return response()->json([
                    'error' => 'No user found'
                ]);
            }

            // Debug user info
            $debug = [
                'user' => [
                    'user_id' => $currentUser->user_id,
                    'email' => $currentUser->email,
                    'role' => $currentUser->role
                ]
            ];

            // Tìm artist
            $artist = \App\Models\Artist::where('user_id', $currentUser->user_id)->first();
            if ($artist) {
                $debug['artist'] = [
                    'artist_id' => $artist->artist_id,
                    'name' => $artist->name,
                    'user_id' => $artist->user_id
                ];

                // Tìm tracks của artist
                $tracks = \App\Models\Track::whereHas('artists', function($query) use ($artist) {
                    $query->where('artists.artist_id', $artist->artist_id);
                })->get(['track_id', 'title']);

                $debug['tracks'] = $tracks->toArray();

                // Tìm violations
                $violations = \App\Models\TrackViolation::whereHas('track.artists', function($query) use ($artist) {
                    $query->where('artists.artist_id', $artist->artist_id);
                })->where('is_active', true)->get();

                $debug['violations'] = $violations->count();

                // Tìm reports
                $reports = \App\Models\TrackReport::whereHas('track.artists', function($query) use ($artist) {
                    $query->where('artists.artist_id', $artist->artist_id);
                })->whereIn('status', ['pending', 'investigating'])->get();

                $debug['reports'] = $reports->count();
            } else {
                $debug['artist'] = 'No artist found for this user';
            }

            return response()->json($debug);

        } catch (\Exception $e) {
            return response()->json([
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
        }
    }

    /**
     * Test method để tạo dữ liệu mẫu
     */
    public function createTestData(Request $request)
    {
        try {
            $currentUser = Auth::user();
            if (!$currentUser) {
                return response()->json(['error' => 'No user found']);
            }

            // Tìm artist
            $artist = \App\Models\Artist::where('user_id', $currentUser->user_id)->first();
            if (!$artist) {
                return response()->json(['error' => 'No artist found for this user']);
            }

            // Tìm track đầu tiên của artist
            $track = \App\Models\Track::whereHas('artists', function($query) use ($artist) {
                $query->where('artists.artist_id', $artist->artist_id);
            })->first();

            if (!$track) {
                return response()->json(['error' => 'No track found for this artist']);
            }

            // Tạo test report
            $report = new \App\Models\TrackReport();
            $report->user_id = $currentUser->user_id; // Tự báo cáo track của mình để test
            $report->track_id = $track->track_id;
            $report->reason = 'inappropriate_content';
            $report->additional_details = 'Test report for notification';
            $report->status = 'pending';
            $report->save();

            // Tạo test violation
            $admin = \App\Models\Admin::first(); // Lấy admin đầu tiên
            if ($admin) {
                $violation = new \App\Models\TrackViolation();
                $violation->track_id = $track->track_id;
                $violation->report_id = $report->report_id;
                $violation->violation_type = 'inappropriate_content';
                $violation->action_type = 'temporary_ban';
                $violation->violation_details = 'Test violation for notification';
                $violation->actioned_by = $admin->admin_id;
                $violation->action_reason = 'Test ban for notification system';
                $violation->ban_start_date = now();
                $violation->ban_end_date = now()->addDays(7);
                $violation->is_active = true;
                $violation->save();
            }

            return response()->json([
                'success' => true,
                'message' => 'Test data created',
                'data' => [
                    'artist_id' => $artist->artist_id,
                    'track_id' => $track->track_id,
                    'report_id' => $report->report_id,
                    'violation_id' => $violation->violation_id ?? null
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
        }
    }
} 