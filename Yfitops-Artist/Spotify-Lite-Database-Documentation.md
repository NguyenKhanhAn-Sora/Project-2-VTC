# TÀI LIỆU ĐỊNH NGHĨA CƠ SỞ DỮ LIỆU - SPOTIFY LITE

## 📋 TỔNG QUAN HỆ THỐNG

Hệ thống Spotify Lite là một ứng dụng streaming nhạc và podcast với các tính năng:
- Quản lý người dùng, nghệ sĩ và quản trị viên
- Streaming nhạc và podcast
- Hệ thống kiểm duyệt nội dung
- Quản lý báo cáo vi phạm
- Hệ thống đăng ký premium
- Theo dõi lịch sử nghe và tương tác

---

## 👥 NHÓM BẢNG QUẢN LÝ NGƯỜI DÙNG

### 🔹 BẢNG `users` - Người dùng hệ thống
**Mục đích**: Lưu trữ thông tin tất cả người dùng trong hệ thống

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `user_id` | VARCHAR(36) | Mã định danh duy nhất của người dùng (UUID) | PRIMARY KEY |
| `email` | VARCHAR(100) | Địa chỉ email đăng nhập | UNIQUE, NOT NULL |
| `password_hash` | VARCHAR(255) | Mật khẩu đã mã hóa | NOT NULL |
| `display_name` | VARCHAR(100) | Tên hiển thị của người dùng | NULLABLE |
| `date_of_birth` | DATE | Ngày sinh | NULLABLE |
| `country` | VARCHAR(2) | Mã quốc gia (ISO 2 ký tự) | NULLABLE |
| `gender` | ENUM | Giới tính: 'male', 'female', 'something else' | NULLABLE |
| `profile_image_url` | VARCHAR(255) | URL ảnh đại diện | NULLABLE |
| `account_type` | ENUM | Loại tài khoản: 'free', 'premium' | DEFAULT 'free' |
| `email_verified_at` | TIMESTAMP | Thời gian xác thực email | NULLABLE |
| `google_id` | VARCHAR(100) | ID đăng nhập Google | NULLABLE |
| `role` | ENUM | Vai trò: 'user', 'artist', 'admin' | DEFAULT 'user' |
| `remember_token` | VARCHAR(100) | Token ghi nhớ đăng nhập | NULLABLE |
| `created_at` | TIMESTAMP | Thời gian tạo tài khoản | DEFAULT CURRENT_TIMESTAMP |
| `updated_at` | TIMESTAMP | Thời gian cập nhật cuối | DEFAULT CURRENT_TIMESTAMP |

### 🔹 BẢNG `admin` - Quản trị viên
**Mục đích**: Lưu trữ thông tin các quản trị viên hệ thống

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `admin_id` | VARCHAR(36) | Mã định danh admin (UUID) | PRIMARY KEY |
| `username` | VARCHAR(50) | Tên đăng nhập admin | UNIQUE, NOT NULL |
| `email` | VARCHAR(100) | Email admin | UNIQUE, NOT NULL |
| `password_hash` | VARCHAR(255) | Mật khẩu đã mã hóa | NOT NULL |
| `display_name` | VARCHAR(100) | Tên hiển thị | NULLABLE |
| `date_of_birth` | DATE | Ngày sinh | NULLABLE |
| `country` | VARCHAR(2) | Mã quốc gia | NULLABLE |
| `profile_image_url` | VARCHAR(255) | URL ảnh đại diện | NULLABLE |
| `role` | ENUM | Vai trò: 'superadmin' | DEFAULT 'superadmin' |
| `created_at` | TIMESTAMP | Thời gian tạo | DEFAULT CURRENT_TIMESTAMP |
| `updated_at` | TIMESTAMP | Thời gian cập nhật | DEFAULT CURRENT_TIMESTAMP |

### 🔹 BẢNG `artists` - Nghệ sĩ
**Mục đích**: Lưu trữ thông tin nghệ sĩ âm nhạc

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `artist_id` | VARCHAR(36) | Mã định danh nghệ sĩ (UUID) | PRIMARY KEY |
| `name` | VARCHAR(100) | Tên nghệ sĩ | NOT NULL |
| `bio` | TEXT | Tiểu sử nghệ sĩ | NULLABLE |
| `verified` | BOOLEAN | Trạng thái xác thực | DEFAULT false |
| `profile_image_url` | VARCHAR(255) | URL ảnh đại diện | NULLABLE |
| `header_image_url` | VARCHAR(255) | URL ảnh bìa profile | NULLABLE |
| `user_id` | VARCHAR(36) | ID người dùng liên kết | FOREIGN KEY → users.user_id |
| `created_at` | TIMESTAMP | Thời gian tạo | DEFAULT CURRENT_TIMESTAMP |
| `updated_at` | TIMESTAMP | Thời gian cập nhật | DEFAULT CURRENT_TIMESTAMP |

