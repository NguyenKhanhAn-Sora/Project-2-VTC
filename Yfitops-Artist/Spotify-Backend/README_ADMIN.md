# Hướng dẫn quản lý Admin

## Tạo tài khoản Admin mới

Để tạo tài khoản admin mới, sử dụng script `create_admin_user.php`:

```bash
php create_admin_user.php
```

Script sẽ yêu cầu bạn nhập:
- Email admin
- Tên hiển thị (có thể để trống, mặc định là "Admin User")
- Mật khẩu (có thể để trống, mặc định là "admin123")

## Tài khoản Admin hiện có

Hiện tại hệ thống có các tài khoản admin:

1. **Admin chính**: `tulethanh0000@gmail.com`
2. **Admin demo**: `admin2@example.com` (password: admin123)

## Hệ thống bảo mật Admin

### Frontend Protection
Tất cả các trang admin được bảo vệ bởi `WithAdminAuth` Higher-Order Component:

- **AdminDashboard**: Trang chính admin
- **History**: Lịch sử xét duyệt
- **ContentModeration**: Kiểm duyệt nội dung
- **ArtistApplications**: Đơn đăng ký nghệ sĩ

### Backend Protection
API endpoints admin được bảo vệ bởi:

- **Middleware auth:sanctum**: Xác thực token
- **Middleware admin**: Kiểm tra role admin
- **API endpoint check-role**: `/api/admin/check-role` để verify quyền

### Luồng xác thực

1. User đăng nhập → Nhận token
2. Truy cập trang admin → `WithAdminAuth` kiểm tra
3. Gọi API `/api/admin/check-role` → Verify role
4. Nếu không phải admin → Hiển thị thông báo lỗi + nút đăng xuất
5. Nếu là admin → Cho phép truy cập

## Xử lý lỗi phổ biến

### Lỗi 403 Forbidden
- **Nguyên nhân**: User không có role admin hoặc token cũ
- **Giải pháp**: Đăng xuất và đăng nhập lại

### Lỗi 401 Unauthorized  
- **Nguyên nhân**: Token hết hạn hoặc không hợp lệ
- **Giải pháp**: Đăng nhập lại

### Lỗi "Bạn không có quyền truy cập"
- **Nguyên nhân**: Tài khoản không có role admin
- **Giải pháp**: Liên hệ admin để cấp quyền

## Cấp quyền Admin cho user hiện có

```php
// Sử dụng tinker
php artisan tinker

// Tìm user và cập nhật role
$user = App\Models\User::where('email', 'user@example.com')->first();
$user->role = 'admin';
$user->save();
```

## Kiểm tra danh sách Admin

```php
// Sử dụng tinker
php artisan tinker

// Lấy danh sách admin
App\Models\User::where('role', 'admin')->get(['email', 'display_name', 'created_at']);
```

## Gỡ quyền Admin

```php
// Sử dụng tinker
php artisan tinker

// Tìm user và cập nhật role
$user = App\Models\User::where('email', 'admin@example.com')->first();
$user->role = 'user'; // hoặc 'artist'
$user->save();
```

## Lưu ý bảo mật

1. **Không chia sẻ thông tin đăng nhập admin**
2. **Thường xuyên thay đổi mật khẩu**
3. **Chỉ cấp quyền admin cho người tin cậy**
4. **Kiểm tra log truy cập định kỳ**
5. **Backup database trước khi thay đổi quyền** 