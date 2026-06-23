# TÀI LIỆU MÔI TRƯỜNG PHÁT TRIỂN & TRIỂN KHAI - Yfitops

## 📋 TỔNG QUAN HỆ THỐNG

Dự án **Yfitops** là một ứng dụng web streaming nhạc và podcast được xây dựng với:

- **Backend**: Laravel 10+ (PHP 8.1+)
- **Frontend**: React.js 18+ với Create React App
- **Database**: MySQL 8.0+ / MariaDB 10.4+
- **File Storage**: Local storage / AWS S3 (cho production)
- **Authentication**: Laravel Sanctum + Google OAuth
- **Payment**: PayPal Integration

---

## 🛠️ MÔI TRƯỜNG PHÁT TRIỂN HỆ THỐNG

Môi trường phát triển hệ thống là các phần mềm và phần cứng được sử dụng để thiết kế, lập trình, kiểm thử và gỡ lỗi ứng dụng streaming nhạc Yfitops.

Môi trường phát triển nền tảng nghe nhạc Yfitops bao gồm:

### **Phần mềm:**

**Ngôn ngữ lập trình:**

- PHP 8.1+ (Backend)
- JavaScript ES6+ (Frontend)
- HTML5, CSS3, SCSS

**Công cụ phát triển:**

- Visual Studio Code hoặc PHPStorm
- Git for version control
- Postman for API testing

**Framework và thư viện:**

- Laravel 10+ (Backend framework)
- React.js 18+ (Frontend framework)
- Node.js 18+ (JavaScript runtime)

**Công cụ thiết kế giao diện:**

- React Components với SCSS Modules
- Figma (UI/UX Design)
- Create React App

**Công cụ quản lý cơ sở dữ liệu:**

- MySQL 8.0+ hoặc MariaDB 10.4+
- phpMyAdmin hoặc MySQL Workbench
- Laravel Migrations

**Công cụ quản lý dependencies:**

- Composer (PHP package manager)
- npm hoặc Yarn (Node.js package manager)

### **Phần cứng:**

Máy tính cá nhân hoặc laptop có cấu hình tối thiểu như sau:

**Bộ vi xử lý:** Intel Core i5 hoặc AMD Ryzen 5 (tương đương)

**Bộ nhớ RAM:** 8 GB (khuyến nghị 16 GB)

**Ổ đĩa cứng:** 256 GB SSD (khuyến nghị 512 GB)

**Màn hình:** 15.6 inch Full HD (1920x1080)

**Hệ điều hành:** Windows 10/11, macOS 10.15+, hoặc Ubuntu 20.04+

**Kết nối mạng:** Broadband internet connection (cho API testing và package downloads)

---

## 🌐 MÔI TRƯỜNG TRIỂN KHAI

Môi trường triển khai là các phần mềm và phần cứng được sử dụng để chạy và vận hành ứng dụng streaming nhạc Yfitops trên môi trường production.

Môi trường triển khai của ứng dụng Yfitops bao gồm:

### **Phần mềm:**

**Ngôn ngữ lập trình:**

- PHP 8.1+ (Backend)
- JavaScript ES6+ (Frontend - đã build)

**Web Server:**

- Nginx 1.18+ hoặc Apache 2.4+
- PHP-FPM 8.1+

**Runtime Environment:**

- Node.js 18+ (cho build process)
- PM2 (Process Manager)

**Công cụ quản lý cơ sở dữ liệu:**

- MySQL 8.0+ hoặc MariaDB 10.4+
- Redis (cho caching và sessions)

**Công cụ bảo mật:**

