@echo off
echo.
echo ======================================
echo 🎵 Track Upload Tests Runner
echo ======================================
echo.

REM Kiểm tra PHPUnit
if not exist "vendor\phpunit\phpunit\phpunit" (
    echo ❌ PHPUnit không tìm thấy. Chạy: composer install
    pause
    exit /b 1
)

echo 🔧 Chuẩn bị database test...
php artisan migrate:fresh --env=testing --force

echo.
echo 🧪 Chạy Track Upload Tests...
echo ======================================

REM Chạy tests với output đẹp
php vendor\phpunit\phpunit\phpunit tests\Feature\TrackUploadTest.php --testdox

echo.
echo ======================================

if %ERRORLEVEL% == 0 (
    echo ✅ Tất cả tests PASSED!
    echo.
    echo 📊 Các test case đã chạy:
    echo   ✓ TM_001: Upload thành công với artist approved
    echo   ✓ TM_002: Fail khi không có quyền artist
    echo   ✓ TM_003: Fail khi chưa authentication
    echo   ✓ TM_004: Fail khi thiếu title
    echo   ✓ TM_005: Auto-create artist
    echo   ✓ TM_006: Upload với featured artists
    echo   ✓ TM_007: Upload với genres
    echo   ✓ TM_008: Upload với image
    echo   ✓ TM_009: Upload explicit content
    echo.
    echo 🎉 Track Upload functionality hoạt động tốt!
) else (
    echo ❌ Một số tests FAILED
    echo.
    echo 🔍 Để debug chi tiết, chạy:
    echo php vendor\phpunit\phpunit\phpunit tests\Feature\TrackUploadTest.php --stop-on-failure
)

echo.
pause 