### 🔹 BẢNG `creator` - Nhà sáng tạo Podcast
**Mục đích**: Lưu trữ thông tin nhà sáng tạo podcast

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `creator_id` | VARCHAR(36) | Mã định danh creator (UUID) | PRIMARY KEY |
| `user_id` | VARCHAR(36) | ID người dùng liên kết | FOREIGN KEY → users.user_id |
| `creator_name` | VARCHAR(100) | Tên creator | NOT NULL |
| `description` | TEXT | Mô tả về creator | NOT NULL |
| `creator_avata_url` | VARCHAR(255) | URL ảnh đại diện | NULLABLE |
| `publisher_name` | VARCHAR(100) | Tên nhà xuất bản | NOT NULL |
| `language` | VARCHAR(2) | Mã ngôn ngữ (ISO 2 ký tự) | NOT NULL |
| `creator_category` | VARCHAR(50) | Danh mục creator | NOT NULL |
| `explicit` | BOOLEAN | Nội dung người lớn | DEFAULT false |
| `created_at` | TIMESTAMP | Thời gian tạo | DEFAULT CURRENT_TIMESTAMP |
| `updated_at` | TIMESTAMP | Thời gian cập nhật | DEFAULT CURRENT_TIMESTAMP |

---

## 🎵 NHÓM BẢNG NỘI DUNG & MEDIA

### 🔹 BẢNG `tracks` - Bài hát
**Mục đích**: Lưu trữ thông tin bài hát và trạng thái kiểm duyệt

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `track_id` | VARCHAR(36) | Mã định danh bài hát (UUID) | PRIMARY KEY |
| `title` | VARCHAR(255) | Tiêu đề bài hát | NOT NULL |
| `duration` | INTEGER | Thời lượng (giây) | NOT NULL |
| `isrc` | VARCHAR(20) | Mã ISRC quốc tế | NULLABLE |
| `explicit` | BOOLEAN | Nội dung người lớn | DEFAULT false |
| `moderation_status` | ENUM | Trạng thái kiểm duyệt: 'pending', 'approved', 'rejected' | DEFAULT 'pending' |
| `uploaded_by` | VARCHAR(36) | ID người upload | FOREIGN KEY → users.user_id |
| `submitted_for_approval_at` | TIMESTAMP | Thời gian gửi duyệt | NULLABLE |
| `moderated_at` | TIMESTAMP | Thời gian kiểm duyệt | NULLABLE |
| `moderated_by` | VARCHAR(36) | ID admin kiểm duyệt | FOREIGN KEY → users.user_id |
| `rejection_reason` | TEXT | Lý do từ chối | NULLABLE |
| `moderation_metadata` | JSON | Metadata kiểm duyệt | NULLABLE |
| `is_published` | BOOLEAN | Đã xuất bản | DEFAULT false |
| `audio_url` | VARCHAR(255) | URL file âm thanh | NOT NULL |
| `trackimage_url` | VARCHAR(255) | URL ảnh bài hát | NULLABLE |
| `created_at` | TIMESTAMP | Thời gian tạo | DEFAULT CURRENT_TIMESTAMP |
| `updated_at` | TIMESTAMP | Thời gian cập nhật | DEFAULT CURRENT_TIMESTAMP |

### 🔹 BẢNG `album_artist` - Album của nghệ sĩ
**Mục đích**: Lưu trữ thông tin album

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `id` | VARCHAR(36) | Mã định danh album (UUID) | PRIMARY KEY |
| `title` | VARCHAR(100) | Tiêu đề album | NOT NULL |
| `description` | TEXT | Mô tả album | NULLABLE |
| `image_url` | VARCHAR(255) | URL ảnh bìa album | NULLABLE |
| `artist_id` | VARCHAR(36) | ID nghệ sĩ sở hữu | FOREIGN KEY → artists.artist_id |
| `listened` | INTEGER | Số lượt nghe | DEFAULT 0 |
| `created_at` | TIMESTAMP | Thời gian tạo | DEFAULT CURRENT_TIMESTAMP |
| `updated_at` | TIMESTAMP | Thời gian cập nhật | DEFAULT CURRENT_TIMESTAMP |