- SSL/TLS Certificate (Let's Encrypt)
- Firewall (UFW)

**Công cụ monitoring:**

- PM2 monitoring
- Nginx access/error logs
- Laravel logs

### **Phần cứng:**

Server VPS hoặc Cloud Server có cấu hình tối thiểu như sau:

**Bộ vi xử lý:** 2 CPU cores (Intel Xeon hoặc AMD EPYC)

**Bộ nhớ RAM:** 4 GB (khuyến nghị 8 GB cho high traffic)

**Ổ đĩa cứng:** 50 GB SSD (khuyến nghị 100 GB)

**Băng thông:** Unlimited (quan trọng cho streaming)

**Hệ điều hành:** Ubuntu 20.04 LTS hoặc CentOS 8+

**Kết nối mạng:**

- Dedicated IP address
- High-speed internet connection (1 Gbps+)
- CDN support (CloudFlare hoặc AWS CloudFront)

### **Dịch vụ Cloud (Optional):**

**File Storage:** AWS S3 hoặc Google Cloud Storage

**Email Service:** AWS SES hoặc Mailgun

**Payment Gateway:** PayPal Live API

**Monitoring:** AWS CloudWatch hoặc Google Analytics

**Backup:** Automated database backup to cloud storage

---

## 🚀 HƯỚNG DẪN CÀI ĐẶT DEVELOPMENT

### 🔧 YÊU CẦU HỆ THỐNG

#### **Server Requirements:**

- **PHP**: 8.1 hoặc cao hơn
- **Composer**: 2.4+
- **Node.js**: 16.x hoặc 18.x
- **npm**: 8.x+ hoặc **yarn**: 1.22+
- **MySQL**: 8.0+ hoặc **MariaDB**: 10.4+
- **Web Server**: Apache 2.4+ hoặc Nginx 1.18+

#### **PHP Extensions Required:**

- BCMath PHP Extension
- Ctype PHP Extension
- cURL PHP Extension
- DOM PHP Extension
- Fileinfo PHP Extension
- JSON PHP Extension
- Mbstring PHP Extension
- OpenSSL PHP Extension
- PCRE PHP Extension
- PDO PHP Extension
- PDO MySQL Driver
- Tokenizer PHP Extension
- XML PHP Extension
- GD PHP Extension (cho image processing)

### 🚀 HƯỚNG DẪN CÀI ĐẶT DEVELOPMENT

#### **1. Clone Repository**

```bash
# Clone dự án
git clone https://github.com/PRIMERSIS/-Project-2---Chill-Group-Spotify-Lite
cd spotify-lite
```

#### **2. Setup Backend (Laravel)**

```bash
# Di chuyển vào thư mục backend
cd Spotify-Backend

# Cài đặt dependencies
composer install

# Copy file environment
cp .env.example .env

# Generate application key
php artisan key:generate

# Tạo symbolic link cho storage
php artisan storage:link
```

#### **3. Cấu hình Database (.env)**

APP_NAME=Laravel
APP_ENV=local
APP_KEY=base64:ZcF6PRqf8RUoTadmqJWZy1tq5fWrn+xYQWJGQHK+15A=
APP_DEBUG=true
APP_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173

APP_LOCALE=en
APP_FALLBACK_LOCALE=en
APP_FAKER_LOCALE=en_US

APP_MAINTENANCE_DRIVER=file

PHP_CLI_SERVER_WORKERS=4

BCRYPT_ROUNDS=12

LOG_CHANNEL=stack
LOG_STACK=single
LOG_DEPRECATIONS_CHANNEL=null
LOG_LEVEL=debug

DB_CONNECTION=mysql
DB_HOST=14.225.255.183
DB_PORT=3306
DB_DATABASE=Spotify_kan
DB_USERNAME=khanhanvtc
DB_PASSWORD=Tam180311202@

SESSION_DOMAIN=localhost
SANCTUM_STATEFUL_DOMAINS=localhost:5173
SESSION_DRIVER=cookie
SESSION_LIFETIME=120
SESSION_ENCRYPT=false
SESSION_PATH=/
SESSION_DOMAIN=localhost

BROADCAST_CONNECTION=log
FILESYSTEM_DISK=s3
QUEUE_CONNECTION=sync

CACHE_STORE=database

MEMCACHED_HOST=127.0.0.1

REDIS_CLIENT=phpredis
REDIS_HOST=127.0.0.1
REDIS_PASSWORD=null
REDIS_PORT=6379

MAIL_MAILER=smtp
MAIL_SCHEME=null
MAIL_HOST=sandbox.smtp.mailtrap.io
MAIL_PORT=2525
MAIL_ENCRYPTION=tls
MAIL_USERNAME=1185567275b876
MAIL_PASSWORD=e926f1084942b6
MAIL_FROM_ADDRESS="hodiep21058997@gmail.com"
MAIL_FROM_NAME="${APP_NAME}"

AWS_ACCESS_KEY_ID=AKIA2ECDO5LMOJW5BJ6P
AWS_SECRET_ACCESS_KEY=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
AWS_DEFAULT_REGION=ap-southeast-2
AWS_BUCKET=spotify-lite-storage
AWS_URL=https://spotify-lite-storage.s3.ap-southeast-2.amazonaws.com
AWS_ENDPOINT=https://s3.ap-southeast-2.amazonaws.com
AWS_USE_PATH_STYLE_ENDPOINT=false
AWS_VERIFY_SSL=false

VITE_APP_NAME="${APP_NAME}"

GOOGLE_CLIENT_ID=33070450998-ooq1tvme3t2glrjj586s7o46k4qlc776.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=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
GOOGLE_REDIRECT="http://127.0.0.1:8000/auth/google/callback"
CURL_CA_BUNDLE="C:/Users/tulet/OneDrive/Desktop/Multiauthenticate/google-login/cacert.pem"
SSL_CERT_FILE="C:/Users/tulet/OneDrive/Desktop/Multiauthenticate/google-login/cacert.pem"
SSL_VERIFY_PEER=false

PAYPAL_CLIENT_ID=AQBFf8QrBywqXIFTeExyjWd1117M6RJHw3UPK-GH_Xe0o4_kv9VwzfI5LWVRaYDTGuEsL3UOt8qvrKnm
PAYPAL_CLIENT_SECRET=EK66HHFdgH-\_qxceIYzuIPSRL4y18SR7su1vw-2dYCOMByYolmwTk0BonKd-jqd1Nt8DRdMgvH2m_p5p
PAYPAL_ENVIRONMENT=sandbox
PAYPAL_BASE_URL=https://api.sandbox.paypal.com

#### **4. Migration & Seeding**

```
# Tạo database
mysql -u root -p
CREATE DATABASE spotify_lite_dev CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
exit

# Chạy migration
php artisan migrate

# Seed data mẫu (nếu có)
php artisan db:seed

# Tạo admin user
php artisan tinker
>>> App\Models\Admin::create([
    'admin_id' => \Illuminate\Support\Str::uuid(),
    'username' => 'admin',
    'email' => 'admin@spotify-lite.com',
    'password_hash' => bcrypt('admin123'),
    'display_name' => 'System Administrator',
    'role' => 'superadmin'
]);
>>> exit
```

#### **5. Setup Frontend (React)**

```bash
# Di chuyển vào thư mục frontend
cd ../react-ui

# Cài đặt dependencies
npm install
# hoặc
yarn install

# Copy environment file
cp .env.example .env.local
```

#### **6. Cấu hình Frontend (.env.local)**

```env
# API Configuration
REACT_APP_API_URL=http://localhost:8000/api
REACT_APP_BACKEND_URL=http://localhost:8000

# Google OAuth
REACT_APP_GOOGLE_CLIENT_ID=your_google_client_id

# PayPal
REACT_APP_PAYPAL_CLIENT_ID=your_paypal_sandbox_client_id

# Environment
REACT_APP_ENV=development

# Features Flags
REACT_APP_ENABLE_PWA=false
REACT_APP_ENABLE_ANALYTICS=false
```

#### **7. Chạy Development Servers**

```bash
# Terminal 1: Backend Laravel
cd Spotify-Backend
php artisan serve
# Laravel server sẽ chạy tại http://localhost:8000

# Terminal 2: Frontend React
cd react-ui
npm start
# React app sẽ chạy tại http://localhost:3000
```

### 🗂️ CẤU TRÚC THỨ MỤC DEVELOPMENT

```
spotify-lite/
├── Spotify-Backend/           # Laravel Backend
│   ├── app/
│   │   ├── Http/Controllers/
│   │   ├── Models/
│   │   ├── Mail/
│   │   └── Services/
│   ├── database/
│   │   ├── migrations/
│   │   └── seeders/
│   ├── public/
│   │   ├── songs/            # Audio files storage
│   │   └── track_images/     # Track images
│   ├── storage/
│   └── .env
├── react-ui/                 # React Frontend
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── assets/
│   ├── public/
│   └── .env.local
└── docs/                     # Documentation
```

### 🔄 WORKFLOW DEVELOPMENT

#### **Git Workflow:**

```bash
# Tạo branch mới cho feature
git checkout -b feature/new-feature

# Development work...

# Commit changes
git add .
git commit -m "feat: add new feature description"

# Push và tạo Pull Request
git push origin feature/new-feature
```

#### **Testing Commands:**

```bash
# Backend testing
cd Spotify-Backend
php artisan test

# Frontend testing
cd react-ui
npm test
```

---

## 🌐 MÔI TRƯỜNG TRIỂN KHAI (PRODUCTION)

### 🏗️ KIẾN TRÚC DEPLOYMENT

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Load Balancer │    │   Web Server     │    │    Database     │
│   (Cloudflare)  │────│   (Apache/Nginx) │────│   (MySQL 8.0)  │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │
                       ┌──────────────────┐
                       │   File Storage   │
                       │   (AWS S3/Local) │
                       └──────────────────┘
```

### PRODUCTION SERVER SETUP

#### **1. Server Requirements (VPS/Cloud)**

- **OS**: Ubuntu 20.04 LTS hoặc CentOS 8+
- **RAM**: Tối thiểu 2GB (Khuyến nghị 4GB+)
- **CPU**: 2 cores+
- **Storage**: 50GB+ SSD
- **Bandwidth**: Unlimited (cho streaming)

#### **2. Cài đặt Web Server Stack**

**Ubuntu 20.04 Setup:**

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install PHP 8.1
sudo apt install software-properties-common
sudo add-apt-repository ppa:ondrej/php
sudo apt update
sudo apt install php8.1 php8.1-fpm php8.1-mysql php8.1-xml php8.1-gd \
                 php8.1-curl php8.1-mbstring php8.1-zip php8.1-bcmath

# Install MySQL
sudo apt install mysql-server
sudo mysql_secure_installation

# Install Nginx
sudo apt install nginx

# Install Node.js & npm
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install nodejs

# Install Composer
curl -sS https://getcomposer.org/installer | php
sudo mv composer.phar /usr/local/bin/composer
```

#### **3. Cấu hình Nginx**

sudo nano /etc/nginx/sites-available/<domain-backend>

```
server {
    listen 80;
    listen [::]:80;

    # Đổi lại thành domain backend
    server_name api.creator.yfitops.online;

    # Sửa lại đường dẫn
    root /var/www/yfitops/Spotify-Backend/public;

    # Index files
    index index.php index.html index.htm index.nginx-debian.html;

    # Charset
    charset utf-8;

    # Client max body size for file uploads
    client_max_body_size 100M;

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_proxied expired no-cache no-store private auth;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/json application/xml+rss;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    #Dòng này sửa lại domain
    add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline' *.creator.yfitops.online" always;

    # Laravel routing
    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    # PHP-FPM configuration
    location ~ \.php$ {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:/var/run/php/php8.2-fpm.sock;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
        include fastcgi_params;
        fastcgi_hide_header X-Powered-By;

        # Increase timeouts for large file uploads
        fastcgi_read_timeout 300;
        fastcgi_send_timeout 300;
    }

    # Deny access to hidden files
    location ~ /\.(?!well-known).* {
        deny all;
    }

    # Cache static assets
    location ~* \.(jpg|jpeg|png|gif|ico|css|js|eot|ttf|woff|woff2|svg|pdf|mp3|mp4|wav|ogg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        access_log off;
    }

    # Handle favicon
    location = /favicon.ico {
        access_log off;
        log_not_found off;
    }

    # Handle robots.txt
    location = /robots.txt {
        access_log off;
        log_not_found off;
    }

    # Prevent access to storage files
    location ^~ /storage {
        deny all;
    }

    # Prevent access to .env and other sensitive files
    location ~* \.(env|log)$ {
        deny all;
    }
}


sudo nano /etc/nginx/sites-available/<domain-frontend>

```

server {
listen 80;
listen [::]:80;

    # Đổi thành domain frontend
    server_name creator.yfitops.online;

    #Đổi thành đường dẫn chứa dự án
    root /var/www/yfitops/Front-end/build;
    index index.html index.htm;

    # Charset
    charset utf-8;
    large_client_header_buffers 8 16k;

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_proxied expired no-cache no-store private auth;
    gzip_types
        text/plain
        text/css
        text/xml
        text/javascript
        application/x-javascript
        application/javascript
        application/json
        application/xml+rss
        application/atom+xml
        image/svg+xml;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    # Dòng này có tên miền, thay vào cho đúng
    add_header Content-Security-Policy "default-src 'self' blob: data:; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: https: blob:; media-src 'self' blob: data: https:; connect-src 'self' https://api.creator.yfitops.online; font-src 'self' https://fonts.gstatic.com data:;" always;

    # Handle React Router - SPA routing
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Cache static assets with versioning (React build hashes)
    location /static/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        access_log off;
    }

    # Cache other static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        access_log off;
    }

    # Handle service worker - should not be cached
    location /service-worker.js {
        add_header Cache-Control "no-cache, no-store, must-revalidate";
        add_header Pragma "no-cache";
        add_header Expires "0";
        access_log off;
    }

    # Handle manifest.json
    location /manifest.json {
        add_header Cache-Control "no-cache, no-store, must-revalidate";
        add_header Content-Type "application/json";
        access_log off;
    }

    # Handle favicon
    location = /favicon.ico {
        access_log off;
        log_not_found off;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Handle robots.txt
    location = /robots.txt {
        access_log off;
        log_not_found off;
    }

    # Block access to sensitive files
    location ~ /\.(?!well-known).* {
        deny all;
    }

    # Block access to source maps in production (optional)
    location ~* \.map$ {
        deny all;
        access_log off;
        log_not_found off;
    }

}

