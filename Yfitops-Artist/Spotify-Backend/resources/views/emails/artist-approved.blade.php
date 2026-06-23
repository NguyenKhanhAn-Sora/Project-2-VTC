<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Đơn đăng ký nghệ sĩ đã được phê duyệt</title>
    <style>
        :root {
            --spotify-primary-color: #a78bfa;
        }
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333333;
            margin: 0;
            padding: 0;
            background-color: #f9f9f9;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #ffffff;
            border-radius: 5px;
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            padding-bottom: 20px;
            border-bottom: 1px solid #eeeeee;
        }
        .header .logo {
            width: 100px;
            height: 100px;
            margin: 0 auto 20px;
        }
        .header .logo svg {
            width: 100%;
            height: 100%;
        }
        .header h1 {
            color: var(--spotify-primary-color);
            margin: 0;
            font-size: 24px;
        }
        .content {
            padding: 20px 0;
        }
        .content p {
            margin-bottom: 15px;
        }
        .profile-url {
            background-color: #f5f5f5;
            padding: 15px;
            border-radius: 5px;
            margin: 20px 0;
            word-break: break-all;
            border-left: 4px solid var(--spotify-primary-color);
        }
        .notes {
            background-color: #f9f9f9;
            padding: 15px;
            border-radius: 5px;
            margin: 20px 0;
            font-style: italic;
        }
        .button {
            display: inline-block;
            background-color: var(--spotify-primary-color);
            color: white;
            text-decoration: none;
            padding: 10px 20px;
            border-radius: 50px;
            margin: 20px 0;
            font-weight: bold;
        }
        .footer {
            text-align: center;
            padding-top: 20px;
            border-top: 1px solid #eeeeee;
            color: #777777;
            font-size: 14px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">
                <svg width="160" height="160" viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="80" cy="80" r="56" stroke="var(--spotify-primary-color)" fill='none' strokeWidth="10"/>
                    <circle cx="80" cy="80" r="20" stroke="var(--spotify-primary-color)" fill='none'  strokeWidth="10"/>
                    <circle cx="80" cy="80" r="9" stroke="var(--spotify-primary-color)" fill='none'  strokeWidth="10"/>
                    <path d="M138 80 
                            A58 58 0 0 0 117 118
                            L110 111
                            M110 111 
                            L94 95
                            M110 111
                            L110 117
                            " stroke="var(--spotify-primary-color)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
                    <circle cx="110" cy="111" r="4" fill="none" stroke="var(--spotify-primary-color)" strokeWidth="5"/>
                </svg>
            </div>
            <h1>Chúc mừng! Bạn đã trở thành nghệ sĩ</h1>
        </div>
        
        <div class="content">
            <p>Xin chào {{ $name }},</p>
            
            <p>Chúng tôi vui mừng thông báo rằng đơn đăng ký trở thành nghệ sĩ của bạn đã được <strong>phê duyệt</strong>.</p>
            
            <p>Tài khoản của bạn đã được nâng cấp lên quyền nghệ sĩ, và bạn có thể bắt đầu tải lên các bản nhạc của mình ngay bây giờ.</p>
            
            <p>Đây là URL hồ sơ nghệ sĩ của bạn:</p>
            
            <div class="profile-url">
                <strong>{{ $artist_profile_url }}</strong>
            </div>
            
            <p>URL này là <strong>bằng chứng xác minh</strong> bạn là nghệ sĩ trên nền tảng của chúng tôi. Vui lòng lưu trữ nó cẩn thận, bạn sẽ cần URL này để xác minh danh tính nghệ sĩ của mình.</p>
            
            @if(!empty($admin_notes))
            <div class="notes">
                <p><strong>Ghi chú từ Admin:</strong></p>
                <p>{{ $admin_notes }}</p>
            </div>
            @endif
            
            <p>
                <a href="{{ env('APP_URL') }}/artist/dashboard" class="button">Truy cập Trang Nghệ Sĩ</a>
            </p>
            
            <p>Nếu bạn có bất kỳ câu hỏi nào, vui lòng liên hệ với đội ngũ hỗ trợ của chúng tôi.</p>
            
            <p>Chúc bạn thành công!</p>
            
            <p>Trân trọng,<br>Đội ngũ YfitopS</p>
        </div>
        
        <div class="footer">
            <p>&copy; {{ date('Y') }} YfitopS. Tất cả các quyền được bảo lưu.</p>
            <p>Email này được gửi tự động, vui lòng không trả lời.</p>
        </div>
    </div>
</body>
</html> 