### 🔹 BẢNG `podcast` - Podcast
**Mục đích**: Lưu trữ thông tin podcast

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `podcast_id` | VARCHAR(36) | Mã định danh podcast (UUID) | PRIMARY KEY |
| `creator_id` | VARCHAR(36) | ID creator | FOREIGN KEY → creator.creator_id |
| `title` | VARCHAR(255) | Tiêu đề podcast | NULLABLE |
| `podcast_image_url` | VARCHAR(255) | URL ảnh podcast | NULLABLE |
| `publisher_name` | VARCHAR(100) | Tên nhà xuất bản | NULLABLE |
| `description` | TEXT | Mô tả nội dung | NULLABLE |
| `duration` | INTEGER | Thời lượng (giây) | NOT NULL |
| `release_date` | TIMESTAMP | Ngày phát hành | NULLABLE |
| `audio_url` | VARCHAR(255) | URL file âm thanh | NOT NULL |
| `explicit` | BOOLEAN | Nội dung người lớn | DEFAULT false |
| `genre_id` | VARCHAR(36) | ID thể loại | FOREIGN KEY → genres.genre_id |
| `status` | ENUM | Trạng thái: 'published', 'draft', 'banned' | DEFAULT 'published' |

### 🔹 BẢNG `genres` - Thể loại
**Mục đích**: Lưu trữ thông tin thể loại nhạc và podcast

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `genre_id` | VARCHAR(36) | Mã định danh thể loại (UUID) | PRIMARY KEY |
| `genre_image_url` | VARCHAR(255) | URL ảnh thể loại | NULLABLE |
| `name` | VARCHAR(50) | Tên thể loại | UNIQUE, NOT NULL |
| `type` | ENUM | Loại: 'track', 'podcast' | NOT NULL |
| `created_at` | TIMESTAMP | Thời gian tạo | DEFAULT CURRENT_TIMESTAMP |

### 🔹 BẢNG `playlists` - Danh sách phát
**Mục đích**: Lưu trữ thông tin playlist do người dùng tạo

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `playlist_id` | VARCHAR(36) | Mã định danh playlist (UUID) | PRIMARY KEY |
| `title` | VARCHAR(100) | Tiêu đề playlist | NOT NULL |
| `description` | TEXT | Mô tả playlist | NULLABLE |
| `user_id` | VARCHAR(36) | ID người tạo | FOREIGN KEY → users.user_id |
| `is_public` | BOOLEAN | Công khai | DEFAULT true |
| `playlist_image_url` | VARCHAR(255) | URL ảnh playlist | NULLABLE |
| `favorite` | BOOLEAN | Playlist yêu thích | DEFAULT false |
| `content_type` | ENUM | Loại nội dung: 'track', 'podcast' | NOT NULL |
| `created_at` | TIMESTAMP | Thời gian tạo | DEFAULT CURRENT_TIMESTAMP |
| `updated_at` | TIMESTAMP | Thời gian cập nhật | DEFAULT CURRENT_TIMESTAMP |

---

## 🔗 NHÓM BẢNG QUAN HỆ & LIÊN KẾT

### 🔹 BẢNG `artist_tracks` - Quan hệ Nghệ sĩ - Bài hát
**Mục đích**: Liên kết nghệ sĩ với bài hát (quan hệ many-to-many)

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `artist_id` | VARCHAR(36) | ID nghệ sĩ | FOREIGN KEY → artists.artist_id |
| `track_id` | VARCHAR(36) | ID bài hát | FOREIGN KEY → tracks.track_id |
| `role` | ENUM | Vai trò: 'primary', 'featured', 'producer', 'writer' | DEFAULT 'primary' |

**Khóa chính**: Composite key (`artist_id`, `track_id`, `role`)

### 🔹 BẢNG `track_genres` - Quan hệ Bài hát - Thể loại
**Mục đích**: Liên kết bài hát với thể loại (quan hệ many-to-many)

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `track_id` | VARCHAR(36) | ID bài hát | FOREIGN KEY → tracks.track_id |
| `genre_id` | VARCHAR(36) | ID thể loại | FOREIGN KEY → genres.genre_id |

**Khóa chính**: Composite key (`track_id`, `genre_id`)

