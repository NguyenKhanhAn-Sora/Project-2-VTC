/**
 * Utility để hiển thị thông báo với tên Yfitops
 * Thay thế cho alert() để hiển thị "Yfitops cho biết" thay vì "localhost:5173 cho biết"
 */

// Hàm hiển thị thông báo với tên Yfitops
export const showYfitopsNotification = (title, body = '') => {
    // Kiểm tra xem trình duyệt có hỗ trợ Notification API không
    if ('Notification' in window) {
        // Yêu cầu quyền nếu chưa có
        if (Notification.permission === 'default') {
            Notification.requestPermission().then(permission => {
                if (permission === 'granted') {
                    new Notification(title, {
                        body: body,
                        icon: '/favicon.ico',
                        tag: 'yfitops-notification'
                    });
                } else {
                    // Fallback to alert with Yfitops prefix if permission denied
                    alert(`Yfitops: ${title}${body ? '\n' + body : ''}`);
                }
            });
        } else if (Notification.permission === 'granted') {
            new Notification(title, {
                body: body,
                icon: '/favicon.ico',
                tag: 'yfitops-notification'
            });
        } else {
            // Fallback to alert with Yfitops prefix if permission denied
            alert(`Yfitops: ${title}${body ? '\n' + body : ''}`);
        }
    } else {
        // Fallback to alert with Yfitops prefix if Notification API not supported
        alert(`Yfitops: ${title}${body ? '\n' + body : ''}`);
    }
};

// Hàm hiển thị alert đơn giản với prefix Yfitops
export const showYfitopsAlert = (message) => {
    alert(`Yfitops: ${message}`);
};

// Export default để dễ sử dụng
export default showYfitopsNotification; 