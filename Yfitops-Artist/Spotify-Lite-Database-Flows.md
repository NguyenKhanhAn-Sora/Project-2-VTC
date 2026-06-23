# TÀI LIỆU CÁC LUỒNG NGHIỆP VỤ & BẢNG LIÊN QUAN - SPOTIFY LITE

## 📋 TỔNG QUAN CÁC LUỒNG NGHIỆP VỤ

Hệ thống Spotify Lite được chia thành 8 luồng nghiệp vụ chính:

1. **🔐 Luồng Đăng ký & Xác thực người dùng**
2. **🎨 Luồng Đăng ký nghệ sĩ** 
3. **📤 Luồng Upload & Kiểm duyệt nội dung**
4. **🎵 Luồng Streaming & Phát nhạc**
5. **⚠️ Luồng Báo cáo & Xử lý vi phạm**
6. **💳 Luồng Đăng ký Premium & Thanh toán**
7. **📝 Luồng Quản lý Playlist & Tương tác**
8. **🛡️ Luồng Quản trị hệ thống**

---

## 🔐 LUỒNG 1: ĐĂNG KÝ & XÁC THỰC NGƯỜI DÙNG

### 📖 MÔ TẢ LUỒNG:
Quản lý việc đăng ký, đăng nhập, xác thực và quản lý thông tin cá nhân của người dùng.

### 🗃️ CÁC BẢNG THAM GIA:

#### 🔹 BẢNG `users` - Thông tin người dùng chính
**Vai trò trong luồng**: Bảng trung tâm lưu trữ tất cả thông tin người dùng
**Mục đích**: Quản lý tài khoản, thông tin cá nhân và quyền hạn

| Trường quan trọng | Ý nghĩa trong luồng |
|------------------|---------------------|
| `user_id` | Định danh duy nhất cho mỗi người dùng |
| `email` | Địa chỉ email đăng nhập |
| `password_hash` | Mật khẩu mã hóa để xác thực |
| `role` | Phân quyền: 'user', 'artist', 'admin' |
| `account_type` | Loại tài khoản: 'free', 'premium' |
| `email_verified_at` | Xác nhận email đã được verify |
| `google_id` | Hỗ trợ đăng nhập qua Google OAuth |

#### 🔹 BẢNG `search_history` - Lịch sử tìm kiếm
**Vai trò trong luồng**: Theo dõi hoạt động tìm kiếm của người dùng
**Mục đích**: Cung cấp gợi ý tìm kiếm và phân tích hành vi user

| Trường quan trọng | Ý nghĩa trong luồng |
|------------------|---------------------|
| `user_id` | Liên kết với người dùng thực hiện tìm kiếm |
| `search_query` | Từ khóa tìm kiếm |
| `search_type` | Loại tìm kiếm: 'all', 'track', 'artist', 'podcast' |
| `ip_address` | Địa chỉ IP để bảo mật |

### 🔄 LUỒNG HOẠT ĐỘNG:
1. **Đăng ký**: Tạo record mới trong `users`
2. **Xác thực email**: Cập nhật `email_verified_at`
3. **Đăng nhập**: Verify `email` và `password_hash`
4. **OAuth Google**: Sử dụng `google_id`
5. **Tìm kiếm**: Ghi log vào `search_history`

---

## 🎨 LUỒNG 2: ĐĂNG KÝ NGHỆ SĨ

### 📖 MÔ TẢ LUỒNG:
Quản lý quy trình đăng ký trở thành nghệ sĩ từ người dùng thông thường.

### 🗃️ CÁC BẢNG THAM GIA:

#### 🔹 BẢNG `artist_applications` - Đơn đăng ký nghệ sĩ
**Vai trò trong luồng**: Bảng chính quản lý đơn đăng ký
**Mục đích**: Lưu trữ thông tin đăng ký và trạng thái xử lý