### 🔹 BẢNG `playlist_content` - Nội dung Playlist
**Mục đích**: Lưu trữ nội dung trong playlist

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `id` | VARCHAR(36) | Mã định danh (UUID) | PRIMARY KEY |
| `playlist_id` | VARCHAR(36) | ID playlist | FOREIGN KEY → playlists.playlist_id |
| `content_id` | VARCHAR(36) | ID nội dung (track hoặc podcast) | NOT NULL |
| `position` | INTEGER | Vị trí trong playlist | NOT NULL |
| `content_type` | ENUM | Loại nội dung: 'track', 'podcast' | NOT NULL |
| `added_at` | TIMESTAMP | Thời gian thêm | DEFAULT CURRENT_TIMESTAMP |

### 🔹 BẢNG `album_artist_content` - Nội dung Album
**Mục đích**: Liên kết bài hát với album

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `album_id` | VARCHAR(36) | ID album | FOREIGN KEY → album_artist.id |
| `track_id` | VARCHAR(36) | ID bài hát | FOREIGN KEY → tracks.track_id |
| `order` | INTEGER | Thứ tự trong album | NOT NULL |

**Khóa chính**: Composite key (`album_id`, `track_id`)

---

## 🛡️ NHÓM BẢNG KIỂM DUYỆT & BÁO CÁO

### 🔹 BẢNG `track_reports` - Báo cáo vi phạm
**Mục đích**: Lưu trữ báo cáo vi phạm từ người dùng

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `report_id` | VARCHAR(36) | Mã báo cáo (UUID) | PRIMARY KEY |
| `user_id` | VARCHAR(36) | ID người báo cáo | FOREIGN KEY → users.user_id |
| `track_id` | VARCHAR(36) | ID bài hát bị báo cáo | FOREIGN KEY → tracks.track_id |
| `reason` | ENUM | Lý do: 'copyright', 'inappropriate_content', 'spam', 'hate_speech', 'violence', 'other' | NOT NULL |
| `additional_details` | TEXT | Mô tả chi tiết | NULLABLE |
| `report_date` | TIMESTAMP | Thời gian báo cáo | DEFAULT CURRENT_TIMESTAMP |
| `status` | ENUM | Trạng thái: 'pending', 'investigating', 'resolved_valid', 'resolved_invalid', 'dismissed' | DEFAULT 'pending' |
| `resolution_note` | TEXT | Ghi chú xử lý | NULLABLE |
| `resolved_at` | TIMESTAMP | Thời gian xử lý | NULLABLE |
| `resolved_by` | VARCHAR(36) | ID admin xử lý | FOREIGN KEY → admin.admin_id |

### 🔹 BẢNG `track_violations` - Vi phạm bài hát
**Mục đích**: Lưu trữ lịch sử vi phạm và hành động xử lý

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `violation_id` | VARCHAR(36) | Mã vi phạm (UUID) | PRIMARY KEY |
| `track_id` | VARCHAR(36) | ID bài hát | FOREIGN KEY → tracks.track_id |
| `report_id` | VARCHAR(36) | ID báo cáo liên quan | FOREIGN KEY → track_reports.report_id |
| `violation_type` | ENUM | Loại vi phạm: 'copyright', 'inappropriate_content', 'spam', 'hate_speech', 'violence', 'other' | NOT NULL |
| `action_type` | ENUM | Hành động: 'warning', 'temporary_ban', 'permanent_ban', 'content_removal' | NOT NULL |
| `violation_details` | TEXT | Chi tiết vi phạm | NOT NULL |
| `violation_date` | TIMESTAMP | Ngày vi phạm | DEFAULT CURRENT_TIMESTAMP |
| `actioned_by` | VARCHAR(36) | ID admin xử lý | FOREIGN KEY → admin.admin_id |
| `action_reason` | TEXT | Lý do hành động | NOT NULL |
| `ban_start_date` | TIMESTAMP | Thời gian bắt đầu cấm | NULLABLE |
| `ban_end_date` | TIMESTAMP | Thời gian kết thúc cấm | NULLABLE |
| `is_active` | BOOLEAN | Vi phạm còn hiệu lực | DEFAULT true |

### 🔹 BẢNG `track_restoration_history` - Lịch sử khôi phục
**Mục đích**: Lưu trữ lịch sử khôi phục bài hát bị cấm

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `restoration_id` | VARCHAR(36) | Mã khôi phục (UUID) | PRIMARY KEY |
| `track_id` | VARCHAR(36) | ID bài hát | FOREIGN KEY → tracks.track_id |
| `violation_id` | VARCHAR(36) | ID vi phạm được khôi phục | FOREIGN KEY → track_violations.violation_id |
| `restored_at` | TIMESTAMP | Thời gian khôi phục | DEFAULT CURRENT_TIMESTAMP |
| `restored_by` | VARCHAR(36) | ID admin khôi phục | FOREIGN KEY → admin.admin_id |
| `restoration_reason` | TEXT | Lý do khôi phục | NOT NULL |
| `restoration_notes` | TEXT | Ghi chú thêm | NULLABLE |

