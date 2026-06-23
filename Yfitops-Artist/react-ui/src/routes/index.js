import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Login from '../pages/Login';
import Signup from '../pages/Signup';
import ForgotPassword from '../pages/ForgotPassword';
import ResetPassword from '../pages/ResetPassword';
import GoogleCallback from '../pages/GoogleCallback';
import UploadTrack from '../pages/UploadTrack';
import AllPage from '../pages/AllPage';
import SongInfo from '../pages/SongInfo';
import ArtistInfo from '../pages/ArtistInfo';
import ArtistsHome from '../pages/Artists/spotify/Home';
import GetAccessPage from '../pages/GetAccess';
import ArtistDashboard from '../pages/Artist dasb';
import AdminDashboard from '../pages/AdminDashboard';
import AudiencePage from '../pages/AudiencePage';
import AccesssArtist from '../pages/AccesssArtist';
import ArtistApplicationsClaiming from '../pages/ArtistApplicationsClaiming';

const publicRoutes = [
    {
        path: '/',
        component: ArtistsHome,
        layout: null,
    },
    {
        path: '/login',
        component: Login,
        layout: null,
    },
    {
        path: '/signup',
        component: Signup,
        layout: null,
    },
    {
        path: '/forgot-password',
        component: ForgotPassword,
        layout: null,
    },
    {
        path: '/reset-password',
        component: ResetPassword,
        layout: null,
    },
    {
        path: '/auth/google/callback',
        component: GoogleCallback,
        layout: null,
    },
    {
        path: '/upload-track',
        component: UploadTrack,
        layout: null,
    },
    {
        path: '/allpage',
        component: AllPage,
    },
    {
        path: '/songinfo',
        component: SongInfo,
    },
    {
        path: '/artistinfo',
        component: ArtistInfo,
    },
    {
        path: '/artists.Yfitops/home',
        component: ArtistsHome,
        layout: null,
    },
    {
        path: '/artists.Yfitops/claim',
        component: GetAccessPage,
        layout: null,
    },
    {
        path: '/access-artist',
        component: AccesssArtist,
        layout: null,
    },
    {
        path: '/artist_applications_claiming',
        component: ArtistApplicationsClaiming,
        layout: null,
    },
    {
        path: '/artists.Yfitops/dashboard/home',
        component: ArtistDashboard,
        layout: null,
    },
    {
        path: '/artists.Yfitops/dashboard/audience',
        component: AudiencePage,
        layout: null,
    },
    {
        path: '/admin/dashboard',
        component: AdminDashboard,
        layout: null,
    },
    {
        path: '/admin/artist-applications',
        component: AdminDashboard,
        layout: null,
    },
    {
        path: '/admin/approval-history',
        component: AdminDashboard,
        layout: null,
    },
    {
        path: '/admin/artist-management',
        component: AdminDashboard,
        layout: null,
    },
    {
        path: '/admin/content-moderation',
        component: AdminDashboard,
        layout: null,
    },
    {
        path: '/admin/track-reports',
        component: AdminDashboard,
        layout: null,
    },
];

const privateRoutes = [];

export { publicRoutes, privateRoutes };