| Trường quan trọng | Ý nghĩa trong luồng |
|------------------|---------------------|
| `application_id` | Mã đơn đăng ký duy nhất |
| `user_id` | Người dùng nộp đơn |
| `full_name` | Tên thật của nghệ sĩ |
| `stage_name` | Tên nghệ danh |
| `demoaudio_url` | File demo để đánh giá tài năng |
| `status` | Trạng thái: 'pending', 'approved', 'rejected' |
| `reviewed_by` | Admin xem xét đơn |
| `artist_id` | ID nghệ sĩ được tạo khi approved |

#### 🔹 BẢNG `artists` - Thông tin nghệ sĩ
**Vai trò trong luồng**: Bảng lưu trữ thông tin nghệ sĩ sau khi được duyệt
**Mục đích**: Quản lý profile và hoạt động của nghệ sĩ

| Trường quan trọng | Ý nghĩa trong luồng |
|------------------|---------------------|
| `artist_id` | ID nghệ sĩ được tạo từ application |
| `user_id` | Liên kết với tài khoản user gốc |
| `name` | Tên nghệ sĩ (từ stage_name hoặc full_name) |
| `verified` | Trạng thái xác thực nghệ sĩ |
| `bio` | Tiểu sử nghệ sĩ |

#### 🔹 BẢNG `users` - Cập nhật role
**Vai trò trong luồng**: Cập nhật quyền hạn sau khi được duyệt
**Mục đích**: Thay đổi role từ 'user' thành 'artist'

### 🔄 LUỒNG HOẠT ĐỘNG:
1. **Nộp đơn**: Tạo record trong `artist_applications`
2. **Chờ duyệt**: Status = 'pending'
3. **Admin xem xét**: Cập nhật `reviewed_by`, `admin_notes`
4. **Được duyệt**: 
   - Tạo record mới trong `artists`
   - Cập nhật `role` trong `users` thành 'artist'
   - Set `status` = 'approved', ghi `artist_id`
5. **Bị từ chối**: Set `status` = 'rejected'

---

## 📤 LUỒNG 3: UPLOAD & KIỂM DUYỆT NỘI DUNG

### 📖 MÔ TẢ LUỒNG:
Quản lý việc upload bài hát/podcast và quy trình kiểm duyệt nội dung.

### 🗃️ CÁC BẢNG THAM GIA:

#### 🔹 BẢNG `track_submissions` - Bài hát chờ duyệt
**Vai trò trong luồng**: Staging area cho nội dung chờ kiểm duyệt
**Mục đích**: Lưu trữ tạm thời và quản lý quy trình approval

| Trường quan trọng | Ý nghĩa trong luồng |
|------------------|---------------------|
| `submission_id` | Mã định danh submission |
| `artist_id` | Nghệ sĩ upload |
| `submitted_by` | User thực hiện upload |
| `title`, `audio_url` | Thông tin bài hát |
| `status` | 'pending' → 'approved' → chuyển sang `tracks` |
| `reviewed_by` | Admin kiểm duyệt |
| `rejection_reason` | Lý do từ chối nếu có |

#### 🔹 BẢNG `tracks` - Bài hát đã được duyệt
**Vai trò trong luồng**: Bảng chính chứa nội dung đã được phê duyệt
**Mục đích**: Lưu trữ bài hát có thể stream được

| Trường quan trọng | Ý nghĩa trong luồng |
|------------------|---------------------|
| `track_id` | ID bài hát sau khi được duyệt |
| `moderation_status` | 'approved' (từ submission) |
| `uploaded_by` | Người upload gốc |
| `moderated_by` | Admin đã duyệt |
| `is_published` | Có thể stream hay không |
| `submitted_for_approval_at` | Timestamp từ submission |

#### 🔹 BẢNG `artist_tracks` - Quan hệ nghệ sĩ-bài hát
**Vai trò trong luồng**: Liên kết bài hát với nghệ sĩ sau khi approve
**Mục đích**: Quản lý quan hệ many-to-many nghệ sĩ-track