### 🔹 BẢNG `report_notifications` - Thông báo báo cáo
**Mục đích**: Thông báo cho nghệ sĩ về tình trạng bài hát

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `notification_id` | VARCHAR(36) | Mã thông báo (UUID) | PRIMARY KEY |
| `artist_id` | VARCHAR(36) | ID nghệ sĩ nhận thông báo | FOREIGN KEY → artists.artist_id |
| `track_id` | VARCHAR(36) | ID bài hát liên quan | FOREIGN KEY → tracks.track_id |
| `violation_id` | VARCHAR(36) | ID vi phạm | FOREIGN KEY → track_violations.violation_id |
| `restoration_id` | VARCHAR(36) | ID khôi phục | FOREIGN KEY → track_restoration_history.restoration_id |
| `notification_type` | ENUM | Loại: 'track_banned', 'track_under_review', 'track_restored', 'track_warning', 'track_appeal_result' | NOT NULL |
| `title` | VARCHAR(255) | Tiêu đề thông báo | NOT NULL |
| `message` | TEXT | Nội dung thông báo | NOT NULL |
| `additional_data` | JSON | Dữ liệu bổ sung | NULLABLE |
| `is_read` | BOOLEAN | Đã đọc | DEFAULT false |
| `read_at` | TIMESTAMP | Thời gian đọc | NULLABLE |
| `priority` | ENUM | Độ ưu tiên: 'low', 'medium', 'high', 'urgent' | DEFAULT 'medium' |
| `created_at` | TIMESTAMP | Thời gian tạo | DEFAULT CURRENT_TIMESTAMP |
| `updated_at` | TIMESTAMP | Thời gian cập nhật | DEFAULT CURRENT_TIMESTAMP |

---

## 🎨 NHÓM BẢNG ĐĂNG KÝ NGHỆ SĨ

### 🔹 BẢNG `artist_applications` - Đơn đăng ký nghệ sĩ
**Mục đích**: Lưu trữ đơn đăng ký trở thành nghệ sĩ

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `application_id` | VARCHAR(36) | Mã đơn đăng ký (UUID) | PRIMARY KEY |
| `user_id` | VARCHAR(36) | ID người đăng ký | FOREIGN KEY → users.user_id |
| `full_name` | VARCHAR(100) | Họ tên đầy đủ | NOT NULL |
| `stage_name` | VARCHAR(100) | Tên nghệ danh | NULLABLE |
| `genre` | VARCHAR(50) | Thể loại nhạc | NOT NULL |
| `email` | VARCHAR(100) | Email liên hệ | NOT NULL |
| `phone` | VARCHAR(20) | Số điện thoại | NOT NULL |
| `social_media` | TEXT | Liên kết mạng xã hội | NULLABLE |
| `demoaudio_url` | VARCHAR(255) | URL demo nhạc | NOT NULL |
| `status` | ENUM | Trạng thái: 'pending', 'approved', 'rejected' | DEFAULT 'pending' |
| `admin_notes` | TEXT | Ghi chú của admin | NULLABLE |
| `artist_profile_url` | VARCHAR(255) | URL profile nghệ sĩ | NULLABLE |
| `reviewed_at` | TIMESTAMP | Thời gian duyệt | NULLABLE |
| `reviewed_by` | VARCHAR(36) | ID admin duyệt | FOREIGN KEY → users.user_id |
| `artist_id` | VARCHAR(36) | ID nghệ sĩ được tạo | FOREIGN KEY → artists.artist_id |
| `created_at` | TIMESTAMP | Thời gian tạo | DEFAULT CURRENT_TIMESTAMP |
| `updated_at` | TIMESTAMP | Thời gian cập nhật | DEFAULT CURRENT_TIMESTAMP |

