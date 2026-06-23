<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\TrackSubmission;
use App\Models\Track;
use App\Models\Artist;
use App\Models\User;
use App\Models\ContentApproval;
use App\Models\AdminAuditLog;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;
use Illuminate\Support\Str;
use App\Models\Podcast;
use App\Models\Creator;
use App\Models\TrackViolation;
use App\Models\TrackRestorationHistory;


class ContentModerationController extends Controller
{
    public function index(Request $request)
    {
        try {
            Log::info('ContentModerationController::index - Fetching pending submissions');
            
            // Lấy tham số phân trang từ request
            $page = $request->get('page', 1);
            $perPage = $request->get('per_page', 10);
            
            $submissions = TrackSubmission::with(['artist', 'submitter'])
                ->pending()
                ->orderBy('submitted_at', 'desc')
                ->paginate($perPage, ['*'], 'page', $page);

            Log::info('ContentModerationController::index - Found submissions', [
                'count' => $submissions->total(),
                'current_page' => $submissions->currentPage(),
                'total_pages' => $submissions->lastPage()
            ]);

            // Transform dữ liệu để match với format frontend mong đợi
            $submissions->getCollection()->transform(function ($submission) {
                return [
                    'submission_id' => $submission->submission_id,
                    'title' => $submission->title,
                    'artist_name' => $submission->artist->name ?? 'N/A',
                    'artist_id' => $submission->artist_id,
                    'submitted_at' => $submission->submitted_at,
                    'submitted_by' => $submission->submitter->email ?? 'N/A',
                    'duration' => $submission->duration,
                    'explicit' => $submission->explicit,
                    'genres' => $submission->metadata['genres'] ?? [],
                    'audio_url' => $submission->audio_url,
                    'trackimage_url' => $submission->trackimage_url,
                ];
            });

            return response()->json([
                'status' => 'success',
                'data' => $submissions
            ]);

        } catch (\Exception $e) {
            Log::error('Lỗi khi lấy danh sách submission', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Không thể lấy danh sách bài hát chờ duyệt'
            ], 500);
        }
    }

    public function approve(Request $request, $submissionId)
    {
        try {
            $submission = TrackSubmission::where('submission_id', $submissionId)
                ->where('status', 'pending')
                ->first();

            if (!$submission) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Submission không tồn tại hoặc đã được xử lý'
                ], 404);
            }

            DB::beginTransaction();

            // Tạo track thật từ submission data
            $track = Track::create([
                'title' => $submission->title,
                'audio_url' => $submission->audio_url,
                'trackimage_url' => $submission->trackimage_url,
                'duration' => $submission->duration,
                'isrc' => $submission->isrc,
                'explicit' => $submission->explicit,
                'is_published' => true,
                'moderation_status' => 'approved',
                'uploaded_by' => $submission->submitted_by,
                'submitted_for_approval_at' => $submission->submitted_at,
                'moderated_at' => now(),
                'moderated_by' => auth()->user()->user_id
            ]);

            // Liên kết track với artist qua bảng artist_tracks
            DB::table('artist_tracks')->insert([
                'artist_id' => $submission->artist_id,
                'track_id' => $track->track_id,
                'role' => 'primary'
            ]);

            // Xử lý genres
            if (isset($submission->metadata['genres']) && is_array($submission->metadata['genres'])) {
                foreach ($submission->metadata['genres'] as $genreName) {
                    if (empty($genreName)) continue;

                    // Tìm genre_id dựa trên tên genre
                    $genre = DB::table('genres')
                        ->where('name', $genreName)
                        ->where('type', 'track')
                        ->first();

                    if ($genre) {
                        // Thêm liên kết vào bảng track_genres
                        DB::table('track_genres')->insert([
                            'track_id' => $track->track_id,
                            'genre_id' => $genre->genre_id
                        ]);
                    } else {
                        // Tạo genre mới
                        $newGenreId = (string) Str::uuid();
                        DB::table('genres')->insert([
                            'genre_id' => $newGenreId,
                            'name' => $genreName,
                            'type' => 'track',
                            'created_at' => now()
                        ]);

                        DB::table('track_genres')->insert([
                            'track_id' => $track->track_id,
                            'genre_id' => $newGenreId
                        ]);
                    }
                }
            }

            // Xử lý featured artists
            if (isset($submission->metadata['featured_artists']) && is_array($submission->metadata['featured_artists'])) {
                foreach ($submission->metadata['featured_artists'] as $featuredArtist) {
                    if (!empty($featuredArtist['artist_id'])) {
                        $artist = Artist::find($featuredArtist['artist_id']);
                        if ($artist) {
                            DB::table('artist_tracks')->insert([
                                'artist_id' => $featuredArtist['artist_id'],
                                'track_id' => $track->track_id,
                                'role' => $featuredArtist['role'] ?? 'featured'
                            ]);
                        }
                    }
                }
            }

            // Cập nhật submission thành approved
            $submission->update([
                'status' => 'approved',
                'reviewed_at' => now(),
                'reviewed_by' => auth()->user()->user_id
            ]);

            DB::commit();

            return response()->json([
                'status' => 'success',
                'message' => 'Track đã được phê duyệt thành công',
                'track' => [
                    'track_id' => $track->track_id,
                    'title' => $track->title
                ]
            ]);

        } catch (\Exception $e) {
            DB::rollback();
            
            Log::error('Lỗi khi phê duyệt submission', [
                'submission_id' => $submissionId,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Không thể phê duyệt bài hát'
            ], 500);
        }
    }

    public function reject(Request $request, $submissionId)
    {
        try {
            $submission = TrackSubmission::where('submission_id', $submissionId)
                ->where('status', 'pending')
                ->first();

            if (!$submission) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Submission không tồn tại hoặc đã được xử lý'
                ], 404);
            }

            // Xóa submission
            $submission->delete();

            return response()->json([
                'status' => 'success',
                'message' => 'Bài hát đã bị từ chối và xóa khỏi hệ thống'
            ]);

        } catch (\Exception $e) {
            Log::error('Lỗi khi từ chối submission', [
                'submission_id' => $submissionId,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Không thể từ chối bài hát'
            ], 500);
        }
    }

    public function getStatistics()
    {
        try {
            $pending = TrackSubmission::pending()->count();
            $approved = TrackSubmission::approved()->count();
            $rejected = TrackSubmission::rejected()->count();
            $totalTracks = Track::count();

            return response()->json([
                'status' => 'success',
                'data' => [
                    'pending_submissions' => $pending,
                    'approved_submissions' => $approved,
                    'rejected_submissions' => $rejected,
                    'total_tracks' => $totalTracks
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Lỗi khi lấy thống kê', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Không thể lấy thống kê'
            ], 500);
        }
    }


    public function getPendingContent(Request $request)
    {
        try {
            $user = auth()->user();
            
            if (!$user || $user->role !== 'admin') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Bạn không có quyền truy cập'
                ], 403);
            }

            $query = Track::with(['uploader', 'artists'])
                ->where('moderation_status', 'pending')
                ->orderBy('submitted_for_approval_at', 'desc');

            $perPage = $request->get('per_page', 20);
            $tracks = $query->paginate($perPage);

            $tracks->getCollection()->transform(function ($track) {
                // Lấy artist chính của track
                $primaryArtist = $track->artists->where('pivot.role', 'primary')->first();
                
                return [
                    'approval_id' => $track->track_id, // Sử dụng track_id làm approval_id
                    'content_type' => 'track',
                    'content_id' => $track->track_id,
                    'status' => $track->moderation_status,
                    'submitted_at' => $track->submitted_for_approval_at,
                    'reviewed_at' => $track->moderated_at,
                    'rejection_reason' => $track->rejection_reason,
                    'track_info' => [
                        'track_id' => $track->track_id,
                        'title' => $track->title,
                        'duration' => $track->duration,
                        'audio_url' => $track->audio_url,
                        'trackimage_url' => $track->trackimage_url,
                        'explicit' => $track->explicit,
                        'created_at' => $track->created_at
                    ],
                    'artist_info' => $primaryArtist ? [
                        'artist_id' => $primaryArtist->artist_id,
                        'name' => $primaryArtist->name,
                        'verified' => $primaryArtist->verified,
                        'profile_image_url' => $primaryArtist->profile_image_url
                    ] : null,
                    'submitter_info' => $track->uploader ? [
                        'user_id' => $track->uploader->user_id,
                        'display_name' => $track->uploader->display_name,
                        'email' => $track->uploader->email
                    ] : null
                ];
            });

            return response()->json([
                'status' => 'success',
                'data' => $tracks
            ]);

        } catch (\Exception $e) {
            Log::error('Error getting pending content: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Không thể lấy danh sách nội dung chờ duyệt'
            ], 500);
        }
    }

    public function approveContent(Request $request, $trackId)
    {
        try {
            $user = auth()->user();
            
            if (!$user || $user->role !== 'admin') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Bạn không có quyền thực hiện hành động này'
                ], 403);
            }

            $track = Track::find($trackId);
            
            if (!$track) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Không tìm thấy track'
                ], 404);
            }

            if ($track->moderation_status !== 'pending') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Track này đã được xử lý rồi'
                ], 400);
            }

            DB::beginTransaction();

            // Cập nhật trạng thái track
            $track->update([
                'moderation_status' => 'approved',
                'is_published' => true,
                'moderated_at' => now(),
                'moderated_by' => $user->user_id,
                'rejection_reason' => null
            ]);

            // Log audit - tìm admin_id từ bảng admin
            $admin = \App\Models\Admin::where('email', $user->email)->first();
            if ($admin) {
                AdminAuditLog::createLog(
                    $admin->admin_id,
                    'approve_track',
                    'track',
                    $track->track_id,
                    [
                        'track_title' => $track->title,
                        'action' => 'approved'
                    ]
                );
            }

            DB::commit();

            return response()->json([
                'status' => 'success',
                'message' => 'Track đã được phê duyệt thành công'
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Error approving track: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Không thể phê duyệt track'
            ], 500);
        }
    }

    public function rejectContent(Request $request, $trackId)
    {
        try {
            $user = auth()->user();
            
            if (!$user || $user->role !== 'admin') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Bạn không có quyền thực hiện hành động này'
                ], 403);
            }

            $request->validate([
                'rejection_reason' => 'required|string|max:1000'
            ]);

            $track = Track::find($trackId);
            
            if (!$track) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Không tìm thấy track'
                ], 404);
            }

            if ($track->moderation_status !== 'pending') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Track này đã được xử lý rồi'
                ], 400);
            }

            DB::beginTransaction();

            // Cập nhật trạng thái track
            $track->update([
                'moderation_status' => 'rejected',
                'is_published' => false,
                'moderated_at' => now(),
                'moderated_by' => $user->user_id,
                'rejection_reason' => $request->rejection_reason
            ]);

            // Log audit - tìm admin_id từ bảng admin
            $admin = \App\Models\Admin::where('email', $user->email)->first();
            if ($admin) {
                AdminAuditLog::createLog(
                    $admin->admin_id,
                    'reject_track',
                    'track',
                    $track->track_id,
                    [
                        'track_title' => $track->title,
                        'action' => 'rejected',
                        'reason' => $request->rejection_reason
                    ]
                );
            }

            DB::commit();

            return response()->json([
                'status' => 'success',
                'message' => 'Track đã bị từ chối'
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Error rejecting track: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Không thể từ chối track'
            ], 500);
        }
    }

    public function getApprovalStats(Request $request)
    {
        try {
            $user = auth()->user();
            
            if (!$user || $user->role !== 'admin') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Bạn không có quyền truy cập'
                ], 403);
            }

            $stats = [
                'pending' => Track::where('moderation_status', 'pending')->count(),
                'approved_today' => Track::where('moderation_status', 'approved')
                    ->whereDate('moderated_at', today())
                    ->count(),
                'rejected_today' => Track::where('moderation_status', 'rejected')
                    ->whereDate('moderated_at', today())
                    ->count(),
                'total_approved' => Track::where('moderation_status', 'approved')->count(),
                'total_rejected' => Track::where('moderation_status', 'rejected')->count()
            ];

            return response()->json([
                'status' => 'success',
                'data' => $stats
            ]);

        } catch (\Exception $e) {
            Log::error('Error getting approval stats: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Không thể lấy thống kê'
            ], 500);
        }
    }

    /**
     * Lấy lịch sử xét duyệt track từ bảng track_submissions
     */
    public function getTrackApprovalHistory(Request $request)
    {
        try {
            $user = auth()->user();
            
            if (!$user || $user->role !== 'admin') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Bạn không có quyền truy cập'
                ], 403);
            }

            // Lấy các tham số từ request
            $status = $request->input('status', 'all');
            $perPage = $request->input('perPage', 10);
            $page = $request->input('page', 1);
            $search = $request->input('search', '');
            $dateFrom = $request->input('dateFrom');
            $dateTo = $request->input('dateTo');
            
            Log::info('Admin fetching track approval history', [
                'status' => $status,
                'page' => $page,
                'perPage' => $perPage,
                'search' => $search,
                'dateFrom' => $dateFrom,
                'dateTo' => $dateTo,
                'admin_id' => $user->user_id
            ]);
            
            // Tạo query - chỉ lấy những submission đã được xét duyệt (có reviewed_at)
            $query = TrackSubmission::with(['artist', 'submitter', 'reviewer'])
                ->whereNotNull('reviewed_at');
            
            // Lọc theo trạng thái
            if ($status && $status !== 'all') {
                $query->where('status', $status);
            }
            
            // Lọc theo ngày xét duyệt
            if ($dateFrom) {
                $query->whereDate('reviewed_at', '>=', $dateFrom);
            }
            
            if ($dateTo) {
                $query->whereDate('reviewed_at', '<=', $dateTo);
            }
            
            // Tìm kiếm theo title, artist name hoặc submitter
            if ($search) {
                $query->where(function($q) use ($search) {
                    $q->where('title', 'like', "%{$search}%")
                      ->orWhereHas('artist', function($artistQuery) use ($search) {
                          $artistQuery->where('name', 'like', "%{$search}%");
                      })
                      ->orWhereHas('submitter', function($userQuery) use ($search) {
                          $userQuery->where('email', 'like', "%{$search}%")
                                  ->orWhere('display_name', 'like', "%{$search}%");
                      });
                });
            }
            
            // Sắp xếp theo ngày xét duyệt mới nhất
            $query->orderBy('reviewed_at', 'desc');
            
            // Thực hiện truy vấn với phân trang
            $submissions = $query->paginate($perPage, ['*'], 'page', $page);
            
            // Định dạng kết quả trả về
            $formattedSubmissions = $submissions->map(function ($submission) {
                $submitterName = $submission->submitter 
                    ? ($submission->submitter->display_name ?: $submission->submitter->email)
                    : 'Unknown';
                    
                $reviewerName = $submission->reviewer 
                    ? ($submission->reviewer->display_name ?: $submission->reviewer->email)
                    : 'Unknown';
                
                $artistName = $submission->artist 
                    ? $submission->artist->name
                    : 'Unknown Artist';
                
                return [
                    'submission_id' => $submission->submission_id,
                    'title' => $submission->title,
                    'artist_name' => $artistName,
                    'submitter_name' => $submitterName,
                    'submitter_email' => $submission->submitter ? $submission->submitter->email : '',
                    'duration' => $submission->duration,
                    'explicit' => $submission->explicit,
                    'status' => $submission->status,
                    'status_text' => $submission->status === 'approved' ? 'Đã duyệt' : 'Từ chối',
                    'submitted_at' => $submission->submitted_at->format('d/m/Y H:i:s'),
                    'reviewed_at' => $submission->reviewed_at->format('d/m/Y H:i:s'),
                    'reviewer_name' => $reviewerName,
                    'audio_url' => $submission->audio_url,
                    'trackimage_url' => $submission->trackimage_url,
                    'genres' => $submission->metadata['genres'] ?? [],
                    'rejection_reason' => $submission->rejection_reason
                ];
            });
            
            return response()->json([
                'data' => $formattedSubmissions,
                'total' => $submissions->total(),
                'per_page' => $submissions->perPage(),
                'current_page' => $submissions->currentPage(),
                'last_page' => $submissions->lastPage(),
                'from' => $submissions->firstItem(),
                'to' => $submissions->lastItem()
            ]);
            
        } catch (\Exception $e) {
            Log::error('Error fetching track approval history: ' . $e->getMessage());
            Log::error($e->getTraceAsString());
            return response()->json([
                'status' => 'error',
                'message' => 'Đã xảy ra lỗi khi lấy lịch sử xét duyệt track',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy danh sách tracks và podcasts của nghệ sĩ và creator
     */
    public function getContent(Request $request)
    {
        try {
            $contentType = $request->get('content_type', 'all'); // 'track', 'podcast', 'all'
            $status = $request->get('status', 'all'); // 'active', 'banned', 'all'
            $search = $request->get('search', '');
            $page = $request->get('page', 1);
            $perPage = $request->get('per_page', 12);

            $results = [];

            // Lấy tracks
            if ($contentType === 'all' || $contentType === 'track') {
                $tracksQuery = Track::with(['artists', 'violations' => function($query) {
                    $query->where('is_active', true);
                }])
                ->when($search, function($query, $search) {
                    $query->where('title', 'like', "%{$search}%");
                })
                ->when($status === 'banned', function($query) {
                    $query->where('is_published', false);
                })
                ->when($status === 'active', function($query) {
                    $query->where('is_published', true);
                });

                // Lấy tất cả tracks (không phân trang ngay) để merge với podcasts
                $tracks = $tracksQuery->get();
                
                foreach ($tracks as $track) {
                    $isBanned = !$track->is_published;
                    $activeViolation = $track->violations->where('is_active', true)->first();
                    
                    $results[] = [
                        'id' => $track->track_id,
                        'type' => 'track',
                        'title' => $track->title,
                        'image_url' => $track->trackimage_url,
                        'duration' => $track->duration,
                        'explicit' => $track->explicit,
                        'created_at' => $track->created_at,
                        'status' => $isBanned ? 'banned' : 'active',
                        'owner' => [
                            'type' => 'artist',
                            'name' => $track->artists->first()?->name ?? 'Unknown Artist',
                            'id' => $track->artists->first()?->artist_id ?? null
                        ],
                        'ban_info' => $activeViolation
                    ];
                }
            }

            // Lấy podcasts - chỉ lấy published, không lấy draft
            if ($contentType === 'all' || $contentType === 'podcast') {
                $podcastsQuery = Podcast::with(['creator'])
                ->where('status', '!=', 'draft') // Loại bỏ draft podcasts
                ->when($search, function($query, $search) {
                    $query->where('title', 'like', "%{$search}%");
                })
                ->when($status === 'banned', function($query) {
                    $query->where('status', 'banned');
                })
                ->when($status === 'active', function($query) {
                    $query->where('status', 'published');
                })
                ->when($status === 'all', function($query) {
                    $query->whereIn('status', ['published', 'banned']); // Chỉ lấy published và banned, không lấy draft
                });

                // Lấy tất cả podcasts (không phân trang ngay) để merge với tracks
                $podcasts = $podcastsQuery->get();
                
                foreach ($podcasts as $podcast) {
                    $results[] = [
                        'id' => $podcast->podcast_id,
                        'type' => 'podcast',
                        'title' => $podcast->title,
                        'image_url' => $podcast->podcast_image_url,
                        'duration' => $podcast->duration,
                        'explicit' => $podcast->explicit,
                        'created_at' => $podcast->release_date,
                        'status' => $podcast->status === 'banned' ? 'banned' : 'active',
                        'owner' => [
                            'type' => 'creator',
                            'name' => $podcast->creator?->creator_name ?? 'Unknown Creator',
                            'id' => $podcast->creator?->creator_id ?? null
                        ],
                        'ban_info' => null
                    ];
                }
            }

            // Sắp xếp kết quả theo thời gian tạo
            usort($results, function($a, $b) {
                return strtotime($b['created_at']) - strtotime($a['created_at']);
            });

            // Phân trang thủ công cho kết quả đã merge
            $total = count($results);
            $offset = ($page - 1) * $perPage;
            $paginatedResults = array_slice($results, $offset, $perPage);

            return response()->json([
                'success' => true,
                'data' => [
                    'data' => $paginatedResults,
                    'current_page' => (int)$page,
                    'per_page' => (int)$perPage,
                    'total' => $total,
                    'last_page' => ceil($total / $perPage)
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('ContentModerationController::getContent - Error: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi lấy danh sách nội dung: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Ban track
     */
    public function banTrack(Request $request)
    {
        try {
            $request->validate([
                'track_id' => 'required|string|exists:tracks,track_id',
                'violation_type' => 'required|in:copyright,inappropriate_content,spam,hate_speech,violence,other',
                'action_type' => 'required|in:warning,temporary_ban,permanent_ban,content_removal',
                'violation_details' => 'required|string',
                'action_reason' => 'required|string',
                'ban_duration_days' => 'nullable|integer|min:1'
            ]);

            // Lấy thông tin admin đang đăng nhập
            $currentUser = auth()->user();
            
            // Debug logging
            Log::info('ContentModerationController::banTrack - User authentication check', [
                'user_exists' => !!$currentUser,
                'user_id' => $currentUser ? $currentUser->user_id : null,
                'user_email' => $currentUser ? $currentUser->email : null,
                'user_role' => $currentUser ? $currentUser->role : null,
                'is_admin' => $currentUser && $currentUser->role === 'admin'
            ]);
            
            if (!$currentUser) {
                return response()->json([
                    'success' => false,
                    'message' => 'Bạn cần đăng nhập để thực hiện hành động này'
                ], 401);
            }
            
            if ($currentUser->role !== 'admin') {
                return response()->json([
                    'success' => false,
                    'message' => 'Bạn không có quyền thực hiện hành động này. Role hiện tại: ' . $currentUser->role
                ], 403);
            }
            
            // Tìm admin_id từ bảng admin dựa trên email của user
            $admin = \App\Models\Admin::where('email', $currentUser->email)->first();
            
            Log::info('ContentModerationController::banTrack - Admin lookup', [
                'admin_found' => !!$admin,
                'admin_id' => $admin ? $admin->admin_id : null,
                'admin_email' => $admin ? $admin->email : null,
                'search_email' => $currentUser->email
            ]);
            
            // Nếu không tìm thấy admin record, sử dụng user_id làm admin_id tạm thời
            $adminId = $admin ? $admin->admin_id : $currentUser->user_id;

            DB::beginTransaction();

            // Tạo violation record
            $violation = TrackViolation::create([
                'violation_id' => Str::uuid(),
                'track_id' => $request->track_id,
                'violation_type' => $request->violation_type,
                'action_type' => $request->action_type,
                'violation_details' => $request->violation_details,
                'violation_date' => now(),
                'actioned_by' => $adminId,
                'action_reason' => $request->action_reason,
                'ban_start_date' => now(),
                'ban_end_date' => $request->ban_duration_days ? now()->addDays((int) $request->ban_duration_days) : null,
                'is_active' => true
            ]);

            // Cập nhật trạng thái track - set is_published = 0
            $track = Track::findOrFail($request->track_id);
            $track->update(['is_published' => false]);

            Log::info('Track banned successfully', [
                'track_id' => $request->track_id,
                'track_title' => $track->title,
                'violation_id' => $violation->violation_id,
                'admin_id' => $adminId
            ]);

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Track đã được ban thành công',
                'data' => $violation
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi ban track: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Ban podcast
     */
    public function banPodcast(Request $request)
    {
        try {
            $request->validate([
                'podcast_id' => 'required|string|exists:podcast,podcast_id',
                'reason' => 'required|string'
            ]);

            // Lấy thông tin admin đang đăng nhập
            $currentUser = auth()->user();
            
            if (!$currentUser) {
                return response()->json([
                    'success' => false,
                    'message' => 'Bạn cần đăng nhập để thực hiện hành động này'
                ], 401);
            }
            
            if ($currentUser->role !== 'admin') {
                return response()->json([
                    'success' => false,
                    'message' => 'Bạn không có quyền thực hiện hành động này'
                ], 403);
            }

            DB::beginTransaction();

            // Cập nhật trạng thái podcast
            $podcast = Podcast::find($request->podcast_id);
            if (!$podcast) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không tìm thấy podcast'
                ], 404);
            }

            $podcast->update([
                'status' => 'banned',
                'ban_reason' => $request->reason,
                'banned_at' => now(),
                'banned_by' => $currentUser->user_id
            ]);

            // Log audit - tìm admin_id từ bảng admin
            $admin = \App\Models\Admin::where('email', $currentUser->email)->first();
            if ($admin) {
                AdminAuditLog::createLog(
                    $admin->admin_id,
                    'ban_podcast',
                    'podcast',
                    $podcast->podcast_id,
                    [
                        'podcast_title' => $podcast->title,
                        'reason' => $request->reason
                    ]
                );
            }

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Podcast đã được ban thành công'
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Error banning podcast: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi ban podcast: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Khôi phục track
     */
    public function restoreTrack(Request $request)
    {
        try {
            $request->validate([
                'track_id' => 'required|string|exists:tracks,track_id',
                'restoration_reason' => 'required|string',
                'restoration_notes' => 'nullable|string'
            ]);

            // Lấy thông tin admin đang đăng nhập
            $currentUser = auth()->user();
            if (!$currentUser) {
                return response()->json([
                    'success' => false,
                    'message' => 'Bạn cần đăng nhập để thực hiện hành động này'
                ], 401);
            }
            
            if ($currentUser->role !== 'admin') {
                return response()->json([
                    'success' => false,
                    'message' => 'Bạn không có quyền thực hiện hành động này. Role hiện tại: ' . $currentUser->role
                ], 403);
            }
            
            // Tìm admin_id từ bảng admin dựa trên email của user
            $admin = \App\Models\Admin::where('email', $currentUser->email)->first();
            
            // Nếu không tìm thấy admin record, sử dụng user_id làm admin_id tạm thời
            $adminId = $admin ? $admin->admin_id : $currentUser->user_id;

            DB::beginTransaction();

            // Tìm violation đang active
            $violation = TrackViolation::where('track_id', $request->track_id)
                ->where('is_active', true)
                ->first();

            if (!$violation) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không tìm thấy violation đang hoạt động cho track này'
                ], 404);
            }

            // Deactivate violation
            $violation->update(['is_active' => false]);

            // Khôi phục track - set is_published = 1
            $track = Track::findOrFail($request->track_id);
            $track->update(['is_published' => true]);

            // Tạo restoration history
            $restoration = TrackRestorationHistory::create([
                'restoration_id' => Str::uuid(),
                'track_id' => $request->track_id,
                'violation_id' => $violation->violation_id,
                'restored_at' => now(),
                'restored_by' => $adminId,
                'restoration_reason' => $request->restoration_reason,
                'restoration_notes' => $request->restoration_notes
            ]);

            Log::info('Track restored successfully', [
                'track_id' => $request->track_id,
                'track_title' => $track->title,
                'violation_id' => $violation->violation_id,
                'restoration_id' => $restoration->restoration_id,
                'admin_id' => $adminId
            ]);

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Track đã được khôi phục thành công',
                'data' => $restoration
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi khôi phục track: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Khôi phục podcast
     */
    public function restorePodcast(Request $request)
    {
        try {
            $request->validate([
                'podcast_id' => 'required|string|exists:podcast,podcast_id',
                'restoration_reason' => 'required|string',
                'restoration_notes' => 'nullable|string'
            ]);

            // Lấy thông tin admin đang đăng nhập
            $currentUser = auth()->user();
            if (!$currentUser) {
                return response()->json([
                    'success' => false,
                    'message' => 'Bạn cần đăng nhập để thực hiện hành động này'
                ], 401);
            }
            
            if ($currentUser->role !== 'admin') {
                return response()->json([
                    'success' => false,
                    'message' => 'Bạn không có quyền thực hiện hành động này'
                ], 403);
            }

            DB::beginTransaction();

            // Tìm podcast
            $podcast = Podcast::find($request->podcast_id);
            if (!$podcast) {
                return response()->json([
                    'success' => false,
                    'message' => 'Không tìm thấy podcast'
                ], 404);
            }

            if ($podcast->status !== 'banned') {
                return response()->json([
                    'success' => false,
                    'message' => 'Podcast này không bị ban'
                ], 400);
            }

            // Khôi phục podcast
            $podcast->update([
                'status' => 'published',
                'ban_reason' => null,
                'banned_at' => null,
                'banned_by' => null,
                'restored_at' => now(),
                'restored_by' => $currentUser->user_id
            ]);

            // Log audit - tìm admin_id từ bảng admin
            $admin = \App\Models\Admin::where('email', $currentUser->email)->first();
            if ($admin) {
                AdminAuditLog::createLog(
                    $admin->admin_id,
                    'restore_podcast',
                    'podcast',
                    $podcast->podcast_id,
                    [
                        'podcast_title' => $podcast->title,
                        'restoration_reason' => $request->restoration_reason,
                        'restoration_notes' => $request->restoration_notes
                    ]
                );
            }

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Podcast đã được khôi phục thành công'
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Error restoring podcast: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi khôi phục podcast: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lấy lịch sử ban
     */
    public function getBanHistory(Request $request)
    {
        try {
            $search = $request->get('search', '');
            $page = $request->get('page', 1);
            $perPage = $request->get('per_page', 12);

            $violations = TrackViolation::with(['track.artists'])
                ->when($search, function($query, $search) {
                    $query->whereHas('track', function($q) use ($search) {
                        $q->where('title', 'like', "%{$search}%");
                    });
                })
                ->orderBy('violation_date', 'desc')
                ->paginate($perPage, ['*'], 'page', $page);

            return response()->json([
                'success' => true,
                'data' => $violations
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi khi lấy lịch sử ban: ' . $e->getMessage()
            ], 500);
        }
    }
} 