#### 🔹 BẢNG `track_genres` - Thể loại bài hát
**Vai trò trong luồng**: Phân loại bài hát theo thể loại
**Mục đích**: Hỗ trợ tìm kiếm và gợi ý

#### 🔹 BẢNG `podcast` - Podcast content
**Vai trò trong luồng**: Lưu trữ nội dung podcast
**Mục đích**: Quản lý podcast content riêng biệt với tracks

### 🔄 LUỒNG HOẠT ĐỘNG:
1. **Upload**: Tạo record trong `track_submissions`
2. **Pending**: Status = 'pending', chờ admin review
3. **Review**: Admin kiểm tra và quyết định
4. **Approved**: 
   - Tạo record mới trong `tracks`
   - Tạo liên kết trong `artist_tracks`
   - Gán thể loại trong `track_genres`
   - Set `is_published` = true
5. **Rejected**: Cập nhật `rejection_reason` trong submission

---

## 🎵 LUỒNG 4: STREAMING & PHÁT NHẠC

### 📖 MÔ TẢ LUỒNG:
Quản lý việc phát nhạc, lịch sử nghe và trạng thái playback của người dùng.

### 🗃️ CÁC BẢNG THAM GIA:

#### 🔹 BẢNG `user_playback_state` - Trạng thái phát nhạc
**Vai trò trong luồng**: Lưu trữ trạng thái phát nhạc real-time
**Mục đích**: Đồng bộ trạng thái phát nhạc giữa các thiết bị

| Trường quan trọng | Ý nghĩa trong luồng |
|------------------|---------------------|
| `user_id` | Người dùng đang nghe |
| `current_content_id` | Bài hát/podcast đang phát |
| `content_type` | 'track' hoặc 'podcast' |
| `current_position_ms` | Vị trí hiện tại trong bài |
| `is_playing` | Đang phát hay tạm dừng |
| `volume_percent` | Mức âm lượng |
| `repeat_mode`, `shuffle_mode` | Chế độ phát |

#### 🔹 BẢNG `user_recently_played` - Lịch sử nghe gần đây
**Vai trò trong luồng**: Tracking lịch sử nghe để gợi ý
**Mục đích**: Cung cấp danh sách "Recently Played"

#### 🔹 BẢNG `user_playback_history` - Lịch sử phát nhạc chi tiết
**Vai trò trong luồng**: Log chi tiết mọi lần phát nhạc
**Mục đích**: Analytics và tracking usage patterns

#### 🔹 BẢNG `user_queue` & `queue_content` - Hàng đợi phát nhạc
**Vai trò trong luồng**: Quản lý danh sách chờ phát
**Mục đích**: Tính năng queue và shuffle

| Bảng | Chức năng |
|------|-----------|
| `user_queue` | Container cho mỗi user |
| `queue_content` | Danh sách nội dung trong queue |

#### 🔹 BẢNG `downloads` - Tải xuống offline
**Vai trò trong luồng**: Quản lý tính năng offline cho premium users
**Mục đích**: Cho phép nghe offline

### 🔄 LUỒNG HOẠT ĐỘNG:
1. **Chọn bài hát**: User chọn track/podcast từ app
2. **Cập nhật playback state**: Update `user_playback_state`
3. **Bắt đầu phát**: Set `is_playing` = true, `current_position_ms` = 0
4. **Tracking progress**: Cập nhật `current_position_ms` liên tục
5. **Log history**: Ghi vào `user_recently_played` và `user_playback_history`
6. **Queue management**: Quản lý qua `user_queue` và `queue_content`
7. **Offline download**: Tạo record trong `downloads` cho premium user

---

## ⚠️ LUỒNG 5: BÁO CÁO & XỬ LÝ VI PHẠM

### 📖 MÔ TẢ LUỒNG:
Quản lý hệ thống báo cáo vi phạm, xử lý và thông báo cho nghệ sĩ.

### 🗃️ CÁC BẢNG THAM GIA:

#### 🔹 BẢNG `track_reports` - Báo cáo vi phạm
**Vai trò trong luồng**: Điểm khởi đầu của quy trình moderation
**Mục đích**: Nhận và quản lý báo cáo từ users