### 🔹 BẢNG `track_submissions` - Bài hát chờ duyệt
**Mục đích**: Lưu trữ bài hát được gửi để phê duyệt

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `submission_id` | VARCHAR(36) | Mã submission (UUID) | PRIMARY KEY |
| `title` | VARCHAR(255) | Tiêu đề bài hát | NOT NULL |
| `duration` | INTEGER | Thời lượng (giây) | NOT NULL |
| `isrc` | VARCHAR(20) | Mã ISRC | NULLABLE |
| `explicit` | BOOLEAN | Nội dung người lớn | DEFAULT false |
| `audio_url` | VARCHAR(255) | URL file âm thanh | NOT NULL |
| `trackimage_url` | VARCHAR(255) | URL ảnh bài hát | NULLABLE |
| `artist_id` | VARCHAR(36) | ID nghệ sĩ | FOREIGN KEY → artists.artist_id |
| `submitted_by` | VARCHAR(36) | ID người gửi | FOREIGN KEY → users.user_id |
| `submitted_at` | TIMESTAMP | Thời gian gửi | DEFAULT CURRENT_TIMESTAMP |
| `status` | ENUM | Trạng thái: 'pending', 'approved', 'rejected' | DEFAULT 'pending' |
| `reviewed_at` | TIMESTAMP | Thời gian duyệt | NULLABLE |
| `reviewed_by` | VARCHAR(36) | ID admin duyệt | FOREIGN KEY → users.user_id |
| `rejection_reason` | TEXT | Lý do từ chối | NULLABLE |
| `metadata` | JSON | Thông tin bổ sung | NULLABLE |
| `created_at` | TIMESTAMP | Thời gian tạo | DEFAULT CURRENT_TIMESTAMP |
| `updated_at` | TIMESTAMP | Thời gian cập nhật | DEFAULT CURRENT_TIMESTAMP |

---

## 💳 NHÓM BẢNG ĐĂNG KÝ & THANH TOÁN

### 🔹 BẢNG `subscriptions` - Đăng ký gói dịch vụ
**Mục đích**: Lưu trữ thông tin đăng ký gói premium

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `id` | VARCHAR(36) | Mã đăng ký (UUID) | PRIMARY KEY |
| `user_id` | VARCHAR(36) | ID người dùng | FOREIGN KEY → users.user_id |
| `plan_type` | ENUM | Loại gói: 'free', 'premium' | DEFAULT 'free' |
| `status` | ENUM | Trạng thái: 'active', 'expired', 'cancelled', 'pending' | DEFAULT 'active' |
| `start_date` | DATE | Ngày bắt đầu | NOT NULL |
| `end_date` | DATE | Ngày kết thúc | NULLABLE |
| `auto_renew` | BOOLEAN | Tự động gia hạn | DEFAULT true |
| `payment_method` | VARCHAR(255) | Phương thức thanh toán | NULLABLE |
| `amount` | DECIMAL(8,2) | Số tiền | NULLABLE |
| `currency` | VARCHAR(3) | Loại tiền tệ | DEFAULT 'USD' |
| `created_at` | TIMESTAMP | Thời gian tạo | DEFAULT CURRENT_TIMESTAMP |
| `updated_at` | TIMESTAMP | Thời gian cập nhật | DEFAULT CURRENT_TIMESTAMP |

### 🔹 BẢNG `subscription_payments` - Lịch sử thanh toán
**Mục đích**: Lưu trữ lịch sử thanh toán đăng ký

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `id` | VARCHAR(36) | Mã thanh toán (UUID) | PRIMARY KEY |
| `subscription_id` | VARCHAR(36) | ID đăng ký | FOREIGN KEY → subscriptions.id |
| `user_id` | VARCHAR(36) | ID người dùng | FOREIGN KEY → users.user_id |
| `payment_method` | VARCHAR(255) | Phương thức thanh toán | NOT NULL |
| `payment_id` | VARCHAR(255) | ID thanh toán PayPal | NULLABLE |
| `transaction_id` | VARCHAR(255) | ID giao dịch | NULLABLE |
| `amount` | DECIMAL(8,2) | Số tiền | NOT NULL |
| `currency` | VARCHAR(3) | Loại tiền tệ | DEFAULT 'USD' |
| `status` | ENUM | Trạng thái: 'completed', 'failed', 'pending' | DEFAULT 'pending' |
| `payment_date` | TIMESTAMP | Thời gian thanh toán | NOT NULL |
| `payer_email` | VARCHAR(255) | Email người thanh toán | NULLABLE |
| `payer_name` | VARCHAR(255) | Tên người thanh toán | NULLABLE |
| `payer_id` | VARCHAR(255) | ID người thanh toán | NULLABLE |
| `created_at` | TIMESTAMP | Thời gian tạo | DEFAULT CURRENT_TIMESTAMP |
| `updated_at` | TIMESTAMP | Thời gian cập nhật | DEFAULT CURRENT_TIMESTAMP |

---

## 📊 NHÓM BẢNG THEO DÕI & TƯƠNG TÁC

