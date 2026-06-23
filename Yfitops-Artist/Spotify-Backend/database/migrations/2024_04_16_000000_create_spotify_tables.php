
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

return new class extends Migration
{
    public function up()
    {
        // Tạo thư mục public/songs nếu chưa tồn tại
        $songsDirectory = public_path('songs');
       
        if (!File::exists($songsDirectory)) {
            File::makeDirectory($songsDirectory, 0755, true);
        }

        // Bảng Users (Người dùng)
        Schema::create('users', function (Blueprint $table) {
            $table->string('user_id', 36)->primary();
            $table->string('email', 100)->unique();
            $table->string('password_hash', 255);
            $table->string('display_name', 100)->nullable();
            $table->date('date_of_birth')->nullable();
            $table->string('country', 2)->nullable();
            $table->enum('gender', ['male', 'female', 'something else'])->nullable();
            $table->string('profile_image_url', 255)->nullable();
            $table->enum('account_type', ['free', 'premium'])->default('free');
            $table->timestamp('email_verified_at')->nullable();
            $table->string('google_id', 100)->nullable();
            $table->enum('role', ['user', 'artist', 'admin'])->default('user');
            $table->string('remember_token', 100)->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();
        });

        // Bảng Artists
        Schema::create('artists', function (Blueprint $table) {
            $table->string('artist_id', 36)->primary();
            $table->string('name', 100);
            $table->text('bio')->nullable();
            $table->boolean('verified')->default(false);
            $table->string('profile_image_url', 255)->nullable();
            $table->string('header_image_url', 255)->nullable();
            $table->string('user_id', 36)->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();
            $table->foreign('user_id')->references('user_id')->on('users')->onDelete('set null');
        });

        // Album Artist
        Schema::create('album_artist', function (Blueprint $table) {
            $table->string('id', 36)->primary();
            $table->string('title', 100);
            $table->text('description')->nullable();
            $table->string('image_url', 255)->nullable();
            $table->string('artist_id', 36);
            $table->integer('listened')->default(0);
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();
            $table->foreign('artist_id')->references('artist_id')->on('artists')->onDelete('cascade');
        });

        // Bảng Track Submissions - Tracks chờ phê duyệt
        Schema::create('track_submissions', function (Blueprint $table) {
            $table->string('submission_id', 36)->primary();
           
            // Thông tin track
            $table->string('title', 255);
            $table->integer('duration');
            $table->string('isrc', 20)->nullable();
            $table->boolean('explicit')->default(false);
            $table->string('audio_url', 255);
            $table->string('trackimage_url', 255)->nullable();
           
            // Thông tin submission
            $table->string('artist_id', 36);
            $table->string('submitted_by', 36); // user_id của người submit
            $table->timestamp('submitted_at')->useCurrent();
           
            // Thông tin xử lý
            $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending');
            $table->timestamp('reviewed_at')->nullable();
            $table->string('reviewed_by', 36)->nullable(); // admin_id
            $table->text('rejection_reason')->nullable();
           
            // Metadata bổ sung
            $table->json('metadata')->nullable(); // Lưu thêm thông tin genres, featured_artists...
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();
           
            // Foreign keys
            $table->foreign('artist_id')->references('artist_id')->on('artists')->onDelete('cascade');
            $table->foreign('submitted_by')->references('user_id')->on('users')->onDelete('cascade');
            $table->foreign('reviewed_by')->references('user_id')->on('users')->onDelete('set null');
           
            // Indexes
            $table->index('status');
            $table->index(['status', 'submitted_at']);
            $table->index('artist_id');
            $table->index('submitted_by');
        });

        // Bảng Tracks
        Schema::create('tracks', function (Blueprint $table) {
            $table->string('track_id', 36)->primary();
            $table->string('title', 255);
            $table->integer('duration');
            $table->string('isrc', 20)->nullable();
            $table->boolean('explicit')->default(false);
           
            // Thêm các trường kiểm duyệt
            $table->enum('moderation_status', ['pending', 'approved', 'rejected'])->default('pending');
            $table->string('uploaded_by', 36)->nullable();
            $table->timestamp('submitted_for_approval_at')->nullable();
            $table->timestamp('moderated_at')->nullable();
            $table->string('moderated_by', 36)->nullable();
            $table->text('rejection_reason')->nullable();
            $table->json('moderation_metadata')->nullable();
            $table->boolean('is_published')->default(false);
           
            $table->string('audio_url', 255);
            $table->string('trackimage_url', 255)->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();
           
            // Thêm foreign key constraints cho moderation
            $table->foreign('uploaded_by')->references('user_id')->on('users')->onDelete('set null');
            $table->foreign('moderated_by')->references('user_id')->on('users')->onDelete('set null');
           
            // Thêm indexes để tối ưu hóa query
            $table->index('moderation_status');
            $table->index(['moderation_status', 'submitted_for_approval_at']);
            $table->index(['uploaded_by', 'moderation_status']);
            $table->index('is_published');
        });

        // Cập nhật audio_url trong bảng tracks - Thêm từ database dưới
        DB::statement("UPDATE tracks SET audio_url = REPLACE(audio_url, '/storage/audio/podcasts/', '/songs/') WHERE audio_url LIKE '/storage/audio/podcasts/%'");

        // Album Artist Content
        Schema::create('album_artist_content', function (Blueprint $table) {
            $table->string('album_id', 36);
            $table->string('track_id', 36);
            $table->integer('order');
            $table->primary(['album_id', 'track_id']);
            $table->foreign('album_id')->references('id')->on('album_artist')->onDelete('cascade');
            $table->foreign('track_id')->references('track_id')->on('tracks')->onDelete('cascade');
        });

        // Artist_Tracks
        Schema::create('artist_tracks', function (Blueprint $table) {
            $table->string('artist_id', 36);
            $table->string('track_id', 36);
            $table->enum('role', ['primary', 'featured', 'producer', 'writer'])->default('primary');
            $table->primary(['artist_id', 'track_id', 'role']);
            $table->foreign('artist_id')->references('artist_id')->on('artists')->onDelete('cascade');
            $table->foreign('track_id')->references('track_id')->on('tracks')->onDelete('cascade');
        });

        // Genres
        Schema::create('genres', function (Blueprint $table) {
            $table->string('genre_id', 36)->primary();
            $table->string('genre_image_url', 255)->nullable();
            $table->string('name', 50)->unique();
            $table->enum('type', ['track', 'podcast']);
            $table->timestamp('created_at')->useCurrent();
        });

        // Thêm các thể loại nhạc mặc định
        DB::statement("
            INSERT INTO genres (genre_id, genre_image_url, name, type) VALUES
            ('e1857d72-95d6-4aef-b3e4-17dfaa02e88c', 'https://spotify-lite-storage.s3.ap-southeast-2.amazonaws.com/images/genres/Ballad.jpg','Ballad','track'),
            ('e1857d72-95d6-4aef-b3e4-17dfaa02e88d', 'https://spotify-lite-storage.s3.ap-southeast-2.amazonaws.com/images/genres/Blues.jpg','Blues','track'),
            ('e1857d72-95d6-4aef-b3e4-17dfaa02e88e', 'https://spotify-lite-storage.s3.ap-southeast-2.amazonaws.com/images/genres/Classic.jpg','Classic','track'),
            ('e1857d72-95d6-4aef-b3e4-17dfaa02e88f', 'https://spotify-lite-storage.s3.ap-southeast-2.amazonaws.com/images/genres/Country.jpg','Country','track'),
            ('e1857d72-95d6-4aef-b3e4-17dfaa02e88g', 'https://spotify-lite-storage.s3.ap-southeast-2.amazonaws.com/images/genres/Electronic.jpg','Electronic','track'),
            ('e1857d72-95d6-4aef-b3e4-17dfaa02e88h', 'https://spotify-lite-storage.s3.ap-southeast-2.amazonaws.com/images/genres/HipHop.jpg','Hiphop','track'),
            ('e1857d72-95d6-4aef-b3e4-17dfaa02e88i', 'https://spotify-lite-storage.s3.ap-southeast-2.amazonaws.com/images/genres/Jazz.jpg','Jazz','track'),
            ('e1857d72-95d6-4aef-b3e4-17dfaa02e88j', 'https://spotify-lite-storage.s3.ap-southeast-2.amazonaws.com/images/genres/Pop.jpg','Pop','track'),
            ('e1857d72-95d6-4aef-b3e4-17dfaa02e88k', 'https://spotify-lite-storage.s3.ap-southeast-2.amazonaws.com/images/genres/R%26B.jpg','R&B','track'),
            ('e1857d72-95d6-4aef-b3e4-17dfaa02e88l', 'https://spotify-lite-storage.s3.ap-southeast-2.amazonaws.com/images/genres/Rock.jpg','Rock','track')
        ");

        // Content Genre
        Schema::create('track_genres', function (Blueprint $table) {
            $table->string('track_id', 36);
            $table->string('genre_id', 36);
            $table->primary(['track_id', 'genre_id']);
            $table->foreign('genre_id')->references('genre_id')->on('genres')->onDelete('cascade');
            $table->foreign('track_id')->references('track_id')->on('tracks')->onDelete('cascade');
        });

        Schema::create('playlists', function (Blueprint $table) {
            $table->string('playlist_id', 36)->primary();
            $table->string('title', 100);
            $table->text('description')->nullable();
            $table->string('user_id', 36)->nullable();
            $table->boolean('is_public')->default(true);
            $table->string('playlist_image_url', 255)->nullable();
            $table->boolean('favorite')->default(false); // Thêm từ database trên
            $table->enum('content_type', ['track', 'podcast']);
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();
            $table->foreign('user_id')->references('user_id')->on('users')->onDelete('set null');
        });

        // Playlist_Content
        Schema::create('playlist_content', function (Blueprint $table) {
            $table->string('id', 36)->primary();
            $table->string('playlist_id', 36);
            $table->string('content_id', 36);
            $table->integer('position');
            $table->enum('content_type', ['track', 'podcast']);
            $table->timestamp('added_at')->useCurrent();
            $table->foreign('playlist_id')->references('playlist_id')->on('playlists')->onDelete('cascade');
            $table->unique(['playlist_id', 'position']);
            $table->unique(['playlist_id', 'content_type', 'content_id']);
        });

        // Tạo index cho playlist_content
        DB::statement('CREATE INDEX idx_playlist_contents_content ON playlist_content(content_type, content_id)');

        // User_Follows_Artists
        Schema::create('user_follows_artists', function (Blueprint $table) {
            $table->string('user_id', 36);
            $table->string('artist_id', 36);
            $table->timestamp('followed_at')->useCurrent();
            $table->primary(['user_id', 'artist_id']);
            $table->foreign('user_id')->references('user_id')->on('users')->onDelete('cascade');
            $table->foreign('artist_id')->references('artist_id')->on('artists')->onDelete('cascade');
        });

        // User_Recently_Played
        Schema::create('user_recently_played', function (Blueprint $table) {
            $table->string('id', 36)->primary();
            $table->string('user_id', 36);
            $table->enum('content_type', ['track', 'podcast']);
            $table->string('content_id', 36);
            $table->timestamp('played_at')->useCurrent();
           
            // Add indexes for better query performance
            $table->index('user_id');
            $table->index(['content_type', 'content_id']);
            $table->index('played_at');
           
            // Add foreign key constraint to users table
            $table->foreign('user_id')->references('user_id')->on('users')->onDelete('cascade');
        });

        // Subscriptions
        Schema::create('subscriptions', function (Blueprint $table) {
            $table->string('id', 36)->primary();
            $table->string('user_id', 36);
            $table->enum('plan_type', ['free', 'premium'])->default('free');
            $table->enum('status', ['active', 'expired', 'cancelled', 'pending'])->default('active');
            $table->date('start_date');
            $table->date('end_date')->nullable();
            $table->boolean('auto_renew')->default(true);
            $table->string('payment_method')->nullable(); // paypal, stripe, etc
            $table->decimal('amount', 8, 2)->nullable();
            $table->string('currency', 3)->default('USD');
            $table->timestamps();
            $table->foreign('user_id')->references('user_id')->on('users')->onDelete('cascade');
        });

        // Subscription_Payments
        Schema::create('subscription_payments', function (Blueprint $table) {
            $table->string('id', 36)->primary();
            $table->string('subscription_id', 36);
            $table->string('user_id', 36);
            $table->string('payment_method'); // paypal, stripe, etc
            $table->string('payment_id')->nullable(); // PayPal payment ID
            $table->string('transaction_id')->nullable(); // PayPal order ID
            $table->decimal('amount', 8, 2);
            $table->string('currency', 3)->default('USD');
            $table->enum('status', ['completed', 'failed', 'pending'])->default('pending');
            $table->timestamp('payment_date');
            $table->string('payer_email')->nullable();
            $table->string('payer_name')->nullable();
            $table->string('payer_id')->nullable();
            $table->timestamps();
            $table->foreign('subscription_id')->references('id')->on('subscriptions')->onDelete('cascade');
            $table->foreign('user_id')->references('user_id')->on('users')->onDelete('cascade');
        });

        // User_Playback_State
        Schema::create('user_playback_state', function (Blueprint $table) {
            $table->string('user_id', 36)->primary();
            $table->string('current_content_id', 36)->nullable();
            $table->enum('content_type', ['track', 'podcast'])->nullable();
            $table->integer('current_position_ms')->default(0);
            $table->enum('repeat_mode', ['off', 'playlist', 'track'])->default('off');
            $table->boolean('shuffle_mode')->default(false);
            $table->boolean('is_playing')->default(false); // Thêm từ database trên
            $table->integer('volume_percent')->default(100);
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();
           
            // Add foreign key constraint
            $table->foreign('user_id')->references('user_id')->on('users')->onDelete('cascade');
        });

        Schema::create('user_playback_history', function (Blueprint $table) {
            $table->string('id', 36)->primary();
            $table->string('user_id', 36);
            $table->enum('content_type', ['track', 'podcast']);
            $table->string('content_id', 36);
            $table->timestamp('played_at')->useCurrent();
            $table->integer('position_in_session')->default(0);
            $table->string('session_id', 36)->nullable();
            $table->timestamps();
           
            $table->index('user_id');
            $table->index(['user_id', 'played_at']);
            $table->index(['content_type', 'content_id']);
            $table->index('session_id');
           
            $table->foreign('user_id')->references('user_id')->on('users')->onDelete('cascade');
        });

        // Creator
        Schema::create('creator', function (Blueprint $table) {
            $table->string('creator_id', 36)->primary();
            $table->string('user_id', 36)->nullable();
            $table->string('creator_name', 100);
            $table->text('description');
            $table->string('creator_avata_url', 255)->nullable();
            $table->string('publisher_name', 100);
            $table->string('language', 2);
            $table->string('creator_category', 50);
            $table->boolean('explicit')->default(false);
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();
            $table->foreign('user_id')->references('user_id')->on('users')->onDelete('set null');
        });

        // User_Follows_Creators
        Schema::create('user_follows_creators', function (Blueprint $table) {
            $table->string('user_id', 36);
            $table->string('creator_id', 36);
            $table->timestamp('followed_at')->useCurrent();
            $table->primary(['user_id', 'creator_id']);
            $table->foreign('user_id')->references('user_id')->on('users')->onDelete('cascade');
            $table->foreign('creator_id')->references('creator_id')->on('creator')->onDelete('cascade');
        });

        Schema::create('user_follows_profile', function (Blueprint $table) {
            $table->string('user_id', 36);
            $table->string('profile_id', 36);
            $table->timestamp('followed_at')->useCurrent();
            $table->primary(['user_id', 'profile_id']);
            $table->foreign('user_id')->references('user_id')->on('users')->onDelete('cascade');
            $table->foreign('profile_id')->references('user_id')->on('users')->onDelete('cascade');
        });

        Schema::create('podcast', function (Blueprint $table) {
            $table->string('podcast_id', 36)->primary();
            $table->string('creator_id', 36);
            $table->string('title', 255)->nullable();
            $table->string('podcast_image_url', 255)->nullable();
            $table->string('publisher_name', 100)->nullable();
            $table->text('description')->nullable();
            $table->integer('duration');
            $table->timestamp('release_date')->nullable();
            $table->string('audio_url', 255);
            $table->boolean('explicit')->default(false);
            $table->string('genre_id', 36)->nullable();
            $table->enum('status', ['published', 'draft', 'banned'])->default('published');
            $table->foreign('creator_id')->references('creator_id')->on('creator')->onDelete('cascade');
            $table->foreign('genre_id')->references('genre_id')->on('genres')->onDelete('set null');
        });

        // Downloads
        Schema::create('downloads', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->string('user_id', 36);
            $table->string('content_id', 36);
            $table->enum('content_type', ['podcast', 'track']);
            $table->string('path', 255);
            $table->timestamp('created_at')->useCurrent();
            $table->string('download_token', 36)->unique();
            $table->enum('status', ['initiated', 'completed', 'failed'])->default('initiated');
            $table->bigInteger('file_size')->nullable();
            $table->string('original_filename', 255)->nullable();
            $table->string('safe_filename', 255)->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();
            
            // Add indexes for better performance
            $table->index('download_token');
            $table->index(['user_id', 'status']);
            $table->index(['content_type', 'content_id']);
            $table->index('created_at');
            $table->foreign('user_id')->references('user_id')->on('users')->onDelete('cascade');
        });

        Schema::create('search_history', function (Blueprint $table) {
            $table->id(); // Auto-increment primary key
            $table->string('user_id', 36)->nullable(); // UUID format, nullable for guest searches
            $table->string('search_query', 255);
            $table->enum('search_type', ['all', 'track', 'artist', 'podcast', 'creator'])->default('all');
            $table->integer('result_count')->default(0);
            $table->string('ip_address', 45)->nullable();
            $table->timestamp('searched_at')->useCurrent();


            $table->index(['user_id', 'searched_at']);
            $table->index(['search_query']);
            $table->index(['ip_address', 'searched_at']);
           
            $table->foreign('user_id')->references('user_id')->on('users')->onDelete('cascade');
        });

        // Admin
        Schema::create('admin', function (Blueprint $table) {
            $table->string('admin_id', 36)->primary();
            $table->string('username', 50)->unique();
            $table->string('email', 100)->unique();
            $table->string('password_hash', 255);
            $table->string('display_name', 100)->nullable();
            $table->date('date_of_birth')->nullable();
            $table->string('country', 2)->nullable();
            $table->string('profile_image_url', 255)->nullable();
            $table->enum('role', ['superadmin'])->default('superadmin');
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();
        });

        // Artist_Applications
      Schema::create('artist_applications', function (Blueprint $table) {
            $table->string('application_id', 36)->primary();
            $table->string('user_id', 36);
            $table->string('full_name', 100);
            $table->string('stage_name', 100)->nullable();
            $table->string('genre', 50);
            $table->string('email', 100);
            $table->string('phone', 20);
            $table->text('social_media')->nullable();
            $table->string('demoaudio_url', 255);
            $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending');
            $table->text('admin_notes')->nullable();
            $table->string('artist_profile_url', 255)->nullable();
            $table->timestamp('reviewed_at')->nullable();
            $table->string('reviewed_by', 36)->nullable();
            $table->string('artist_id', 36)->nullable();
            $table->timestamps();
           
        $table->foreign('user_id')->references('user_id')->on('users')->onDelete('cascade');
                   
        $table->foreign('reviewed_by')->references('user_id')->on('users')->onDelete('set null');
                   
        $table->foreign('artist_id')->references('artist_id')->on('artists')->onDelete('set null');
        });


        // Admin_Audit_Log
        Schema::create('admin_audit_log', function (Blueprint $table) {
            $table->bigIncrements('log_id');
            $table->string('admin_id', 36)->nullable();
            $table->string('action_type', 100);
            $table->enum('content_type', ['track', 'album', 'playlist', 'podcast', 'application']);
            $table->string('content_id', 36);
            $table->timestamp('action_time')->useCurrent();
            $table->text('details')->nullable();
            $table->foreign('admin_id')->references('admin_id')->on('admin')->onDelete('set null');
        });

        // User_Queue
        Schema::create('user_queue', function (Blueprint $table) {
            $table->string('id', 36)->primary();
            $table->string('user_id', 36);
            $table->timestamp('created_at')->useCurrent();
            $table->foreign('user_id')->references('user_id')->on('users')->onDelete('cascade');
        });

        // Queue_Content
        Schema::create('queue_content', function (Blueprint $table) {
            $table->string('id', 36)->primary();
            $table->string('queue_id', 36);
            $table->enum('content_type', ['track', 'podcast']);
            $table->string('content_id', 36);
            $table->integer('original_order');
            $table->integer('shuffle_order')->nullable();
            $table->timestamp('created_at')->useCurrent();
           
            // Add foreign key constraint
            $table->foreign('queue_id')->references('id')->on('user_queue')->onDelete('cascade');
           
            // Add indexes for better query performance
            $table->index(['content_type', 'content_id']);
            $table->index(['queue_id', 'original_order']);
            $table->index(['queue_id', 'shuffle_order']);
        });

        // Playlist Artist
        Schema::create('playlist_artist', function (Blueprint $table) {
            $table->string('id', 36)->primary();
            $table->string('title', 100);
            $table->text('description')->nullable();
            $table->string('image_url', 255)->nullable();
            $table->string('artist_id', 36);
            $table->integer('listened')->default(0);
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();
            $table->foreign('artist_id')->references('artist_id')->on('artists')->onDelete('cascade');
        });

        Schema::create('playlist_artist_content', function (Blueprint $table) {
            $table->string('playlist_id', 36);
            $table->string('track_id', 36);
            $table->integer('order');
            $table->primary(['playlist_id', 'track_id']);
            $table->foreign('playlist_id')->references('id')->on('playlist_artist')->onDelete('cascade');
            $table->foreign('track_id')->references('track_id')->on('tracks')->onDelete('cascade');
        });

       
        // User_Follows_Playlists
        Schema::create('user_saves_playlists', function (Blueprint $table) {
            $table->string('user_id', 36);
            $table->string('playlist_id', 36);
            $table->timestamp('save_at')->useCurrent();
            $table->primary(['user_id', 'playlist_id']);
            $table->foreign('user_id')->references('user_id')->on('users')->onDelete('cascade');
            $table->foreign('playlist_id')->references('id')->on('playlist_artist')->onDelete('cascade');

        });
       

         // Track Reports - Báo cáo bài hát
         Schema::create('track_reports', function (Blueprint $table) {
            $table->string('report_id', 36)->primary(); // Mã báo cáo (PRIMARY KEY)
            $table->string('user_id', 36); // ID người báo cáo
            $table->string('track_id', 36); // ID bài hát bị báo cáo
           
            $table->enum('reason', ['copyright', 'inappropriate_content', 'spam', 'hate_speech', 'violence', 'other']); // Lý do báo cáo
            $table->text('additional_details')->nullable(); // Mô tả chi tiết hơn (nullable)
            $table->timestamp('report_date')->useCurrent(); // Ngày giờ gửi báo cáo
           
            $table->enum('status', ['pending', 'investigating', 'resolved_valid', 'resolved_invalid', 'dismissed'])->default('pending'); // Trạng thái xử lý
            $table->text('resolution_note')->nullable(); // Ghi chú xử lý (nullable)
            $table->timestamp('resolved_at')->nullable(); // Thời gian xử lý
            $table->string('resolved_by', 36)->nullable(); // Người xử lý (admin)
           
            // Khóa ngoại (foreign key)
            $table->foreign('user_id')->references('user_id')->on('users')->onDelete('cascade');
            $table->foreign('track_id')->references('track_id')->on('tracks')->onDelete('cascade');
            $table->foreign('resolved_by')->references('admin_id')->on('admin')->onDelete('set null');
           
            // Index để tối ưu truy vấn
            $table->index(['user_id', 'report_date']);
            $table->index(['track_id', 'status']);
            $table->index('status');
        });

        // Track Violations - Lịch sử vi phạm và hành động
        Schema::create('track_violations', function (Blueprint $table) {
            $table->string('violation_id', 36)->primary(); // Mã vi phạm
            $table->string('track_id', 36); // ID bài hát
            $table->string('report_id', 36)->nullable(); // ID báo cáo liên quan (nullable nếu admin tự phát hiện)
           
            $table->enum('violation_type', ['copyright', 'inappropriate_content', 'spam', 'hate_speech', 'violence', 'other']); // Loại vi phạm
            $table->enum('action_type', ['warning', 'temporary_ban', 'permanent_ban', 'content_removal']); // Hành động xử lý
            $table->text('violation_details'); // Chi tiết vi phạm
           
            $table->timestamp('violation_date')->useCurrent(); // Ngày vi phạm
            $table->string('actioned_by', 36); // Admin thực hiện hành động
            $table->text('action_reason'); // Lý do hành động
           
            $table->timestamp('ban_start_date')->nullable(); // Thời gian bắt đầu cấm (nếu có)
            $table->timestamp('ban_end_date')->nullable(); // Thời gian kết thúc cấm (nếu có)
            $table->boolean('is_active')->default(true); // Vi phạm còn hiệu lực hay không
           
            // Khóa ngoại
            $table->foreign('track_id')->references('track_id')->on('tracks')->onDelete('cascade');
            $table->foreign('report_id')->references('report_id')->on('track_reports')->onDelete('set null');
            $table->foreign('actioned_by')->references('admin_id')->on('admin')->onDelete('restrict');
           
            // Index
            $table->index(['track_id', 'is_active']);
            $table->index(['violation_type', 'action_type']);
            $table->index('violation_date');
        });

        // Track Restoration History - Lịch sử khôi phục bài hát
        Schema::create('track_restoration_history', function (Blueprint $table) {
            $table->string('restoration_id', 36)->primary(); // Mã khôi phục
            $table->string('track_id', 36); // ID bài hát
            $table->string('violation_id', 36); // ID vi phạm được khôi phục
           
            $table->timestamp('restored_at')->useCurrent(); // Thời gian khôi phục
            $table->string('restored_by', 36); // Admin thực hiện khôi phục
            $table->text('restoration_reason'); // Lý do khôi phục
            $table->text('restoration_notes')->nullable(); // Ghi chú thêm
           
            // Khóa ngoại
            $table->foreign('track_id')->references('track_id')->on('tracks')->onDelete('cascade');
            $table->foreign('violation_id')->references('violation_id')->on('track_violations')->onDelete('cascade');
            $table->foreign('restored_by')->references('admin_id')->on('admin')->onDelete('restrict');
           
            // Index
            $table->index(['track_id', 'restored_at']);
            $table->index('violation_id');
        });

        // Report Notifications - Thông báo cho nghệ sĩ về tình trạng track
        Schema::create('report_notifications', function (Blueprint $table) {
            $table->string('notification_id', 36)->primary(); // Mã thông báo
            $table->string('artist_id', 36); // ID nghệ sĩ nhận thông báo
            $table->string('track_id', 36); // ID bài hát liên quan
            $table->string('violation_id', 36)->nullable(); // ID vi phạm (nullable cho thông báo khôi phục)
            $table->string('restoration_id', 36)->nullable(); // ID khôi phục (nullable cho thông báo vi phạm)
           
            $table->enum('notification_type', [
                'track_banned',        // Khi status chuyển thành 'banned'
                'track_under_review',  // Khi status chuyển thành 'under_review'
                'track_restored',      // Khi status chuyển về 'active' từ 'banned'
                'track_warning',       // Cảnh báo nhưng vẫn 'active'
                'track_appeal_result'  // Kết quả kháng cáo
            ]); // Loại thông báo
           
            $table->string('title', 255); // Tiêu đề thông báo
            $table->text('message'); // Nội dung thông báo
            $table->json('additional_data')->nullable(); // Dữ liệu bổ sung (JSON format)
           
            $table->boolean('is_read')->default(false); // Đã đọc hay chưa
            $table->timestamp('read_at')->nullable(); // Thời gian đọc
            $table->enum('priority', ['low', 'medium', 'high', 'urgent'])->default('medium'); // Độ ưu tiên
           
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();
           
            // Khóa ngoại
            $table->foreign('artist_id')->references('artist_id')->on('artists')->onDelete('cascade');
            $table->foreign('track_id')->references('track_id')->on('tracks')->onDelete('cascade');
            $table->foreign('violation_id')->references('violation_id')->on('track_violations')->onDelete('cascade');
            $table->foreign('restoration_id')->references('restoration_id')->on('track_restoration_history')->onDelete('cascade');
           
            // Index để tối ưu truy vấn
            $table->index(['artist_id', 'is_read', 'created_at']); // Lấy thông báo chưa đọc của nghệ sĩ
            $table->index(['track_id', 'notification_type']); // Tìm thông báo theo track
            $table->index(['notification_type', 'priority']); // Lọc theo loại và độ ưu tiên
            $table->index('created_at'); // Sắp xếp theo thời gian
        });

        Schema::create('user_saves_playlists_profile', function (Blueprint $table) {
            $table->string('user_id', 36);
            $table->string('playlist_id', 36);
            $table->timestamp('save_at')->useCurrent();
            $table->enum('playlist_type', ['track', 'podcast']);
            $table->primary(['user_id', 'playlist_id']);
            $table->foreign('user_id')->references('user_id')->on('users')->onDelete('cascade');
            $table->foreign('playlist_id')->references('playlist_id')->on('playlists')->onDelete('cascade');
        });

        // User_Saves_Albums
        Schema::create('user_saves_albums', function (Blueprint $table) {
            $table->string('user_id', 36);
            $table->string('album_id', 36);
            $table->timestamp('saved_at')->useCurrent();
            $table->primary(['user_id', 'album_id']);
            $table->foreign('user_id')->references('user_id')->on('users')->onDelete('cascade');
            $table->foreign('album_id')->references('id')->on('album_artist')->onDelete('cascade');
        });

    }

    public function down()
    {
        // Xóa tất cả các bảng theo thứ tự ngược lại
        Schema::dropIfExists('report_notifications');
        Schema::dropIfExists('track_restoration_history');
        Schema::dropIfExists('track_violations');
        Schema::dropIfExists('track_reports');
        Schema::dropIfExists('user_saves_playlists_profile');
        Schema::dropIfExists('user_saves_albums');
        Schema::dropIfExists('user_saves_playlists');
        Schema::dropIfExists('playlist_artist_content');
        Schema::dropIfExists('playlist_artist');
        Schema::dropIfExists('queue_content');
        Schema::dropIfExists('user_queue');
        Schema::dropIfExists('admin_audit_log');
        Schema::dropIfExists('artist_applications');
        Schema::dropIfExists('admin');
        Schema::dropIfExists('search_history');
        Schema::dropIfExists('downloads');
        Schema::dropIfExists('podcast');
        Schema::dropIfExists('user_follows_profile');
        Schema::dropIfExists('user_follows_creators');
        Schema::dropIfExists('creator');
        Schema::dropIfExists('user_playback_state');
        Schema::dropIfExists('user_playback_history');
        Schema::dropIfExists('subscription_payments');
        Schema::dropIfExists('subscriptions');
        Schema::dropIfExists('user_recently_played');
        Schema::dropIfExists('user_follows_artists');
        Schema::dropIfExists('playlist_content');
        Schema::dropIfExists('playlists');
        Schema::dropIfExists('track_genres');
        Schema::dropIfExists('genres');
        Schema::dropIfExists('artist_tracks');
        Schema::dropIfExists('tracks');
        Schema::dropIfExists('track_submissions');
        Schema::dropIfExists('album_artist_content');
        Schema::dropIfExists('album_artist');
        Schema::dropIfExists('artists');
        Schema::dropIfExists('users');
    }
};