| Trường quan trọng | Ý nghĩa trong luồng |
|------------------|---------------------|
| `report_id` | Mã báo cáo duy nhất |
| `user_id` | Người báo cáo |
| `track_id` | Bài hát bị báo cáo |
| `reason` | Lý do: copyright, inappropriate_content, spam, etc. |
| `status` | pending → investigating → resolved |
| `resolved_by` | Admin xử lý |

#### 🔹 BẢNG `track_violations` - Vi phạm được xác nhận
**Vai trò trong luồng**: Ghi nhận vi phạm chính thức và hành động xử lý
**Mục đích**: Quản lý punishment và ban history

| Trường quan trọng | Ý nghĩa trong luồng |
|------------------|---------------------|
| `violation_id` | Mã vi phạm |
| `track_id` | Bài hát vi phạm |
| `report_id` | Báo cáo gốc (có thể null nếu admin tự phát hiện) |
| `action_type` | warning, temporary_ban, permanent_ban, content_removal |
| `ban_start_date`, `ban_end_date` | Thời gian cấm |
| `is_active` | Vi phạm còn hiệu lực |

#### 🔹 BẢNG `track_restoration_history` - Lịch sử khôi phục
**Vai trò trong luồng**: Quản lý việc khôi phục bài hát sau appeal
**Mục đích**: Transparency và audit trail

#### 🔹 BẢNG `report_notifications` - Thông báo cho nghệ sĩ
**Vai trò trong luồng**: Thông báo tự động cho nghệ sĩ về tình trạng bài hát
**Mục đích**: Communication với nghệ sĩ

| Loại thông báo | Trigger |
|----------------|---------|
| `track_banned` | Khi track bị ban |
| `track_under_review` | Khi có báo cáo |
| `track_restored` | Khi được khôi phục |
| `track_warning` | Cảnh báo |

### 🔄 LUỒNG HOẠT ĐỘNG:
1. **User báo cáo**: Tạo record trong `track_reports`
2. **Admin điều tra**: Cập nhật status = 'investigating'
3. **Xử lý vi phạm**: 
   - Tạo record trong `track_violations`
   - Cập nhật track status nếu cần
   - Tạo thông báo trong `report_notifications`
4. **Nghệ sĩ appeal**: Có thể tạo restoration request
5. **Khôi phục**: Ghi vào `track_restoration_history`

---

## 💳 LUỒNG 6: ĐĂNG KÝ PREMIUM & THANH TOÁN

### 📖 MÔ TẢ LUỒNG:
Quản lý việc upgrade lên premium và xử lý thanh toán.

### 🗃️ CÁC BẢNG THAM GIA:

#### 🔹 BẢNG `subscriptions` - Thông tin đăng ký
**Vai trò trong luồng**: Quản lý gói đăng ký và trạng thái
**Mục đích**: Track subscription lifecycle

| Trường quan trọng | Ý nghĩa trong luồng |
|------------------|---------------------|
| `user_id` | Người đăng ký |
| `plan_type` | 'free' → 'premium' |
| `status` | active, expired, cancelled, pending |
| `start_date`, `end_date` | Thời gian hiệu lực |
| `auto_renew` | Tự động gia hạn |
| `amount` | Số tiền |

#### 🔹 BẢNG `subscription_payments` - Lịch sử thanh toán
**Vai trò trong luồng**: Tracking mọi giao dịch thanh toán
**Mục đích**: Financial audit và customer support

#### 🔹 BẢNG `users` - Cập nhật account_type
**Vai trò trong luồng**: Sync trạng thái premium với user account
**Mục đích**: Authorization cho premium features

### 🔄 LUỒNG HOẠT ĐỘNG:
1. **Chọn gói premium**: User select premium plan
2. **Tạo subscription**: Record trong `subscriptions` với status = 'pending'
3. **Payment processing**: Tạo record trong `subscription_payments`
4. **Payment success**: 
   - Cập nhật subscription status = 'active'
   - Cập nhật `users.account_type` = 'premium'