```

```

#### **4. SSL Certificate (Let's Encrypt)**

```bash
# Install Certbot
sudo apt install snapd
sudo snap install core; sudo snap refresh core
sudo snap install --classic certbot

# Generate SSL certificate
sudo certbot --nginx -d your-domain.com -d www.your-domain.com

# Auto-renewal
sudo crontab -e
# Add line: 0 12 * * * /usr/bin/certbot renew --quiet
```

### 🚀 DEPLOYMENT PROCESS

#### **1. Prepare Production Files**

```bash
# Clone repository to server
cd /var/www
sudo git clone https://github.com/your-repo/spotify-lite.git
sudo chown -R www-data:www-data spotify-lite
cd spotify-lite
```

#### **2. Backend Deployment**

```bash
cd Spotify-Backend

# Install production dependencies
composer install --optimize-autoloader --no-dev

# Setup environment
sudo cp .env.example .env
sudo nano .env  # Configure production settings
```

**Production .env Configuration:**
Các domain dưới đây đổi thành domain web tương ứng

```env
APP_NAME="Spotify Creator"
APP_ENV=production
APP_KEY=base64:ZcF6PRqf8RUoTadmqJWZy1tq5fWrn+xYQWJGQHK+15A=
APP_DEBUG=false
APP_URL=https://api.creator.yfitops.online
FRONTEND_URL=https://creator.yfitops.online


APP_LOCALE=en
APP_FALLBACK_LOCALE=en
APP_FAKER_LOCALE=en_US

APP_MAINTENANCE_DRIVER=file
# APP_MAINTENANCE_STORE=database

PHP_CLI_SERVER_WORKERS=4

BCRYPT_ROUNDS=12

LOG_CHANNEL=stack
LOG_STACK=single
LOG_DEPRECATIONS_CHANNEL=null
LOG_LEVEL=error

DB_CONNECTION=mysql
DB_HOST=14.225.255.183
DB_PORT=3306
DB_DATABASE=Spotify_kan
DB_USERNAME=khanhanvtc
DB_PASSWORD=Tam180311202@

# SESSION_DRIVER=database
SESSION_DOMAIN=.creator.yfitops.online
SANCTUM_STATEFUL_DOMAINS=creator.yfitops.online,api.creator.yfitops.online
SESSION_DRIVER=cookie
SESSION_LIFETIME=120
SESSION_ENCRYPT=false
SESSION_PATH=/
SESSION_DOMAIN=.creator.yfitops.online

BROADCAST_CONNECTION=log
FILESYSTEM_DISK=s3
QUEUE_CONNECTION=sync

CACHE_STORE=database
# CACHE_PREFIX=

MEMCACHED_HOST=127.0.0.1

REDIS_CLIENT=phpredis
REDIS_HOST=127.0.0.1
REDIS_PASSWORD=null
REDIS_PORT=6379

MAIL_MAILER=smtp
MAIL_SCHEME=null
MAIL_HOST=sandbox.smtp.mailtrap.io
MAIL_PORT=2525
MAIL_ENCRYPTION=tls
MAIL_USERNAME=1185567275b876
MAIL_PASSWORD=e926f1084942b6
MAIL_FROM_ADDRESS="hodiep21058997@gmail.com"
MAIL_FROM_NAME="${APP_NAME}"

AWS_ACCESS_KEY_ID=AKIA2ECDO5LMOJW5BJ6P
AWS_SECRET_ACCESS_KEY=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
AWS_DEFAULT_REGION=ap-southeast-2
AWS_BUCKET=spotify-lite-storage
AWS_URL=https://spotify-lite-storage.s3.ap-southeast-2.amazonaws.com
AWS_ENDPOINT=https://s3.ap-southeast-2.amazonaws.com
AWS_USE_PATH_STYLE_ENDPOINT=false
# Certificate settings for AWS S3
AWS_VERIFY_SSL=false

VITE_APP_NAME="${APP_NAME}"

# Google OAuth Configuration
GOOGLE_CLIENT_ID=33070450998-ooq1tvme3t2glrjj586s7o46k4qlc776.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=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
GOOGLE_REDIRECT="https://api.creator.yfitops.online/auth/google/callback"
SSL_VERIFY_PEER=true

# PayPal Configuration (Backend)
# Thông tin bí mật - chỉ dùng ở server, KHÔNG BAO GIỜ expose ra frontend
PAYPAL_CLIENT_ID=AQBFf8QrBywqXIFTeExyjWd1117M6RJHw3UPK-GH_Xe0o4_kv9VwzfI5LWVRaYDTGuEsL3UOt8qvrKnm
PAYPAL_CLIENT_SECRET=EK66HHFdgH-_qxceIYzuIPSRL4y18SR7su1vw-2dYCOMByYolmwTk0BonKd-jqd1Nt8DRdMgvH2m_p5p
PAYPAL_ENVIRONMENT=sandbox
PAYPAL_BASE_URL=https://api.sandbox.paypal.com
# PAYPAL_WEBHOOK_ID=Optional_for_later


```