### 🔹 BẢNG `user_follows_artists` - Theo dõi nghệ sĩ
**Mục đích**: Lưu trữ quan hệ theo dõi nghệ sĩ

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `user_id` | VARCHAR(36) | ID người dùng | FOREIGN KEY → users.user_id |
| `artist_id` | VARCHAR(36) | ID nghệ sĩ | FOREIGN KEY → artists.artist_id |
| `followed_at` | TIMESTAMP | Thời gian theo dõi | DEFAULT CURRENT_TIMESTAMP |

**Khóa chính**: Composite key (`user_id`, `artist_id`)

### 🔹 BẢNG `user_follows_creators` - Theo dõi creator
**Mục đích**: Lưu trữ quan hệ theo dõi creator podcast

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `user_id` | VARCHAR(36) | ID người dùng | FOREIGN KEY → users.user_id |
| `creator_id` | VARCHAR(36) | ID creator | FOREIGN KEY → creator.creator_id |
| `followed_at` | TIMESTAMP | Thời gian theo dõi | DEFAULT CURRENT_TIMESTAMP |

**Khóa chính**: Composite key (`user_id`, `creator_id`)

### 🔹 BẢNG `user_recently_played` - Lịch sử nghe gần đây
**Mục đích**: Lưu trữ lịch sử nghe nội dung gần đây

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `id` | VARCHAR(36) | Mã định danh (UUID) | PRIMARY KEY |
| `user_id` | VARCHAR(36) | ID người dùng | FOREIGN KEY → users.user_id |
| `content_type` | ENUM | Loại nội dung: 'track', 'podcast' | NOT NULL |
| `content_id` | VARCHAR(36) | ID nội dung | NOT NULL |
| `played_at` | TIMESTAMP | Thời gian nghe | DEFAULT CURRENT_TIMESTAMP |

### 🔹 BẢNG `user_playback_state` - Trạng thái phát nhạc
**Mục đích**: Lưu trữ trạng thái phát nhạc hiện tại của người dùng

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `user_id` | VARCHAR(36) | ID người dùng | PRIMARY KEY |
| `current_content_id` | VARCHAR(36) | ID nội dung đang phát | NULLABLE |
| `content_type` | ENUM | Loại nội dung: 'track', 'podcast' | NULLABLE |
| `current_position_ms` | INTEGER | Vị trí hiện tại (milliseconds) | DEFAULT 0 |
| `repeat_mode` | ENUM | Chế độ lặp: 'off', 'playlist', 'track' | DEFAULT 'off' |
| `shuffle_mode` | BOOLEAN | Chế độ ngẫu nhiên | DEFAULT false |
| `is_playing` | BOOLEAN | Đang phát | DEFAULT false |
| `volume_percent` | INTEGER | Âm lượng (%) | DEFAULT 100 |
| `updated_at` | TIMESTAMP | Thời gian cập nhật | DEFAULT CURRENT_TIMESTAMP |

### 🔹 BẢNG `search_history` - Lịch sử tìm kiếm
**Mục đích**: Lưu trữ lịch sử tìm kiếm của người dùng

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `id` | BIGINT | Mã định danh tự tăng | PRIMARY KEY |
| `user_id` | VARCHAR(36) | ID người dùng | FOREIGN KEY → users.user_id |
| `search_query` | VARCHAR(255) | Từ khóa tìm kiếm | NOT NULL |
| `search_type` | ENUM | Loại tìm kiếm: 'all', 'track', 'artist', 'podcast', 'creator' | DEFAULT 'all' |
| `result_count` | INTEGER | Số kết quả | DEFAULT 0 |
| `ip_address` | VARCHAR(45) | Địa chỉ IP | NULLABLE |
| `searched_at` | TIMESTAMP | Thời gian tìm kiếm | DEFAULT CURRENT_TIMESTAMP |

---

## 🔧 NHÓM BẢNG HỆ THỐNG & TIỆN ÍCH

### 🔹 BẢNG `admin_audit_log` - Nhật ký hoạt động admin
**Mục đích**: Ghi lại tất cả hoạt động của admin

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `log_id` | BIGINT | Mã nhật ký tự tăng | PRIMARY KEY |
| `admin_id` | VARCHAR(36) | ID admin | FOREIGN KEY → admin.admin_id |
| `action_type` | VARCHAR(100) | Loại hành động | NOT NULL |
| `content_type` | ENUM | Loại nội dung: 'track', 'album', 'playlist', 'podcast', 'application' | NOT NULL |
| `content_id` | VARCHAR(36) | ID nội dung | NOT NULL |
| `action_time` | TIMESTAMP | Thời gian thực hiện | DEFAULT CURRENT_TIMESTAMP |
| `details` | TEXT | Chi tiết hành động | NULLABLE |