5. **Auto renewal**: Tự động tạo payment mới khi hết hạn
6. **Cancel**: Set status = 'cancelled'

---

## 📝 LUỒNG 7: QUẢN LÝ PLAYLIST & TƯƠNG TÁC

### 📖 MÔ TẢ LUỒNG:
Quản lý tạo playlist, follow nghệ sĩ và tương tác xã hội.

### 🗃️ CÁC BẢNG THAM GIA:

#### 🔹 BẢNG `playlists` - Thông tin playlist
**Vai trò trong luồng**: Quản lý metadata của playlist
**Mục đích**: User-generated content organization

#### 🔹 BẢNG `playlist_content` - Nội dung playlist
**Vai trò trong luồng**: Quản lý tracks/podcasts trong playlist
**Mục đích**: Flexible content management

#### 🔹 BẢNG `user_follows_artists` - Theo dõi nghệ sĩ
**Vai trò trong luồng**: Social features
**Mục đích**: Personalization và recommendations

#### 🔹 BẢNG `user_follows_creators` - Theo dõi creator podcast
**Vai trò trong luồng**: Podcast discovery
**Mục đích**: Notification về podcast mới

#### 🔹 BẢNG `user_saves_albums` - Lưu album yêu thích
**Vai trò trong luồng**: Bookmarking
**Mục đích**: Quick access to favorite content

### 🔄 LUỒNG HOẠT ĐỘNG:
1. **Tạo playlist**: Record trong `playlists`
2. **Thêm nội dung**: Records trong `playlist_content`
3. **Follow artist**: Record trong `user_follows_artists`
4. **Save album**: Record trong `user_saves_albums`
5. **Recommendations**: Dựa vào follow data để gợi ý

---

## 🛡️ LUỒNG 8: QUẢN TRỊ HỆ THỐNG

### 📖 MÔ TẢ LUỒNG:
Quản lý hoạt động của admin và audit hệ thống.

### 🗃️ CÁC BẢNG THAM GIA:

#### 🔹 BẢNG `admin` - Thông tin admin
**Vai trò trong luồng**: Authentication và authorization cho admin
**Mục đích**: Admin account management

#### 🔹 BẢNG `admin_audit_log` - Nhật ký hoạt động
**Vai trò trong luồng**: Tracking mọi hành động của admin
**Mục đích**: Security audit và compliance

| Action types | Ví dụ |
|-------------|-------|
| Content moderation | Approve/reject tracks |
| User management | Ban/unban users |
| Artist approval | Approve artist applications |

### 🔄 LUỒNG HOẠT ĐỘNG:
1. **Admin login**: Authenticate với `admin` table
2. **Perform action**: Thực hiện tác vụ quản trị
3. **Log action**: Tự động ghi vào `admin_audit_log`
4. **Review logs**: Periodic audit review

---

## 🔗 TỔNG KẾT CÁC LUỒNG

### 📊 Ma trận bảng-luồng:

| Bảng | Luồng 1 | Luồng 2 | Luồng 3 | Luồng 4 | Luồng 5 | Luồng 6 | Luồng 7 | Luồng 8 |
|------|---------|---------|---------|---------|---------|---------|---------|---------|
| `users` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | - |
| `admin` | - | ✅ | ✅ | - | ✅ | - | - | ✅ |
| `artists` | - | ✅ | ✅ | - | ✅ | - | ✅ | ✅ |
| `tracks` | - | - | ✅ | ✅ | ✅ | - | ✅ | ✅ |
| `playlists` | - | - | - | ✅ | - | - | ✅ | - |

### 🔄 Luồng chéo:
- **Users** là trung tâm của hầu hết các luồng
- **Admin** tham gia vào các luồng kiểm duyệt và quản trị
- **Tracks** là core content liên quan đến streaming và moderation
- **Artists** bridge giữa users và content creation 