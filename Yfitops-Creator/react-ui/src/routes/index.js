import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from '../pages/Home';
import Login from '../pages/Login';
import Signup from '../pages/Signup';
import ForgotPassword from '../pages/ForgotPassword';
import ResetPassword from '../pages/ResetPassword';
import GoogleCallback from '../pages/GoogleCallback';
import UploadTrack from '../pages/UploadTrack';
import Browse from '../pages/Browse';
import Explore from '../pages/Explore';
import MusicPage from '../pages/MusicPage';
import PodcastPage from '../pages/PodcastPage';
import SongInfo from '../pages/SongInfo';
import ArtistInfo from '../pages/ArtistInfo';
import PlaylistDetail from '../pages/PlaylistDetail';
import SearchResults from '../pages/SearchResults';
import ArtistPlaylistDetail from '../pages/ArtistPlaylistDetail';
import ArtistAlbumDetail from '../pages/ArtistAlbumDetail';
import UserProfile from '../pages/UserProfile';
import FollowList from '../pages/FollowersList';
import FollowingList from '../pages/FollowingList';
import CreatorInfo from '../pages/CreatorInfo';
import PodcastInfo from '../pages/PodcastInfo';
import BrowseTrack from '../pages/BrowseTrack';
import BrowsePodcast from '../pages/BrowsePodcast';
import Settings from '../pages/Settings/Settings';
import EditPassword from '../pages/EditPassword/EditPassword';
import EditProfile from '../pages/EditProfile/EditProfile';

const publicRoutes = [
    {
        path: '/',
        component: Home,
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
    },    {
        path: '/browse',
        component: Browse,
    },
    {
        path: '/explore/:category',
        component: Explore,
    },
    {
        path: '/musicpage',
        component: MusicPage,
    },    {
        path: '/podcastpage',
        component: PodcastPage,
    },    {
        path: '/search',
        component: SearchResults,
    },
    {
        path: '/search/:query',
        component: SearchResults,
    },   
    {
        path: '/song/:trackId',
        component: SongInfo,
    },
    {
        path: '/playlist/track/:playlistId',
        component: PlaylistDetail,
    },    {
        path: '/playlist/podcast/:playlistId',
        component: PlaylistDetail,
    },
    {
        path: '/artist/playlist/:playlistId',
        component: ArtistPlaylistDetail,    },    {
        path: '/artist/album/:albumId',
        component: ArtistAlbumDetail,
    },
    {
        path: '/artist/profile/:artistId',
        component: ArtistInfo,
    },    {
        path: '/user/profile/:userId',
        component: UserProfile,
    },    {
        path: '/followers/list/:userId',
        component: FollowList,
    },    {
        path: '/following/list/:userId',
        component: FollowingList,
    },    {
        path: '/creator/profile/:creatorId',
        component: CreatorInfo,
    },
    {
        path: '/podcast/:podcastId',
        component: PodcastInfo,
    },
    {
        path: '/browse/tracks/:genreId',
        component: BrowseTrack,
    },
    {
        path: '/browse/podcasts/:genreId',
        component: BrowsePodcast,
    },    {
        path: '/settings/:userId',
        component: Settings,
    },    {
        path: '/settings/password/:userId',
        component: EditPassword,
    },
    {
        path: '/settings/editprofile/:userId',
        component: EditProfile,
    },
];

const privateRoutes = [];

export { publicRoutes, privateRoutes };