### 🔹 BẢNG `downloads` - Lịch sử tải xuống
**Mục đích**: Quản lý tệp tải xuống cho người dùng premium

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `id` | BIGINT | Mã định danh tự tăng | PRIMARY KEY |
| `user_id` | VARCHAR(36) | ID người dùng | FOREIGN KEY → users.user_id |
| `content_id` | VARCHAR(36) | ID nội dung | NOT NULL |
| `content_type` | ENUM | Loại nội dung: 'podcast', 'track' | NOT NULL |
| `path` | VARCHAR(255) | Đường dẫn file | NOT NULL |
| `download_token` | VARCHAR(36) | Token tải xuống | UNIQUE |
| `status` | ENUM | Trạng thái: 'initiated', 'completed', 'failed' | DEFAULT 'initiated' |
| `file_size` | BIGINT | Kích thước file (bytes) | NULLABLE |
| `original_filename` | VARCHAR(255) | Tên file gốc | NULLABLE |
| `safe_filename` | VARCHAR(255) | Tên file an toàn | NULLABLE |
| `completed_at` | TIMESTAMP | Thời gian hoàn thành | NULLABLE |
| `created_at` | TIMESTAMP | Thời gian tạo | DEFAULT CURRENT_TIMESTAMP |
| `updated_at` | TIMESTAMP | Thời gian cập nhật | DEFAULT CURRENT_TIMESTAMP |

### 🔹 BẢNG `user_queue` - Hàng đợi phát nhạc
**Mục đích**: Quản lý hàng đợi phát nhạc của người dùng

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `id` | VARCHAR(36) | Mã hàng đợi (UUID) | PRIMARY KEY |
| `user_id` | VARCHAR(36) | ID người dùng | FOREIGN KEY → users.user_id |
| `created_at` | TIMESTAMP | Thời gian tạo | DEFAULT CURRENT_TIMESTAMP |

### 🔹 BẢNG `queue_content` - Nội dung hàng đợi
**Mục đích**: Lưu trữ nội dung trong hàng đợi phát

| Trường | Kiểu dữ liệu | Mô tả | Ràng buộc |
|--------|-------------|-------|-----------|
| `id` | VARCHAR(36) | Mã định danh (UUID) | PRIMARY KEY |
| `queue_id` | VARCHAR(36) | ID hàng đợi | FOREIGN KEY → user_queue.id |
| `content_type` | ENUM | Loại nội dung: 'track', 'podcast' | NOT NULL |
| `content_id` | VARCHAR(36) | ID nội dung | NOT NULL |
| `original_order` | INTEGER | Thứ tự gốc | NOT NULL |
| `shuffle_order` | INTEGER | Thứ tự random | NULLABLE |
| `created_at` | TIMESTAMP | Thời gian tạo | DEFAULT CURRENT_TIMESTAMP |

---

## 📈 TỔNG KẾT

### 📊 THỐNG KÊ CSDL:
- **Tổng số bảng**: 30+ bảng
- **Bảng chính**: 8 bảng (users, tracks, artists, albums, playlists, podcasts, genres, admin)
- **Bảng quan hệ**: 10+ bảng liên kết
- **Bảng hệ thống**: 12+ bảng hỗ trợ

### 🔗 CÁC QUAN HỆ CHÍNH:
1. **User → Artist/Creator**: 1-N (một user có thể là nhiều artist/creator)
2. **Artist → Track**: M-N qua `artist_tracks`
3. **Track → Genre**: M-N qua `track_genres`
4. **Playlist → Content**: M-N qua `playlist_content`
5. **User → Subscription**: 1-N (lịch sử đăng ký)
6. **Track → Reports**: 1-N (một track có thể bị báo cáo nhiều lần)

### 🛡️ TÍNH NĂNG BẢO MẬT:
- Sử dụng UUID làm primary key
- Foreign key constraints đầy đủ
- Soft delete cho một số bảng quan trọng
- Audit log cho admin activities
- Mã hóa password với hash

### 📱 TÍNH NĂNG CHÍNH:
- ✅ Streaming nhạc và podcast
- ✅ Hệ thống kiểm duyệt nội dung
- ✅ Quản lý báo cáo vi phạm
- ✅ Đăng ký nghệ sĩ
- ✅ Gói đăng ký premium
- ✅ Theo dõi lịch sử và tương tác
- ✅ Hàng đợi phát nhạc
- ✅ Tìm kiếm và đề xuất 