```bash
# Generate key and setup
php artisan key:generate
php artisan config:cache
php artisan route:cache
php artisan view:cache

# Database setup
php artisan migrate --force
php artisan storage:link

# Set permissions
sudo chown -R www-data:www-data storage bootstrap/cache
sudo chmod -R 755 storage bootstrap/cache
```

#### **3. Frontend Deployment**

```bash
cd ../react-ui

# Install dependencies
npm ci --production

# Setup production environment
cp .env.example .env.production
```

**Production .env.production:**

```env
REACT_APP_API_URL=https://your-domain.com/api
REACT_APP_BACKEND_URL=https://your-domain.com
REACT_APP_GOOGLE_CLIENT_ID=your_production_google_client_id
REACT_APP_PAYPAL_CLIENT_ID=your_production_paypal_client_id
REACT_APP_ENV=production
REACT_APP_ENABLE_PWA=true
REACT_APP_ENABLE_ANALYTICS=true
```

```bash
# Build production bundle
npm run build

# Optimize build
sudo chown -R www-data:www-data build
```

#### **4. Process Manager (PM2)**

```bash
# Install PM2
sudo npm install

```

### 📊 MONITORING & MAINTENANCE

#### **1. Log Management**

```bash
# Laravel logs
tail -f /var/www/spotify-lite/Spotify-Backend/storage/logs/laravel.log

# Nginx logs
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log

# PM2 logs
pm2 logs spotify-lite-backend
```

#### **2. Database Backup**

```bash
# Create backup script
sudo nano /usr/local/bin/backup-spotify-db.sh
```

```bash
# Make executable and schedule
sudo chmod +x /usr/local/bin/backup-spotify-db.sh
sudo crontab -e
# Add: 0 2 * * * /usr/local/bin/backup-spotify-db.sh
```

#### **3. Performance Optimization**

```bash
# Install Redis for caching
sudo apt install redis-server
sudo systemctl enable redis-server

# Enable OPcache
sudo nano /etc/php/8.1/fpm/php.ini
# Add:
# opcache.enable=1
# opcache.memory_consumption=128
# opcache.max_accelerated_files=4000

# Restart services
sudo systemctl restart php8.2-fpm
sudo systemctl restart nginx
```
