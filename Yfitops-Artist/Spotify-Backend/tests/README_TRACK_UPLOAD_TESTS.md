# Unit Tests cho Track Upload

## 📋 Tổng quan

File này chứa các unit test cho chức năng upload track trong Spotify Lite project. Tests được thiết kế để kiểm tra toàn bộ flow upload từ user authentication đến lưu track submission.

## 🧪 Danh sách Test Cases

| Test Case ID | Tên Test | Mô tả | Expected Result |
|--------------|----------|-------|-----------------|
| TM_001 | `test_upload_track_success_with_approved_artist` | Upload track thành công với artist đã approved | HTTP 200, track submission được tạo |
| TM_002 | `test_upload_track_fails_without_artist_permission` | Upload thất bại khi user không có quyền artist | HTTP 403 |
| TM_003 | `test_upload_track_fails_without_authentication` | Upload thất bại khi chưa đăng nhập | HTTP 401 |
| TM_004 | `test_upload_track_fails_without_title` | Upload thất bại khi thiếu title | HTTP 400 |
| TM_005 | `test_upload_track_auto_creates_artist` | Auto-create artist nếu user chưa có | HTTP 200, artist được tạo |
| TM_006 | `test_upload_track_with_featured_artists` | Upload với featured artists | HTTP 200, metadata chứa featured artists |
| TM_007 | `test_upload_track_with_genres` | Upload với genres | HTTP 200, metadata chứa genres |
| TM_008 | `test_upload_track_with_image` | Upload với track image | HTTP 200, có trackimage_url |
| TM_009 | `test_upload_track_with_explicit_content` | Upload với explicit content | HTTP 200, explicit = true |

## 🚀 Cách chạy tests

### 1. Chuẩn bị môi trường
```bash
# Cài đặt dependencies
composer install

# Chuẩn bị database test
php artisan migrate:fresh --env=testing --force
```

### 2. Chạy tất cả tests
```bash
php vendor/phpunit/phpunit/phpunit tests/Feature/TrackUploadTest.php
```

### 3. Chạy test cụ thể
```bash
# Test upload thành công
php vendor/phpunit/phpunit/phpunit tests/Feature/TrackUploadTest.php --filter test_upload_track_success

# Test authentication
php vendor/phpunit/phpunit/phpunit tests/Feature/TrackUploadTest.php --filter test_upload_track_fails_without_authentication
```

### 4. Chạy với verbose output
```bash
php vendor/phpunit/phpunit/phpunit tests/Feature/TrackUploadTest.php --testdox
```

## 🔧 Cấu trúc Test

### Setup
- Sử dụng `RefreshDatabase` để database clean cho mỗi test
- Fake S3 storage để không upload file thật
- Tạo helper methods để tạo test data

### Test Data
```php
// User với role artist
$user = $this->createArtistUser([
    'display_name' => 'Test Artist',
    'email' => 'artist@test.com'
]);

// Artist record
$artist = $this->createArtist($user);

// Artist application approved
$this->createApprovedArtistApplication($user, $artist);
```

### Assertions
- HTTP Status Codes
- JSON Response Structure
- Database Records
- Metadata Content

## 🛠️ Helper Methods

### `createArtistUser($attributes = [])`
Tạo user với role artist có đầy đủ thông tin

### `createArtist($user, $attributes = [])`
Tạo artist record liên kết với user

### `createApprovedArtistApplication($user, $artist)`
Tạo artist application đã được approved

## 📊 Coverage

Tests cover các scenarios:
- ✅ Happy path - upload thành công
- ❌ Authentication failures
- ❌ Authorization failures  
- ❌ Validation failures
- 🔄 Auto-creation flows
- 📎 File upload scenarios
- 🎵 Metadata scenarios

## 🚨 Lưu ý

1. **Database Schema**: Tests sử dụng `display_name` và `password_hash` như trong database thực
2. **File Upload**: Sử dụng fake files, không upload thật lên S3
3. **Storage**: Fake storage để tránh tạo file thật
4. **Authentication**: Sử dụng Laravel Sanctum
5. **Database**: Mỗi test chạy với database clean

## 🔍 Troubleshooting

### Test fails với database error:
```bash
# Chạy lại migration
php artisan migrate:fresh --env=testing --force
```

### Test fails với authentication error:
```bash
# Kiểm tra Sanctum configuration
php artisan config:clear
```

### Test fails với file upload error:
```bash
# Đảm bảo storage được fake
Storage::fake('s3');
Storage::fake('local');
```

## 📈 Kết quả mong đợi

Khi chạy thành công:
```
Track Upload Tests
✓ TM_001: Upload track success with approved artist
✓ TM_002: Upload track fails without artist permission  
✓ TM_003: Upload track fails without authentication
✓ TM_004: Upload track fails without title
✓ TM_005: Upload track auto creates artist
✓ TM_006: Upload track with featured artists
✓ TM_007: Upload track with genres
✓ TM_008: Upload track with image
✓ TM_009: Upload track with explicit content

Tests: 9, Assertions: 25+, Time: < 10s
``` 