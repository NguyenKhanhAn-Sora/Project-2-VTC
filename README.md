<div align="center">

# Yfitops — Full-Stack Music Streaming Platform

<p align="center">
  <img src="https://img.shields.io/badge/React-19.0-61DAFB?style=for-the-badge&logo=react&logoColor=white" />
  <img src="https://img.shields.io/badge/Laravel-12.0-FF2D20?style=for-the-badge&logo=laravel&logoColor=white" />
  <img src="https://img.shields.io/badge/MySQL-8.0-4479A1?style=for-the-badge&logo=mysql&logoColor=white" />
  <img src="https://img.shields.io/badge/AWS_S3-Storage-FF9900?style=for-the-badge&logo=amazonaws&logoColor=white" />
  <img src="https://img.shields.io/badge/PayPal-Payments-003087?style=for-the-badge&logo=paypal&logoColor=white" />
</p>

<p align="center">
  A Spotify-inspired music streaming platform with three independent role-based portals — <strong>Listener</strong>, <strong>Artist</strong>, and <strong>Podcast Creator</strong> — built with a React 19 frontend and a Laravel 12 REST API backend.
</p>

</div>

---

## Table of Contents

- [Overview](#-overview)
- [Architecture](#-architecture)
- [Tech Stack](#-tech-stack)
- [Features](#-features)
- [Screenshots](#-screenshots)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [API Reference](#-api-reference)
- [Database Schema](#-database-schema)
- [Project Structure](#-project-structure)
- [Author](#-author)

---

## Overview

**Yfitops** is a full-featured music streaming web application built as a portfolio project to demonstrate end-to-end product development skills. Inspired by Spotify, it replicates core streaming platform capabilities including audio playback, content management, real-time analytics, subscription payments, and a multi-stage content moderation pipeline.

The platform is split into **three independent portals** that share a single REST API backend:

| Portal | Target User | Key Responsibility |
|---|---|---|
| `Yfitops-User` | Music listeners | Browse, stream, and manage personal playlists |
| `Yfitops-Artist` | Musicians & admins | Upload tracks, manage albums, view analytics |
| `Yfitops-Creator` | Podcast creators | Publish and manage podcast episodes |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                         │
│                                                             │
│  ┌─────────────────┐  ┌─────────────────┐  ┌────────────┐  │
│  │  Yfitops-User   │  │ Yfitops-Artist  │  │  Yfitops-  │  │
│  │  (React 19 SPA) │  │ (React 19 SPA)  │  │  Creator   │  │
│  │                 │  │                 │  │ (React SPA)│  │
│  └────────┬────────┘  └────────┬────────┘  └─────┬──────┘  │
└───────────┼─────────────────────┼─────────────────┼─────────┘
            │           REST API  │  (Axios + Sanctum)        
┌───────────┼─────────────────────┼─────────────────┼─────────┐
│           ▼                     ▼                 ▼         │
│                    BACKEND LAYER (Laravel 12)               │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │  Auth Module │  │ Content APIs │  │  Admin / Mod APIs│  │
│  │  (Sanctum +  │  │ (Tracks,     │  │  (Applications,  │  │
│  │  Socialite)  │  │  Albums,     │  │   Reports, Audit)│  │
│  │              │  │  Playlists)  │  │                  │  │
│  └──────────────┘  └──────────────┘  └──────────────────┘  │
└─────────────────────────────┬───────────────────────────────┘
                              │
         ┌────────────────────┼────────────────────┐
         ▼                    ▼                    ▼
   ┌──────────┐        ┌──────────┐        ┌──────────────┐
   │  MySQL   │        │  AWS S3  │        │  PayPal API  │
   │(Database)│        │(Audio &  │        │(Subscriptions│
   │          │        │ Images)  │        │  & Payments) │
   └──────────┘        └──────────┘        └──────────────┘
```

---

## Tech Stack

### Frontend
| Technology | Version | Purpose |
|---|---|---|
| React | 19.0.0 | UI framework |
| React Router DOM | 7.4.0 | Client-side routing |
| Axios | 1.8.4 | HTTP client for API calls |
| Howler.js | 2.2.4 | Audio playback engine |
| Sass | 1.86.0 | CSS preprocessing & theming |
| Recharts + Chart.js | 2.15 / 4.4 | Analytics dashboards |
| Color Thief | 2.0.2 | Dynamic theme from album art |
| React PayPal SDK | 8.8.3 | Subscription payments UI |
| React Icons | 5.5.0 | Icon library |
| Context API | built-in | Global state management |

### Backend
| Technology | Version | Purpose |
|---|---|---|
| PHP | 8.2 | Server-side language |
| Laravel | 12.0 | MVC web framework |
| Laravel Sanctum | 4.0 | Stateless API token authentication |
| Laravel Socialite | 5.19 | Google OAuth 2.0 |
| AWS SDK for PHP | 3.x | S3 file storage |
| Flysystem | 3.0 | File abstraction layer |
| Pion Chunk Upload | 1.5 | Large audio file uploads |
| MySQL | 8.0 | Primary relational database |

---

## Features

### Authentication & Authorization
- Email/password registration with email verification workflow
- **Google OAuth 2.0** single sign-on (via Laravel Socialite)
- Password reset via email tokens
- **Role-based access control** — `listener`, `artist`, `admin` roles
- Stateless API authentication using **Laravel Sanctum** tokens

### Music Streaming (Yfitops-User)
- Stream tracks directly in-browser using **Howler.js** audio engine
- Full-featured music player (play/pause, seek, volume, shuffle, repeat)
- Dynamic UI theming extracted from album artwork using **Color Thief**
- Browse by genre, artist, album, or playlist
- Personalized listening history and recently played tracks
- Favorite / like tracks
- Create and manage personal playlists
- **Premium subscription** upgrades via **PayPal** integration
- Search with persistent search history

### Artist Dashboard (Yfitops-Artist)
- Track upload with chunked transfer for large audio files (stored on **AWS S3**)
- Album and playlist creation & management
- **Real-time listener analytics** — active listeners per track
- **Audience demographics** — breakdown by gender, age group, and country
- Revenue and play-count trends via interactive charts
- Artist profile management (bio, header image, avatar)
- In-app notification system for moderation decisions
- Artist application & claiming workflow

### Podcast Creator (Yfitops-Creator)
- Publish and manage podcast episodes
- Creator profile and channel management
- Episode browsing and playback for listeners

### Admin Panel
- Review and approve/reject artist applications
- **Multi-stage content moderation** — approve, reject, or ban uploaded tracks
- Handle user-submitted violation reports
- Track ban history with full audit log
- Platform-wide dashboard statistics (user growth, age distribution, content metrics)
- Admin action audit logging for accountability

---

## Screenshots

> _Screenshots can be added here after deployment. Replace the placeholders below._

| Listener Home | Music Player | Artist Dashboard |
|---|---|---|
| ![home](docs/screenshots/home.png) | ![player](docs/screenshots/player.png) | ![dashboard](docs/screenshots/dashboard.png) |

| Admin Panel | Upload Track | Audience Analytics |
|---|---|---|
| ![admin](docs/screenshots/admin.png) | ![upload](docs/screenshots/upload.png) | ![analytics](docs/screenshots/analytics.png) |

---

## Getting Started

### Prerequisites

- Node.js >= 18.x
- PHP >= 8.2
- Composer >= 2.x
- MySQL >= 8.0
- AWS S3 bucket (for file storage)

### 1. Clone the Repository

```bash
git clone https://github.com/NguyenKhanhAn-Sora/Project-2.git
cd Project-2
```

### 2. Backend Setup (Laravel)

Run this for each portal backend (`Yfitops-User`, `Yfitops-Artist`, `Yfitops-Creator`):

```bash
cd Yfitops-User/Spotify-Backend

# Install PHP dependencies
composer install

# Copy and configure environment
cp .env.example .env
php artisan key:generate

# Run database migrations
php artisan migrate

# Start the development server
php artisan serve --port=8000
```

> Each portal's backend can run on a different port (e.g., 8000, 8001, 8002).

### 3. Frontend Setup (React)

```bash
cd Yfitops-User/react-ui

# Install dependencies
npm install

# Start the development server
npm start
```

Repeat for `Yfitops-Artist/react-ui` and `Yfitops-Creator/react-ui`.

---

## Environment Variables

Create a `.env` file in each backend directory based on `.env.example`. Key variables:

```env
APP_NAME=Yfitops
APP_ENV=local
APP_URL=http://localhost:8000

# Database
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=yfitops_db
DB_USERNAME=root
DB_PASSWORD=your_password

# Mail (for email verification & password reset)
MAIL_MAILER=smtp
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=your_email@gmail.com
MAIL_PASSWORD=your_app_password

# AWS S3 (audio files & images)
AWS_ACCESS_KEY_ID=your_key
AWS_SECRET_ACCESS_KEY=your_secret
AWS_DEFAULT_REGION=ap-southeast-1
AWS_BUCKET=your_bucket_name

# Google OAuth
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
GOOGLE_REDIRECT_URI=http://localhost:8000/api/auth/google/callback

# Frontend CORS Origin
FRONTEND_URL=http://localhost:3000
```

---

## API Reference

All APIs use **Bearer token authentication** via Laravel Sanctum.

### Authentication

```
POST   /api/auth/register              Register a new user
POST   /api/auth/login                 Login and receive token
POST   /api/auth/logout                Invalidate current token
GET    /api/auth/google                Redirect to Google OAuth
GET    /api/auth/google/callback       Handle Google OAuth callback
POST   /api/forgot-password            Send password reset email
POST   /api/reset-password             Reset password with token
GET    /api/auth/verify-email/{id}     Email verification
```

### Music Content

```
GET    /api/songs                      List all published tracks
GET    /api/songs/{id}                 Get track details
GET    /api/artists                    List all artists
GET    /api/genres                     List all genres
POST   /api/upload-song                Upload a new track (auth)
GET    /api/playlists                  List user playlists (auth)
POST   /api/playlists                  Create a playlist (auth)
POST   /api/user/listening-status      Update current playback (auth)
```

### Artist

```
GET    /api/artist/tracks              Artist's track list
GET    /api/artist/albums              Artist's albums
GET    /api/artist/dashboard/analytics Dashboard stats
GET    /api/artist/real-time-listeners Live listener count
GET    /api/artist/audience/stats      Demographics data
POST   /api/artist/profile/update      Update artist profile
```

### Admin

```
GET    /api/admin/artist-applications         List pending applications
PATCH  /api/admin/artist-applications/{id}    Approve or reject
GET    /api/admin/content-moderation          Tracks pending review
POST   /api/admin/content-moderation/{id}/approve
POST   /api/admin/content-moderation/{id}/reject
GET    /api/admin/track-reports               User-submitted reports
POST   /api/admin/track-reports/ban           Ban a track
POST   /api/admin/dashboard-stats             Platform statistics
```

---

## 🗄 Database Schema

Key tables across the platform:

```
users                   Core user accounts (UUID, role, account_type)
artists                 Artist profiles (bio, verified status, header image)
creator                 Podcast creator profiles
tracks                  Music tracks (audio_url, moderation_status)
track_submissions       Upload queue pending admin review
album_artist            Albums linked to artists
playlists               User and artist playlist collections
genres                  Genre taxonomy
track_genres            Many-to-many track ↔ genre
user_playback_history   Full listen history per user
user_recently_played    Recently played shortlist
favorites               Liked/favorited tracks
subscriptions           Premium subscription records
subscription_payments   PayPal payment records
track_reports           User violation reports
track_violations        Violation tracking for banned content
content_approval        Moderation decision records
track_restoration       Restore / unban audit trail
admin_audit_log         Full admin action log
```

---

## Project Structure

```
Project-2/
│
├── Yfitops-User/                   # Listener portal
│   ├── Spotify-Backend/            # Laravel REST API
│   │   ├── app/
│   │   │   ├── Http/Controllers/Api/
│   │   │   ├── Models/
│   │   │   └── Services/
│   │   ├── database/
│   │   │   └── migrations/
│   │   └── routes/api.php
│   │
│   └── react-ui/                   # React 19 SPA
│       └── src/
│           ├── components/         # Reusable UI components
│           ├── pages/              # Route-level page components
│           ├── layouts/            # DefaultLayout, MobileLayout
│           ├── contexts/           # AudioContext, LoginContext, etc.
│           ├── services/           # API service layer (Axios)
│           └── App.js
│
├── Yfitops-Artist/                 # Artist & Admin portal
│   ├── Spotify-Backend/
│   └── react-ui/
│       └── src/
│           ├── pages/
│           │   ├── Dashboard/      # Analytics dashboard
│           │   ├── AudiencePage/   # Demographics charts
│           │   └── AdminDashboard/ # Admin management UI
│           └── ...
│
└── Yfitops-Creator/                # Podcast creator portal
    ├── Spotify-Backend/
    └── react-ui/
```

---

## Author

**Nguyen Khanh An**
- GitHub: [@NguyenKhanhAn-Sora](https://github.com/NguyenKhanhAn-Sora)
- Email: soranguyen1211@gmail.com
**Le Thanh Tu**
- GitHub: [@PRIMERSIS](https://github.com/PRIMERSIS)
- Email: tulethanh0000@gmail.com

---

<div align="center">

**⭐ If you find this project interesting, please give it a star!**

_Built with ❤️ as a full-stack portfolio project_

</div>
