<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use App\Models\Artist;
use Illuminate\Support\Facades\Validator;

class ImageController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index() 
    {
        //
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        //
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        //
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        //
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(string $id)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        //
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        //
    }

    /**
     * Upload avatar image cho nghệ sĩ
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function uploadAvatarImage(Request $request)
    {
        try {
            // Validate request
            $validator = Validator::make($request->all(), [
                'image' => 'required|image|mimes:jpeg,png,jpg,gif,webp|max:5120', // max 5MB
                'artist_id' => 'required|string|exists:artists,artist_id',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => 'error',
                    'message' => $validator->errors()->first()
                ], 422);
            }

            // Kiểm tra quyền truy cập
            $user = auth()->user();
            $artist = Artist::where('artist_id', $request->artist_id)->first();

            if (!$artist) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Không tìm thấy thông tin nghệ sĩ'
                ], 404);
            }

            if ($artist->user_id !== $user->user_id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Bạn không có quyền cập nhật thông tin của nghệ sĩ này'
                ], 403);
            }

            // Xử lý upload file
            if ($request->hasFile('image')) {
                $file = $request->file('image');
                $fileExtension = $file->getClientOriginalExtension();
                $fileName = Str::uuid() . '.' . $fileExtension;
                $path = '/images/artistavata/' . $fileName;

                // Thiết lập options cho file
                $options = [
                    'ContentType' => $file->getMimeType(),
                    'CacheControl' => 'max-age=31536000', // Cache 1 năm
                    'Metadata' => [
                        'artist_id' => $artist->artist_id,
                    ]
                ];

                // Upload lên S3
                Storage::disk('s3')->put($path, file_get_contents($file->getPathname()), $options);
                
                // Lấy URL đầy đủ
                $imageUrl = Storage::disk('s3')->url($path);

                // Cập nhật URL vào database
                $artist->profile_image_url = $imageUrl;
                $artist->save();

                return response()->json([
                    'status' => 'success',
                    'message' => 'Upload avatar thành công',
                    'url' => $imageUrl
                ]);
            }

            return response()->json([
                'status' => 'error',
                'message' => 'Không tìm thấy file hình ảnh'
            ], 400);
        } catch (\Exception $e) {
            Log::error('Upload Avatar Error: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString(),
                'request' => $request->all()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Có lỗi xảy ra: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Upload header image cho nghệ sĩ
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function uploadHeaderImage(Request $request)
    {
        try {
            // Validate request
            $validator = Validator::make($request->all(), [
                'image' => 'required|image|mimes:jpeg,png,jpg,gif,webp|max:10240', // max 10MB
                'artist_id' => 'required|string|exists:artists,artist_id',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => 'error',
                    'message' => $validator->errors()->first()
                ], 422);
            }

            // Kiểm tra quyền truy cập
            $user = auth()->user();
            $artist = Artist::where('artist_id', $request->artist_id)->first();

            if (!$artist) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Không tìm thấy thông tin nghệ sĩ'
                ], 404);
            }

            if ($artist->user_id !== $user->user_id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Bạn không có quyền cập nhật thông tin của nghệ sĩ này'
                ], 403);
            }

            // Xử lý upload file
            if ($request->hasFile('image')) {
                $file = $request->file('image');
                $fileExtension = $file->getClientOriginalExtension();
                $fileName = Str::uuid() . '.' . $fileExtension;
                $path = '/images/headerimage/' . $fileName;

                // Thiết lập options cho file
                $options = [
                    'ContentType' => $file->getMimeType(),
                    'CacheControl' => 'max-age=31536000', // Cache 1 năm
                    'Metadata' => [
                        'artist_id' => $artist->artist_id,
                    ]
                ];

                // Upload lên S3
                Storage::disk('s3')->put($path, file_get_contents($file->getPathname()), $options);
                
                // Lấy URL đầy đủ
                $imageUrl = Storage::disk('s3')->url($path);

                // Cập nhật URL vào database
                $artist->header_image_url = $imageUrl;
                $artist->save();

                return response()->json([
                    'status' => 'success',
                    'message' => 'Upload header image thành công',
                    'url' => $imageUrl
                ]);
            }

            return response()->json([
                'status' => 'error',
                'message' => 'Không tìm thấy file hình ảnh'
            ], 400);
        } catch (\Exception $e) {
            Log::error('Upload Header Image Error: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString(),
                'request' => $request->all()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Có lỗi xảy ra: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Xóa header image của nghệ sĩ
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function removeHeaderImage(Request $request)
    {
        try {
            // Validate request
            $validator = Validator::make($request->all(), [
                'artist_id' => 'required|string|exists:artists,artist_id',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => 'error',
                    'message' => $validator->errors()->first()
                ], 422);
            }

            // Kiểm tra quyền truy cập
            $user = auth()->user();
            $artist = Artist::where('artist_id', $request->artist_id)->first();

            if (!$artist) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Không tìm thấy thông tin nghệ sĩ'
                ], 404);
            }

            if ($artist->user_id !== $user->user_id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Bạn không có quyền cập nhật thông tin của nghệ sĩ này'
                ], 403);
            }

            // Đặt header_image_url thành null
            $artist->header_image_url = null;
            $artist->save();

            return response()->json([
                'status' => 'success',
                'message' => 'Xóa header image thành công'
            ]);
        } catch (\Exception $e) {
            Log::error('Remove Header Image Error: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString(),
                'request' => $request->all()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Có lỗi xảy ra: ' . $e->getMessage()
            ], 500);
        }
    }
}
