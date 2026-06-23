import React, { useState, useEffect, useCallback, useMemo } from 'react';
import DefaultLayout from '../../components/Layout/DefaultLayout';
import Pagination from '../../components/Pagination/Pagination';
import styles from './Music.module.scss';
import classNames from 'classnames/bind';
import { getSongs, uploadPlaylistImage, createArtistPlaylist, getArtistPlaylists, uploadAlbumImage, createArtistAlbum, getArtistAlbums, updatePlaylist, deletePlaylist, updateAlbum, deleteAlbum } from '../../services/musicService';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../../services/axiosConfig';

const cx = classNames.bind(styles);

function Music({ inArtistDashboard = false, artistTracks = null, artistAlbums = null, artistPlaylists = null }) {
  
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('Songs');
  const [songs, setSongs] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [loadingStates, setLoadingStates] = useState({
    songs: false,
    playlists: false,
    albums: false
  });
  
  // Pagination states
  const [songsPagination, setSongsPagination] = useState({
    currentPage: 1,
    perPage: 10,
    total: 0,
    lastPage: 1
  });
  const [playlistsPagination, setPlaylistsPagination] = useState({
    currentPage: 1,
    perPage: 10,
    total: 0,
    lastPage: 1
  });
  const [albumsPagination, setAlbumsPagination] = useState({
    currentPage: 1,
    perPage: 10,
    total: 0,
    lastPage: 1
  });
  
  // Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [searchDebounceTimer, setSearchDebounceTimer] = useState(null);
  
  const [uploadingImage, setUploadingImage] = useState(false);
  const [creatingPlaylist, setCreatingPlaylist] = useState(false);
  const [showPlaylistForm, setShowPlaylistForm] = useState(false);
  const [showAlbumForm, setShowAlbumForm] = useState(false);
  const [showEditPlaylistForm, setShowEditPlaylistForm] = useState(false);
  const [showEditAlbumForm, setShowEditAlbumForm] = useState(false);
  const [editingPlaylist, setEditingPlaylist] = useState(null);
  const [editingAlbum, setEditingAlbum] = useState(null);
  const [playlistForm, setPlaylistForm] = useState({
    name: '',
    image: null,
    image_url: '',
    description: '',
    selectedSongs: []
  });
  const [albumForm, setAlbumForm] = useState({
    name: '',
    image: null,
    title: '',
    selectedSongs: []
  });
  const [imagePreview, setImagePreview] = useState(null);
  const [albumImagePreview, setAlbumImagePreview] = useState(null);
  const [editPlaylistForm, setEditPlaylistForm] = useState({
    name: '',
    image: null,
    image_url: '',
    description: '',
    selectedSongs: []
  });
  const [editAlbumForm, setEditAlbumForm] = useState({
    name: '',
    image: null,
    title: '',
    selectedSongs: []
  });
  const [editImagePreview, setEditImagePreview] = useState(null);
  const [editAlbumImagePreview, setEditAlbumImagePreview] = useState(null);
  
  // Fetch data with pagination support
  const fetchSongsData = useCallback(async (page = 1, search = '') => {
    try {
      setLoadingStates(prev => ({ ...prev, songs: true }));
      const songsResponse = await getSongs(page, songsPagination.perPage, search);
      
      if (songsResponse.data) {
        setSongs(songsResponse.data);
        setSongsPagination(prev => ({
          ...prev,
          currentPage: songsResponse.pagination?.current_page || page,
          total: songsResponse.pagination?.total || 0,
          lastPage: songsResponse.pagination?.last_page || 1
        }));
      }
    } catch (error) {
      console.error('Lỗi khi lấy danh sách bài hát:', error);
      setSongs([]);
    } finally {
      setLoadingStates(prev => ({ ...prev, songs: false }));
    }
  }, [songsPagination.perPage]);
      
  const fetchPlaylistsData = useCallback(async (page = 1, search = '') => {
    try {
      setLoadingStates(prev => ({ ...prev, playlists: true }));
      const playlistsResponse = await getArtistPlaylists(page, playlistsPagination.perPage, search);
        
      if (playlistsResponse.success && Array.isArray(playlistsResponse.data)) {
        const processedPlaylists = playlistsResponse.data.map(playlist => ({
          id: playlist.id,
          title: playlist.title || 'Không có tiêu đề',
          description: playlist.description || '',
          image_url: playlist.image_url || 'https://i.scdn.co/image/ab67616d0000b273a1d0982f3e6496b929c8b5a5',
          created_at: playlist.created_at || new Date().toISOString(),
          updated_at: playlist.updated_at || new Date().toISOString(),
          tracks: playlist.tracks || [],
          tracks_count: playlist.tracks_count || (playlist.tracks ? playlist.tracks.length : 0)
        }));
          
        setPlaylists(processedPlaylists);
        setPlaylistsPagination(prev => ({
          ...prev,
          currentPage: playlistsResponse.pagination?.current_page || page,
          total: playlistsResponse.pagination?.total || 0,
          lastPage: playlistsResponse.pagination?.last_page || 1
        }));
      } else {
        setPlaylists([]);
      }
    } catch (error) {
      console.error('Lỗi khi lấy danh sách playlist:', error);
      setPlaylists([]);
    } finally {
      setLoadingStates(prev => ({ ...prev, playlists: false }));
    }
  }, [playlistsPagination.perPage]);
      
  const fetchAlbumsData = useCallback(async (page = 1, search = '') => {
    try {
      setLoadingStates(prev => ({ ...prev, albums: true }));
      const albumsResponse = await getArtistAlbums(page, albumsPagination.perPage, search);
        
      if (albumsResponse.success) {
        setAlbums(albumsResponse.data || []);
        setAlbumsPagination(prev => ({
          ...prev,
          currentPage: albumsResponse.pagination?.current_page || page,
          total: albumsResponse.pagination?.total || 0,
          lastPage: albumsResponse.pagination?.last_page || 1
        }));
      } else {
        setAlbums([]);
      }
    } catch (error) {
      console.error('Lỗi khi lấy danh sách album:', error);
      setAlbums([]);
    } finally {
      setLoadingStates(prev => ({ ...prev, albums: false }));
    }
  }, [albumsPagination.perPage]);

  // Main fetch function
  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      
      // Nếu đang ở trong artist dashboard và có dữ liệu sẵn, sử dụng dữ liệu đã có
      if (inArtistDashboard) {
        if (artistTracks) {
          setSongs(artistTracks);
        }
        if (artistAlbums) {
          setAlbums(artistAlbums);
        }
        if (artistPlaylists) {
          setPlaylists(artistPlaylists);
        }
        setIsLoading(false);
        return;
      }
      
      // Fetch data based on active tab to avoid unnecessary API calls
      switch (activeTab) {
        case 'Songs':
          await fetchSongsData(songsPagination.currentPage, searchQuery);
          break;
        case 'Playlists':
          await fetchPlaylistsData(playlistsPagination.currentPage, searchQuery);
          break;
        case 'Albums':
          await fetchAlbumsData(albumsPagination.currentPage, searchQuery);
          break;
        default:
          await fetchSongsData(1, '');
      }
      
      setError(null);
    } catch (error) {
      console.error('Lỗi khi lấy dữ liệu:', error);
      setError('Không thể tải dữ liệu. Vui lòng thử lại sau.');
    } finally {
      setIsLoading(false);
    }
  }, [inArtistDashboard, artistTracks, artistAlbums, artistPlaylists, activeTab, songsPagination.currentPage, playlistsPagination.currentPage, albumsPagination.currentPage, searchQuery, fetchSongsData, fetchPlaylistsData, fetchAlbumsData]);
  
  // Fetch data khi component mount và khi active tab thay đổi
  useEffect(() => {
    console.log('Initial data fetch for tab:', activeTab);
    
    // Nếu đang ở trong artist dashboard và có dữ liệu sẵn, sử dụng dữ liệu đã có
    if (inArtistDashboard) {
      if (artistTracks && activeTab === 'Songs') {
        setSongs(artistTracks);
        setIsLoading(false);
        return;
      }
      if (artistAlbums && activeTab === 'Albums') {
        setAlbums(artistAlbums);
        setIsLoading(false);
        return;
      }
      if (artistPlaylists && activeTab === 'Playlists') {
        setPlaylists(artistPlaylists);
        setIsLoading(false);
        return;
      }
    }
    
    // Fetch data dựa trên tab hiện tại
    const fetchCurrentTabData = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        switch (activeTab) {
          case 'Songs':
            await fetchSongsData(songsPagination.currentPage, searchQuery);
            break;
          case 'Playlists':
            await fetchPlaylistsData(playlistsPagination.currentPage, searchQuery);
            break;
          case 'Albums':
            await fetchAlbumsData(albumsPagination.currentPage, searchQuery);
            break;
        }
      } catch (error) {
        console.error('Lỗi khi lấy dữ liệu:', error);
        setError('Không thể tải dữ liệu. Vui lòng thử lại sau.');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchCurrentTabData();
  }, [activeTab]); // Fetch lại khi tab thay đổi

  // Fetch data ngay khi component mount
  useEffect(() => {
    console.log('Component mounted, loading initial data...');
    setIsLoading(true);
  }, []); // Chỉ chạy một lần khi mount
  
  // Handle search with debounce
  const handleSearchChange = useCallback((e) => {
    const value = e.target.value;
    setSearchQuery(value);
    
    // Clear previous timer
    if (searchDebounceTimer) {
      clearTimeout(searchDebounceTimer);
    }
    
    // Set new timer for debounced search
    const newTimer = setTimeout(() => {
      // Reset to page 1 when searching
      switch (activeTab) {
        case 'Songs':
          setSongsPagination(prev => ({ ...prev, currentPage: 1 }));
          fetchSongsData(1, value);
          break;
        case 'Playlists':
          setPlaylistsPagination(prev => ({ ...prev, currentPage: 1 }));
          fetchPlaylistsData(1, value);
          break;
        case 'Albums':
          setAlbumsPagination(prev => ({ ...prev, currentPage: 1 }));
          fetchAlbumsData(1, value);
          break;
      }
    }, 500);
    
    setSearchDebounceTimer(newTimer);
  }, [searchDebounceTimer, activeTab, fetchSongsData, fetchPlaylistsData, fetchAlbumsData]);

  // Handle pagination
  const handleSongsPageChange = useCallback((page) => {
    setSongsPagination(prev => ({ ...prev, currentPage: page }));
    fetchSongsData(page, searchQuery);
  }, [fetchSongsData, searchQuery]);

  const handlePlaylistsPageChange = useCallback((page) => {
    setPlaylistsPagination(prev => ({ ...prev, currentPage: page }));
    fetchPlaylistsData(page, searchQuery);
  }, [fetchPlaylistsData, searchQuery]);

  const handleAlbumsPageChange = useCallback((page) => {
    setAlbumsPagination(prev => ({ ...prev, currentPage: page }));
    fetchAlbumsData(page, searchQuery);
  }, [fetchAlbumsData, searchQuery]);
  
  // Xử lý khi click vào tab
  const handleTabClick = useCallback((tab) => {
    setActiveTab(tab);
    setSearchQuery(''); // Clear search when switching tabs
    // Reset pagination về trang 1 khi chuyển tab
    switch (tab) {
      case 'Songs':
        setSongsPagination(prev => ({ ...prev, currentPage: 1 }));
        break;
      case 'Playlists':
        setPlaylistsPagination(prev => ({ ...prev, currentPage: 1 }));
        break;
      case 'Albums':
        setAlbumsPagination(prev => ({ ...prev, currentPage: 1 }));
        break;
    }
    // useEffect sẽ tự động fetch data khi activeTab thay đổi
  }, []);

  // Xử lý khi nhấn nút tạo playlist
  const handleCreatePlaylist = useCallback(() => {
    setShowPlaylistForm(true);
  }, []); // Không phụ thuộc vào bất kỳ giá trị nào

  // Xử lý khi nhấn nút tạo album
  const handleCreateAlbum = useCallback(() => {
    setShowAlbumForm(true);
  }, []); // Không phụ thuộc vào bất kỳ giá trị nào

  // Xử lý khi nhấn nút tạo track
  const handleCreateTrack = useCallback(() => {
    navigate('/upload-track');
  }, [navigate]); // Chỉ phụ thuộc vào navigate

  // Xử lý khi đóng form
  const handleCloseForm = useCallback(() => {
    setShowPlaylistForm(false);
    setShowAlbumForm(false);
    setShowEditPlaylistForm(false);
    setShowEditAlbumForm(false);
    setImagePreview(null);
    setAlbumImagePreview(null);
    setEditImagePreview(null);
    setEditAlbumImagePreview(null);
    setEditingPlaylist(null);
    setEditingAlbum(null);
    setPlaylistForm({
      name: '',
      image: null,
      image_url: '',
      description: '',
      selectedSongs: []
    });
    setAlbumForm({
      name: '',
      image: null,
      title: '',
      selectedSongs: []
    });
    setEditPlaylistForm({
      name: '',
      image: null,
      image_url: '',
      description: '',
      selectedSongs: []
    });
    setEditAlbumForm({
      name: '',
      image: null,
      title: '',
      selectedSongs: []
    });
  }, []); // Không phụ thuộc vào bất kỳ giá trị nào

  // Xử lý khi nhấn nút sửa playlist
  const handleEditPlaylist = useCallback((playlist) => {
    setEditingPlaylist(playlist);
    setEditPlaylistForm({
      name: playlist.title || '',
      image: null,
      image_url: playlist.image_url || '',
      description: playlist.description || '',
      selectedSongs: playlist.tracks ? playlist.tracks.map(track => track.track_id || track.id) : []
    });
    setEditImagePreview(playlist.image_url);
    setShowEditPlaylistForm(true);
  }, []);

  // Xử lý khi nhấn nút sửa album
  const handleEditAlbum = useCallback((album) => {
    setEditingAlbum(album);
    setEditAlbumForm({
      name: album.title || '',
      image: null,
      title: album.title || '',
      selectedSongs: album.tracks ? album.tracks.map(track => track.track_id || track.id) : []
    });
    setEditAlbumImagePreview(album.image_url);
    setShowEditAlbumForm(true);
  }, []);

  // Xử lý khi nhấn nút xóa playlist
  const handleDeletePlaylist = useCallback(async (playlist) => {
    if (window.confirm(`Bạn có chắc chắn muốn xóa playlist "${playlist.title}"?`)) {
      try {
        await deletePlaylist(playlist.id);
        alert('Xóa playlist thành công!');
        fetchData(); // Refresh data
      } catch (error) {
        console.error('Lỗi khi xóa playlist:', error);
        alert('Lỗi khi xóa playlist: ' + (error.message || 'Vui lòng thử lại'));
      }
    }
  }, [fetchData]);

  // Xử lý khi nhấn nút xóa album
  const handleDeleteAlbum = useCallback(async (album) => {
    if (window.confirm(`Bạn có chắc chắn muốn xóa album "${album.title}"?`)) {
      try {
        await deleteAlbum(album.id);
        alert('Xóa album thành công!');
        fetchData(); // Refresh data
      } catch (error) {
        console.error('Lỗi khi xóa album:', error);
        alert('Lỗi khi xóa album: ' + (error.message || 'Vui lòng thử lại'));
      }
    }
  }, [fetchData]);

  // Xử lý thay đổi input trong form playlist
  const handleInputChange = useCallback((e) => {
    const { name, value } = e.target;
    setPlaylistForm(prev => ({
      ...prev,
      [name]: value
    }));
  }, []); // Không phụ thuộc vào bất kỳ giá trị nào

  // Xử lý thay đổi input trong form album
  const handleAlbumInputChange = useCallback((e) => {
    const { name, value } = e.target;
    setAlbumForm(prev => ({
      ...prev,
      [name]: value
    }));
  }, []); // Không phụ thuộc vào bất kỳ giá trị nào

  // Xử lý thay đổi input trong form edit playlist
  const handleEditInputChange = useCallback((e) => {
    const { name, value } = e.target;
    setEditPlaylistForm(prev => ({
      ...prev,
      [name]: value
    }));
  }, []);

  // Xử lý thay đổi input trong form edit album
  const handleEditAlbumInputChange = useCallback((e) => {
    const { name, value } = e.target;
    setEditAlbumForm(prev => ({
      ...prev,
      [name]: value
    }));
  }, []);

  // Xử lý khi upload ảnh playlist
  const handleImageUpload = useCallback((e) => {
    const file = e.target.files[0];
    if (file) {
      setPlaylistForm(prev => ({
        ...prev,
        image: file
      }));
      
      // Tạo URL preview cho ảnh
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  }, []); // Không phụ thuộc vào bất kỳ giá trị nào

  // Xử lý khi upload ảnh album
  const handleAlbumImageUpload = useCallback((e) => {
    const file = e.target.files[0];
    if (file) {
      setAlbumForm(prev => ({
        ...prev,
        image: file
      }));
      
      // Tạo URL preview cho ảnh
      const reader = new FileReader();
      reader.onloadend = () => {
        setAlbumImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  }, []); // Không phụ thuộc vào bất kỳ giá trị nào

  // Xử lý khi upload ảnh trong edit playlist
  const handleEditImageUpload = useCallback((e) => {
    const file = e.target.files[0];
    if (file) {
      setEditPlaylistForm(prev => ({
        ...prev,
        image: file
      }));
      
      // Tạo URL preview cho ảnh
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  }, []);

  // Xử lý khi upload ảnh trong edit album
  const handleEditAlbumImageUpload = useCallback((e) => {
    const file = e.target.files[0];
    if (file) {
      setEditAlbumForm(prev => ({
        ...prev,
        image: file
      }));
      
      // Tạo URL preview cho ảnh
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditAlbumImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  }, []);

  // Xử lý khi chọn/bỏ chọn bài hát cho playlist
  const handleSongSelection = useCallback((songId) => {
    setPlaylistForm(prev => {
      const selectedSongs = [...prev.selectedSongs];
      
      if (selectedSongs.includes(songId)) {
        // Nếu đã có trong danh sách thì xóa đi
        return {
          ...prev,
          selectedSongs: selectedSongs.filter(id => id !== songId)
        };
      } else {
        // Nếu chưa có thì thêm vào
        return {
          ...prev,
          selectedSongs: [...selectedSongs, songId]
        };
      }
    });
  }, []); // Không phụ thuộc vào bất kỳ giá trị nào

  // Xử lý khi chọn/bỏ chọn bài hát cho album
  const handleAlbumSongSelection = useCallback((songId) => {
    setAlbumForm(prev => {
      const selectedSongs = [...prev.selectedSongs];
      
      if (selectedSongs.includes(songId)) {
        // Nếu đã có trong danh sách thì xóa đi
        return {
          ...prev,
          selectedSongs: selectedSongs.filter(id => id !== songId)
        };
      } else {
        // Nếu chưa có thì thêm vào
        return {
          ...prev,
          selectedSongs: [...selectedSongs, songId]
        };
      }
    });
  }, []); // Không phụ thuộc vào bất kỳ giá trị nào

  // Xử lý khi chọn/bỏ chọn bài hát cho edit playlist
  const handleEditSongSelection = useCallback((songId) => {
    setEditPlaylistForm(prev => {
      const selectedSongs = [...prev.selectedSongs];
      
      if (selectedSongs.includes(songId)) {
        // Nếu đã có trong danh sách thì xóa đi
        return {
          ...prev,
          selectedSongs: selectedSongs.filter(id => id !== songId)
        };
      } else {
        // Nếu chưa có thì thêm vào
        return {
          ...prev,
          selectedSongs: [...selectedSongs, songId]
        };
      }
    });
  }, []);

  // Xử lý khi chọn/bỏ chọn bài hát cho edit album
  const handleEditAlbumSongSelection = useCallback((songId) => {
    setEditAlbumForm(prev => {
      const selectedSongs = [...prev.selectedSongs];
      
      if (selectedSongs.includes(songId)) {
        // Nếu đã có trong danh sách thì xóa đi
        return {
          ...prev,
          selectedSongs: selectedSongs.filter(id => id !== songId)
        };
      } else {
        // Nếu chưa có thì thêm vào
        return {
          ...prev,
          selectedSongs: [...selectedSongs, songId]
        };
      }
    });
  }, []);

  // Xử lý khi submit form playlist
  const handleSubmitPlaylistForm = useCallback(async (e) => {
    e.preventDefault();
    
    try {
      setCreatingPlaylist(true);
      
      // Kiểm tra các trường bắt buộc
      if (!playlistForm.name) {
        alert('Yfitops: Vui lòng nhập tên playlist');
        setCreatingPlaylist(false);
        return;
      }
      
      if (playlistForm.selectedSongs.length === 0) {
        alert('Yfitops: Vui lòng chọn ít nhất một bài hát');
        setCreatingPlaylist(false);
        return;
      }
      
      // Upload ảnh nếu có
      let imageUrl = playlistForm.image_url;
      if (playlistForm.image) {
        setUploadingImage(true);
        try {
          console.log('Bắt đầu upload ảnh playlist');
          const uploadResponse = await uploadPlaylistImage(playlistForm.image);
          console.log('Kết quả upload ảnh:', uploadResponse);
          
          if (uploadResponse.success) {
            imageUrl = uploadResponse.image_url;
            console.log('Đã nhận URL ảnh:', imageUrl);
          } else {
            console.error('Lỗi upload ảnh:', uploadResponse);
            throw new Error(uploadResponse.message || 'Không thể tải ảnh lên');
          }
        } catch (uploadError) {
          console.error('Lỗi khi upload ảnh:', uploadError);
          alert(`Yfitops: Lỗi khi tải ảnh lên: ${uploadError.message || 'Vui lòng thử lại'}`);
          setUploadingImage(false);
          setCreatingPlaylist(false);
          return;
        } finally {
          setUploadingImage(false);
        }
      }
      
      // Chuẩn bị dữ liệu để tạo playlist - không gửi artist_id
      const playlistData = {
        title: playlistForm.name,
        description: playlistForm.description || '',
        image_url: imageUrl || '',
        track_ids: playlistForm.selectedSongs
      };
      
      console.log('Đang gửi dữ liệu playlist:', playlistData);
      
      // Gọi API tạo playlist
      try {
        const response = await createArtistPlaylist(playlistData);
        console.log('Kết quả từ server khi tạo playlist:', response);
        
        if (response.success) {
          // Tạo playlist object mới từ response
          const newPlaylist = {
            id: response.data?.id || Date.now(), // Fallback ID nếu không có từ server
            title: playlistForm.name,
            description: playlistForm.description || '',
            image_url: imageUrl || 'https://i.scdn.co/image/ab67616d0000b273a1d0982f3e6496b929c8b5a5',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            tracks: [],
            tracks_count: playlistForm.selectedSongs.length,
            ...response.data // Merge với dữ liệu từ server nếu có
          };
          
          // Cập nhật state ngay lập tức
          setPlaylists(prev => [newPlaylist, ...prev]);
          
          // Hiển thị thông báo thành công
          alert('Yfitops: Tạo playlist thành công!');
          
          // Đóng form
          handleCloseForm();
          
          // Chuyển sang tab Playlists
          setActiveTab('Playlists');
        } else {
          console.error('Lỗi khi tạo playlist:', response);
          alert(`Yfitops: ${response.message || 'Không thể tạo playlist'}`);
        }
      } catch (error) {
        console.error('Lỗi khi gọi API tạo playlist:', error);
        alert(`Yfitops: Lỗi: ${error.message || 'Không thể tạo playlist. Vui lòng thử lại sau.'}`);
      }
    } catch (error) {
      console.error('Lỗi tổng thể khi tạo playlist:', error);
      alert(`Yfitops: Lỗi: ${error.message || 'Không thể tạo playlist. Vui lòng thử lại sau.'}`);
    } finally {
      setCreatingPlaylist(false);
    }
  }, [playlistForm, handleCloseForm, fetchData, setActiveTab]);

  // Xử lý khi submit form album
  const handleSubmitAlbumForm = useCallback(async (e) => {
    e.preventDefault();
    
    try {
      setCreatingPlaylist(true); // Sử dụng state này để hiển thị trạng thái loading
      
      // Kiểm tra các trường bắt buộc
      if (!albumForm.name) {
        alert('Yfitops: Vui lòng nhập tên album');
        setCreatingPlaylist(false);
        return;
      }
      
      if (albumForm.selectedSongs.length === 0) {
        alert('Yfitops: Vui lòng chọn ít nhất một bài hát');
        setCreatingPlaylist(false);
        return;
      }
      
      // Upload ảnh nếu có
      let imageUrl = albumForm.image_url;
      if (albumForm.image) {
        setUploadingImage(true);
        try {
          console.log('Bắt đầu upload ảnh album');
          const uploadResponse = await uploadAlbumImage(albumForm.image);
          console.log('Kết quả upload ảnh album:', uploadResponse);
          
          if (uploadResponse.success) {
            imageUrl = uploadResponse.image_url;
            console.log('Đã nhận URL ảnh album:', imageUrl);
          } else {
            console.error('Lỗi upload ảnh:', uploadResponse);
            throw new Error(uploadResponse.message || 'Không thể tải ảnh lên');
          }
        } catch (uploadError) {
          console.error('Lỗi khi upload ảnh:', uploadError);
          alert(`Yfitops: Lỗi khi tải ảnh lên: ${uploadError.message || 'Vui lòng thử lại'}`);
          setUploadingImage(false);
          setCreatingPlaylist(false);
          return;
        } finally {
          setUploadingImage(false);
        }
      }
      
      // Chuẩn bị dữ liệu để tạo album - không gửi artist_id
      const albumData = {
        title: albumForm.name,
        description: albumForm.title || '', // Sử dụng title như một mô tả
        image_url: imageUrl || '',
        track_ids: albumForm.selectedSongs
      };
      
      console.log('Đang gửi dữ liệu album:', albumData);
      
      // Gọi API tạo album
      try {
        const response = await createArtistAlbum(albumData);
        console.log('Response from server:', response);
        
        if (response.success) {
          // Tạo album object mới từ response
          const newAlbum = {
            id: response.data?.id || Date.now(), // Fallback ID nếu không có từ server
            title: albumForm.name,
            description: albumForm.title || '',
            image_url: imageUrl || 'https://i.scdn.co/image/ab67616d0000b273a1d0982f3e6496b929c8b5a5',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            tracks: [],
            tracks_count: albumForm.selectedSongs.length,
            ...response.data // Merge với dữ liệu từ server nếu có
          };
          
          // Cập nhật state ngay lập tức
          setAlbums(prev => [newAlbum, ...prev]);
          
          // Hiển thị thông báo thành công
          alert('Yfitops: Tạo album thành công!');
          
          // Đóng form
          handleCloseForm();
          
          // Chuyển sang tab Albums
          setActiveTab('Albums');
        } else {
          console.error('Lỗi khi tạo album:', response);
          alert(`Yfitops: ${response.message || 'Không thể tạo album'}`);
        }
      } catch (error) {
        console.error('Lỗi khi gọi API tạo album:', error);
        alert(`Yfitops: Lỗi: ${error.message || 'Không thể tạo album. Vui lòng thử lại sau.'}`);
      }
    } catch (error) {
      console.error('Lỗi tổng thể khi tạo album:', error);
      alert(`Yfitops: Lỗi: ${error.message || 'Không thể tạo album. Vui lòng thử lại sau.'}`);
    } finally {
      setCreatingPlaylist(false);
    }
  }, [albumForm, handleCloseForm, fetchData, setActiveTab]);

  // Xử lý khi submit form edit playlist
  const handleSubmitEditPlaylistForm = useCallback(async (e) => {
    e.preventDefault();
    
    if (!editingPlaylist) return;
    
    try {
      setCreatingPlaylist(true);
      
      // Kiểm tra các trường bắt buộc
      if (!editPlaylistForm.name) {
        alert('Vui lòng nhập tên playlist');
        setCreatingPlaylist(false);
        return;
      }
      
      if (editPlaylistForm.selectedSongs.length === 0) {
        alert('Vui lòng chọn ít nhất một bài hát');
        setCreatingPlaylist(false);
        return;
      }
      
      // Upload ảnh mới nếu có
      let imageUrl = editPlaylistForm.image_url;
      if (editPlaylistForm.image) {
        setUploadingImage(true);
        try {
          const uploadResponse = await uploadPlaylistImage(editPlaylistForm.image);
          if (uploadResponse.success) {
            imageUrl = uploadResponse.image_url;
          } else {
            throw new Error(uploadResponse.message || 'Không thể tải ảnh lên');
          }
        } catch (uploadError) {
          alert(`Lỗi khi tải ảnh lên: ${uploadError.message || 'Vui lòng thử lại'}`);
          setUploadingImage(false);
          setCreatingPlaylist(false);
          return;
        } finally {
          setUploadingImage(false);
        }
      }
      
      // Chuẩn bị dữ liệu để cập nhật playlist
      const playlistData = {
        title: editPlaylistForm.name,
        description: editPlaylistForm.description || '',
        image_url: imageUrl || '',
        track_ids: editPlaylistForm.selectedSongs
      };
      
      // Gọi API cập nhật playlist
      const response = await updatePlaylist(editingPlaylist.id, playlistData);
      
      if (response.success) {
        // Cập nhật state với dữ liệu mới
        setPlaylists(prev => prev.map(p => 
          p.id === editingPlaylist.id 
            ? { 
                ...p, 
                title: playlistData.title,
                description: playlistData.description,
                image_url: playlistData.image_url,
                tracks_count: editPlaylistForm.selectedSongs.length,
                updated_at: new Date().toISOString()
              }
            : p
        ));
        
        alert('Cập nhật playlist thành công!');
        handleCloseForm();
        // Không gọi fetchData() để tránh conflict
      } else {
        alert(`${response.message || 'Không thể cập nhật playlist'}`);
      }
    } catch (error) {
      console.error('Lỗi khi cập nhật playlist:', error);
      alert(`Lỗi: ${error.message || 'Không thể cập nhật playlist. Vui lòng thử lại sau.'}`);
    } finally {
      setCreatingPlaylist(false);
    }
  }, [editPlaylistForm, editingPlaylist, handleCloseForm, fetchData]);

  // Xử lý khi submit form edit album
  const handleSubmitEditAlbumForm = useCallback(async (e) => {
    e.preventDefault();
    
    if (!editingAlbum) return;
    
    try {
      setCreatingPlaylist(true);
      
      // Kiểm tra các trường bắt buộc
      if (!editAlbumForm.name) {
        alert('Vui lòng nhập tên album');
        setCreatingPlaylist(false);
        return;
      }
      
      if (editAlbumForm.selectedSongs.length === 0) {
        alert('Vui lòng chọn ít nhất một bài hát');
        setCreatingPlaylist(false);
        return;
      }
      
      // Upload ảnh mới nếu có
      let imageUrl = editingAlbum.image_url;
      if (editAlbumForm.image) {
        setUploadingImage(true);
        try {
          const uploadResponse = await uploadAlbumImage(editAlbumForm.image);
          if (uploadResponse.success) {
            imageUrl = uploadResponse.image_url;
          } else {
            throw new Error(uploadResponse.message || 'Không thể tải ảnh lên');
          }
        } catch (uploadError) {
          alert(`Lỗi khi tải ảnh lên: ${uploadError.message || 'Vui lòng thử lại'}`);
          setUploadingImage(false);
          setCreatingPlaylist(false);
          return;
        } finally {
          setUploadingImage(false);
        }
      }
      
      // Chuẩn bị dữ liệu để cập nhật album
      const albumData = {
        title: editAlbumForm.name,
        description: editAlbumForm.title || '',
        image_url: imageUrl || '',
        track_ids: editAlbumForm.selectedSongs
      };
      
      // Gọi API cập nhật album
      const response = await updateAlbum(editingAlbum.id, albumData);
      
      if (response.success) {
        // Cập nhật state với dữ liệu mới
        setAlbums(prev => prev.map(a => 
          a.id === editingAlbum.id 
            ? { 
                ...a, 
                title: albumData.title,
                description: albumData.description,
                image_url: albumData.image_url,
                tracks_count: editAlbumForm.selectedSongs.length,
                updated_at: new Date().toISOString()
              }
            : a
        ));
        
        alert('Cập nhật album thành công!');
        handleCloseForm();
        // Không gọi fetchData() để tránh conflict
      } else {
        alert(`${response.message || 'Không thể cập nhật album'}`);
      }
    } catch (error) {
      console.error('Lỗi khi cập nhật album:', error);
      alert(`Lỗi: ${error.message || 'Không thể cập nhật album. Vui lòng thử lại sau.'}`);
    } finally {
      setCreatingPlaylist(false);
    }
  }, [editAlbumForm, editingAlbum, handleCloseForm, fetchData]);

  // Hàm để định dạng thời lượng từ giây sang phút:giây
  const formatDuration = useCallback((seconds) => {
    if (!seconds || seconds === 0) return '0:00';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
  }, []);

  // Nội dung trang Music - tách thành component riêng để tránh re-render không cần thiết
  const MusicContent = useMemo(() => {
    // Tạo biến cho đường dẫn ảnh mặc định
    const DEFAULT_IMAGE = 'https://via.placeholder.com/300x300.png?text=No+Image';

    return (
      <div className={cx('music-page')}>
        <div className={cx('page-header')}>
          <h1 className={cx('page-title')}>Music</h1>
        </div>

        {/* Tabs Navigation */}
        <div className={cx('tabs-navigation')}>
          <div 
            className={cx('tab', {'active': activeTab === 'Songs'})} 
            onClick={() => handleTabClick('Songs')}
          >
            Songs
          </div>
          <div 
            className={cx('tab', {'active': activeTab === 'Playlists'})} 
            onClick={() => handleTabClick('Playlists')}
          >
            Playlists
          </div>
          <div 
            className={cx('tab', {'active': activeTab === 'Albums'})} 
            onClick={() => handleTabClick('Albums')}
          >
            Albums
          </div>
        </div>

        {/* Action Buttons Section */}
        <div className={cx('action-button-container')}>
          {activeTab === 'Songs' ? (
            <button 
              className={cx('create-button')}
              onClick={handleCreateTrack}
            >
              <span className={cx('plus-icon')}>+</span>
              Tạo Track
            </button>
          ) : (
            <button 
              className={cx('create-button')}
              onClick={activeTab === 'Playlists' ? handleCreatePlaylist : handleCreateAlbum}
            >
              <span className={cx('plus-icon')}>+</span>
              {activeTab === 'Playlists' ? 'Tạo Playlist' : 'Tạo Album'}
            </button>
          )}
        </div>

        {/* Search and Filter Section */}
        <div className={cx('search-section')}>
          <div className={cx('search-input-container')}>
            <div className={cx('search-icon')}>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path fillRule="evenodd" clipRule="evenodd" d="M10.5556 11.962C9.48518 12.8166 8.10802 13.3333 6.61538 13.3333C2.96168 13.3333 0 10.3716 0 6.71795C0 3.06425 2.96168 0.102564 6.61538 0.102564C10.2691 0.102564 13.2308 3.06425 13.2308 6.71795C13.2308 8.21058 12.714 9.58774 11.8594 10.6582L15.8919 14.6907C16.0361 14.8348 16.0361 15.0679 15.8919 15.2121C15.7478 15.3562 15.5147 15.3562 15.3705 15.2121L11.338 11.1796C11.0964 11.4701 10.8336 11.7328 10.5431 11.9744L10.5556 11.962ZM12.1635 6.71795C12.1635 9.78322 9.68065 12.2661 6.61538 12.2661C3.55012 12.2661 1.06724 9.78322 1.06724 6.71795C1.06724 3.65269 3.55012 1.1698 6.61538 1.1698C9.68065 1.1698 12.1635 3.65269 12.1635 6.71795Z" fill="#B3B3B3"/>
              </svg>
            </div>
            <input 
              type="text" 
              className={cx('search-input')} 
              placeholder={`Tìm kiếm ${activeTab === 'Songs' ? 'bài hát' : activeTab === 'Playlists' ? 'playlist' : 'album'}...`}
              value={searchQuery}
              onChange={handleSearchChange}
            />
          </div>
        </div>

        {/* Status Messages */}
        {error && <div className={cx('error-message')}>{error}</div>}
        
        {/* Content based on active tab */}
        {!error && (
          <div>
            {/* Songs Tab Content */}
            {activeTab === 'Songs' && (
              <>
                {songs.length === 0 ? (
                  <div className={cx('empty-state')}>
                    <p>Không có bài hát nào. Hãy tải lên bài hát đầu tiên của bạn!</p>
                  </div>
                ) : (
                  <div className={cx('song-table')}>
                    <div className={cx('table-header')}>
                      <div className={cx('header-cell', 'checkbox-column')}>#</div>
                      <div className={cx('header-cell', 'title-column')}>TIÊU ĐỀ</div>
                      <div className={cx('header-cell', 'duration-column')}>THỜI LƯỢNG</div>
                      <div className={cx('header-cell', 'added-column')}>NGÀY THÊM</div>
                    </div>

                    {songs.map((song, index) => (
                      <div className={cx('table-row')} key={song.id || song.track_id || index}>
                        <div className={cx('cell', 'checkbox-column')}>{(songsPagination.currentPage - 1) * songsPagination.perPage + index + 1}</div>
                        <div className={cx('cell', 'title-column')}>
                          <div className={cx('song-image')}>
                            <img 
                              src={song.trackimage_url || song.artistImage || DEFAULT_IMAGE} 
                              alt={song.title || 'Song'} 
                              onError={(e) => {
                                e.target.onerror = null; 
                                e.target.src = DEFAULT_IMAGE;
                              }}
                            />
                          </div>
                          <div className={cx('song-info')}>
                            <div className={cx('song-title')}>{song.title || 'Không có tiêu đề'}</div>
                            <div className={cx('song-artist')}>
                              {song.artistName || 'Không có tên nghệ sĩ'}
                              {song.featuredArtists && song.featuredArtists.length > 0 && (
                                <span className={cx('featured-artists')}>
                                  {' feat. '}
                                  {song.featuredArtists.map((artist, index) => (
                                    <span key={artist.artist_id || index}>
                                      {artist.name}
                                      {index < song.featuredArtists.length - 1 ? ', ' : ''}
                                    </span>
                                  ))}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className={cx('cell', 'duration-column')}>{formatDuration(song.duration)}</div>
                        <div className={cx('cell', 'added-column')}>{song.firstAdded || (song.created_at ? new Date(song.created_at).toLocaleDateString() : '26 May 2025')}</div>
                      </div>
                    ))}
                  </div>
                )}
                
                {/* Songs Pagination */}
                {songs.length > 0 && (
                  <Pagination
                    currentPage={songsPagination.currentPage}
                    totalPages={songsPagination.lastPage}
                    totalItems={songsPagination.total}
                    itemsPerPage={songsPagination.perPage}
                    onPageChange={handleSongsPageChange}
                    showInfo={true}
                  />
                )}
              </>
            )}

            {/* Playlists Tab Content */}
            {activeTab === 'Playlists' && (
              <>
                {playlists.length === 0 ? (
                  <div className={cx('empty-state')}>
                    <p>Không có bài hát nào. Hãy tải lên bài hát đầu tiên của bạn!</p>
                  </div>
                ) : (
                  <div className={cx('song-table')}>
                    <div className={cx('table-header')}>
                      <div className={cx('header-cell', 'checkbox-column')}>#</div>
                      <div className={cx('header-cell', 'title-column')}>TIÊU ĐỀ</div>
                      <div className={cx('header-cell', 'duration-column')}>SỐ LƯỢNG BÀI HÁT</div>
                      <div className={cx('header-cell', 'added-column')}>NGÀY THÊM</div>
                      <div className={cx('header-cell', 'actions-column')}>THAO TÁC</div>
                    </div>

                    {playlists.map((playlist, index) => {
                      console.log('Rendering playlist:', playlist);
                      
                      // Kiểm tra và lấy các trường dữ liệu, xử lý trường hợp null
                      const playlistId = playlist.id || '';
                      const title = playlist.title || 'Không có tiêu đề';
                      const description = playlist.description || 'Không có mô tả';
                      const imageUrl = playlist.image_url || DEFAULT_IMAGE;
                      
                      // Xác định số lượng bài hát
                      let trackCount = 0;
                      if (playlist.tracks_count !== undefined) {
                        trackCount = playlist.tracks_count;
                      } else if (playlist.tracks && Array.isArray(playlist.tracks)) {
                        trackCount = playlist.tracks.length;
                      }
                      
                      // Xử lý ngày tạo
                      let createdDate = '26 May 2025';
                      if (playlist.created_at) {
                        try {
                          createdDate = new Date(playlist.created_at).toLocaleDateString();
                        } catch (e) {
                          console.error('Error parsing date:', e);
                        }
                      }
                      
                      return (
                        <div className={cx('table-row')} key={playlistId || index}>
                          <div className={cx('cell', 'checkbox-column')}>{(playlistsPagination.currentPage - 1) * playlistsPagination.perPage + index + 1}</div>
                          <div className={cx('cell', 'title-column')}>
                            <div className={cx('song-image')}>
                              <img 
                                src={imageUrl} 
                                alt={title} 
                                className={cx('playlist-thumbnail')}
                                onError={(e) => {
                                  console.log('Playlist image load error, using fallback for:', title);
                                  e.target.onerror = null; 
                                  e.target.src = DEFAULT_IMAGE;
                                }}
                              />
                            </div>
                            <div className={cx('song-info')}>
                              <div className={cx('song-title')}>{title}</div>
                              <div className={cx('song-artist')}>{description}</div>
                            </div>
                          </div>
                          <div className={cx('cell', 'duration-column')}>{trackCount} bài hát</div>
                          <div className={cx('cell', 'added-column')}>{createdDate}</div>
                          <div className={cx('cell', 'actions-column')}>
                            <button 
                              className={cx('action-btn', 'edit-btn')}
                              onClick={() => handleEditPlaylist(playlist)}
                              title="Sửa playlist"
                            >
                              ✏️
                            </button>
                            <button 
                              className={cx('action-btn', 'delete-btn')}
                              onClick={() => handleDeletePlaylist(playlist)}
                              title="Xóa playlist"
                            >
                              🗑️
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                
                {/* Playlists Pagination */}
                {playlists.length > 0 && (
                  <Pagination
                    currentPage={playlistsPagination.currentPage}
                    totalPages={playlistsPagination.lastPage}
                    totalItems={playlistsPagination.total}
                    itemsPerPage={playlistsPagination.perPage}
                    onPageChange={handlePlaylistsPageChange}
                    showInfo={true}
                  />
                )}
              </>
            )}

            {/* Albums Tab Content */}
            {activeTab === 'Albums' && (
              <>
                {albums.length === 0 ? (
                  <div className={cx('empty-state')}>
                    <p>Không có bài hát nào. Hãy tải lên bài hát đầu tiên của bạn!</p>
                  </div>
                ) : (
                  <div className={cx('song-table')}>
                    <div className={cx('table-header')}>
                      <div className={cx('header-cell', 'checkbox-column')}>#</div>
                      <div className={cx('header-cell', 'title-column')}>TIÊU ĐỀ</div>
                      <div className={cx('header-cell', 'duration-column')}>SỐ LƯỢNG BÀI HÁT</div>
                      <div className={cx('header-cell', 'added-column')}>NGÀY THÊM</div>
                      <div className={cx('header-cell', 'actions-column')}>THAO TÁC</div>
                    </div>

                    {albums.map((album, index) => (
                      <div className={cx('table-row')} key={album.id || index}>
                        <div className={cx('cell', 'checkbox-column')}>{(albumsPagination.currentPage - 1) * albumsPagination.perPage + index + 1}</div>
                        <div className={cx('cell', 'title-column')}>
                          <div className={cx('song-image')}>
                            <img 
                              src={album.image_url || DEFAULT_IMAGE} 
                              alt={album.title} 
                              className={cx('playlist-thumbnail')}
                              onError={(e) => {
                                console.log('Album image load error, using fallback for:', album.title);
                                e.target.onerror = null; 
                                e.target.src = DEFAULT_IMAGE;
                              }}
                            />
                          </div>
                          <div className={cx('song-info')}>
                            <div className={cx('song-title')}>{album.title || 'Không có tiêu đề'}</div>
                            <div className={cx('song-artist')}>{album.description || 'Không có mô tả'}</div>
                          </div>
                        </div>
                        <div className={cx('cell', 'duration-column')}>{album.tracks_count || 0} bài hát</div>
                        <div className={cx('cell', 'added-column')}>{album.created_at ? new Date(album.created_at).toLocaleDateString() : '26 May 2025'}</div>
                        <div className={cx('cell', 'actions-column')}>
                          <button 
                            className={cx('action-btn', 'edit-btn')}
                            onClick={() => handleEditAlbum(album)}
                            title="Sửa album"
                          >
                            ✏️
                          </button>
                          <button 
                            className={cx('action-btn', 'delete-btn')}
                            onClick={() => handleDeleteAlbum(album)}
                            title="Xóa album"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                
                {/* Albums Pagination */}
                {albums.length > 0 && (
                  <Pagination
                    currentPage={albumsPagination.currentPage}
                    totalPages={albumsPagination.lastPage}
                    totalItems={albumsPagination.total}
                    itemsPerPage={albumsPagination.perPage}
                    onPageChange={handleAlbumsPageChange}
                    showInfo={true}
                  />
                )}
              </>
            )}
          </div>
        )}

        {/* Playlist Creation Modal */}
        {showPlaylistForm && (
          <div className={cx('modal-overlay')} onClick={handleCloseForm}>
            <div className={cx('modal-content')} onClick={e => e.stopPropagation()}>
              <div className={cx('modal-header')}>
                <h2>Tạo Playlist Mới</h2>
                <button className={cx('close-button')} onClick={handleCloseForm}>×</button>
              </div>
              <form onSubmit={handleSubmitPlaylistForm} className={cx('playlist-form')}>
                <div className={cx('form-group')}>
                  <label htmlFor="name">Tên Playlist</label>
                  <input 
                    type="text" 
                    id="name" 
                    name="name" 
                    value={playlistForm.name} 
                    onChange={handleInputChange} 
                    required 
                    placeholder="Nhập tên playlist"
                  />
                </div>
                
                <div className={cx('form-group')}>
                  <label htmlFor="description">Mô tả</label>
                  <textarea 
                    id="description" 
                    name="description" 
                    value={playlistForm.description} 
                    onChange={handleInputChange} 
                    placeholder="Nhập mô tả playlist"
                    rows="3"
                  />
                </div>
                
                <div className={cx('form-group')}>
                  <label htmlFor="image">Ảnh Playlist</label>
                  <div className={cx('image-upload-container')}>
                    <div className={cx('image-preview')}>
                      {imagePreview ? (
                        <img src={imagePreview} alt="Preview" />
                      ) : (
                        <div className={cx('no-image')}>
                          <span>+</span>
                          <p>Tải ảnh lên</p>
                        </div>
                      )}
                    </div>
                    <input 
                      type="file" 
                      id="image" 
                      name="image" 
                      accept="image/*" 
                      onChange={handleImageUpload} 
                      className={cx('file-input')}
                    />
                  </div>
                </div>
                
                <div className={cx('form-group', 'song-selection')}>
                  <label>Chọn bài hát</label>
                  <div className={cx('song-selection-list')}>
                    {songs.length > 0 ? (
                      songs.map((song) => (
                        <div 
                          key={song.track_id || song.id} 
                          className={cx('song-select-item', {
                            'selected': playlistForm.selectedSongs.includes(song.track_id || song.id)
                          })}
                          onClick={() => handleSongSelection(song.track_id || song.id)}
                        >
                          <div className={cx('song-select-checkbox')}>
                            {playlistForm.selectedSongs.includes(song.track_id || song.id) && (
                              <svg viewBox="0 0 24 24" width="16" height="16" fill="#1DB954">
                                <path d="M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2z" />
                              </svg>
                            )}
                          </div>
                          <div className={cx('song-select-image')}>
                            <img 
                              src={song.artistImage || DEFAULT_IMAGE} 
                              alt={song.title} 
                            />
                          </div>
                          <div className={cx('song-select-info')}>
                            <div className={cx('song-select-title')}>{song.title}</div>
                            <div className={cx('song-select-artist')}>{song.artistName}</div>
                          </div>
                          <div className={cx('song-select-duration')}>{formatDuration(song.duration)}</div>
                        </div>
                      ))
                    ) : (
                      <p className={cx('no-songs-message')}>Không có bài hát nào để chọn</p>
                    )}
                  </div>
                </div>
                
                <div className={cx('form-actions')}>
                  <button type="button" className={cx('cancel-button')} onClick={handleCloseForm}>
                    Hủy
                  </button>
                  <button 
                    type="submit" 
                    className={cx('submit-button')} 
                    disabled={uploadingImage || creatingPlaylist}
                  >
                    {uploadingImage ? 'Đang tải ảnh...' : creatingPlaylist ? 'Đang tạo...' : 'Tạo Playlist'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Album Creation Modal */}
        {showAlbumForm && (
          <div className={cx('modal-overlay')} onClick={handleCloseForm}>
            <div className={cx('modal-content')} onClick={e => e.stopPropagation()}>
              <div className={cx('modal-header')}>
                <h2>Tạo Album Mới</h2>
                <button className={cx('close-button')} onClick={handleCloseForm}>×</button>
              </div>
              <form onSubmit={(e) => {e.preventDefault(); handleSubmitAlbumForm(e);}} className={cx('playlist-form')}>
                <div className={cx('form-group')}>
                  <label htmlFor="albumName">Tên Album</label>
                  <input 
                    type="text" 
                    id="albumName" 
                    name="name" 
                    value={albumForm.name} 
                    onChange={handleAlbumInputChange} 
                    required 
                    placeholder="Nhập tên album"
                  />
                </div>
                
                <div className={cx('form-group')}>
                  <label htmlFor="albumTitle">Tiêu đề</label>
                  <input 
                    type="text" 
                    id="albumTitle" 
                    name="title" 
                    value={albumForm.title} 
                    onChange={handleAlbumInputChange} 
                    required 
                    placeholder="Nhập tiêu đề"
                  />
                </div>
                
                <div className={cx('form-group')}>
                  <label htmlFor="albumImage">Ảnh Album</label>
                  <div className={cx('image-upload-container')}>
                    <div className={cx('image-preview')}>
                      {albumImagePreview ? (
                        <img src={albumImagePreview} alt="Album Preview" />
                      ) : (
                        <div className={cx('no-image')}>
                          <span>+</span>
                          <p>Tải ảnh lên</p>
                        </div>
                      )}
                    </div>
                    <input 
                      type="file" 
                      id="albumImage" 
                      name="image" 
                      accept="image/*" 
                      onChange={handleAlbumImageUpload} 
                      className={cx('file-input')}
                    />
                  </div>
                </div>
                
                <div className={cx('form-group', 'song-selection')}>
                  <label>Chọn bài hát</label>
                  <div className={cx('song-selection-list')}>
                    {songs.length > 0 ? (
                      songs.map((song) => (
                        <div 
                          key={song.track_id || song.id} 
                          className={cx('song-select-item', {
                            'selected': albumForm.selectedSongs.includes(song.track_id || song.id)
                          })}
                          onClick={() => handleAlbumSongSelection(song.track_id || song.id)}
                        >
                          <div className={cx('song-select-checkbox')}>
                            {albumForm.selectedSongs.includes(song.track_id || song.id) && (
                              <svg viewBox="0 0 24 24" width="16" height="16" fill="#1DB954">
                                <path d="M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2z" />
                              </svg>
                            )}
                          </div>
                          <div className={cx('song-select-image')}>
                            <img 
                              src={song.artistImage || DEFAULT_IMAGE} 
                              alt={song.title} 
                            />
                          </div>
                          <div className={cx('song-select-info')}>
                            <div className={cx('song-select-title')}>{song.title}</div>
                            <div className={cx('song-select-artist')}>{song.artistName}</div>
                          </div>
                          <div className={cx('song-select-duration')}>{formatDuration(song.duration)}</div>
                        </div>
                      ))
                    ) : (
                      <p className={cx('no-songs-message')}>Không có bài hát nào để chọn</p>
                    )}
                  </div>
                </div>
                
                <div className={cx('form-actions')}>
                  <button type="button" className={cx('cancel-button')} onClick={handleCloseForm}>
                    Hủy
                  </button>
                  <button 
                    type="submit" 
                    className={cx('submit-button')}
                    disabled={uploadingImage || creatingPlaylist}
                  >
                    {uploadingImage ? 'Đang tải ảnh...' : creatingPlaylist ? 'Đang tạo...' : 'Tạo Album'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit Playlist Modal */}
        {showEditPlaylistForm && editingPlaylist && (
          <div className={cx('modal-overlay')} onClick={handleCloseForm}>
            <div className={cx('modal-content')} onClick={e => e.stopPropagation()}>
              <div className={cx('modal-header')}>
                <h2>Chỉnh sửa Playlist</h2>
                <button className={cx('close-button')} onClick={handleCloseForm}>×</button>
              </div>
              <form onSubmit={handleSubmitEditPlaylistForm} className={cx('playlist-form')}>
                <div className={cx('form-group')}>
                  <label htmlFor="editName">Tên Playlist</label>
                  <input 
                    type="text" 
                    id="editName" 
                    name="name" 
                    value={editPlaylistForm.name} 
                    onChange={handleEditInputChange} 
                    required 
                    placeholder="Nhập tên playlist"
                  />
                </div>
                
                <div className={cx('form-group')}>
                  <label htmlFor="editDescription">Mô tả</label>
                  <textarea 
                    id="editDescription" 
                    name="description" 
                    value={editPlaylistForm.description} 
                    onChange={handleEditInputChange} 
                    placeholder="Nhập mô tả playlist"
                    rows="3"
                  />
                </div>
                
                <div className={cx('form-group')}>
                  <label htmlFor="editImage">Ảnh Playlist</label>
                  <div className={cx('image-upload-container')}>
                    <div className={cx('image-preview')}>
                      {editImagePreview ? (
                        <img src={editImagePreview} alt="Preview" />
                      ) : (
                        <div className={cx('no-image')}>
                          <span>+</span>
                          <p>Tải ảnh lên</p>
                        </div>
                      )}
                    </div>
                    <input 
                      type="file" 
                      id="editImage" 
                      name="image" 
                      accept="image/*" 
                      onChange={handleEditImageUpload} 
                      className={cx('file-input')}
                    />
                  </div>
                </div>
                
                <div className={cx('form-group', 'song-selection')}>
                  <label>Chọn bài hát</label>
                  <div className={cx('song-selection-list')}>
                    {songs.length > 0 ? (
                      songs.map((song) => (
                        <div 
                          key={song.track_id || song.id} 
                          className={cx('song-select-item', {
                            'selected': editPlaylistForm.selectedSongs.includes(song.track_id || song.id)
                          })}
                          onClick={() => handleEditSongSelection(song.track_id || song.id)}
                        >
                          <div className={cx('song-select-checkbox')}>
                            {editPlaylistForm.selectedSongs.includes(song.track_id || song.id) && (
                              <svg viewBox="0 0 24 24" width="16" height="16" fill="#1DB954">
                                <path d="M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2z" />
                              </svg>
                            )}
                          </div>
                          <div className={cx('song-select-image')}>
                            <img 
                              src={song.artistImage || DEFAULT_IMAGE} 
                              alt={song.title} 
                            />
                          </div>
                          <div className={cx('song-select-info')}>
                            <div className={cx('song-select-title')}>{song.title}</div>
                            <div className={cx('song-select-artist')}>{song.artistName}</div>
                          </div>
                          <div className={cx('song-select-duration')}>{formatDuration(song.duration)}</div>
                        </div>
                      ))
                    ) : (
                      <p className={cx('no-songs-message')}>Không có bài hát nào để chọn</p>
                    )}
                  </div>
                </div>
                
                <div className={cx('form-actions')}>
                  <button type="button" className={cx('cancel-button')} onClick={handleCloseForm}>
                    Hủy
                  </button>
                  <button 
                    type="submit" 
                    className={cx('submit-button')} 
                    disabled={uploadingImage || creatingPlaylist}
                  >
                    {uploadingImage ? 'Đang tải ảnh...' : creatingPlaylist ? 'Đang cập nhật...' : 'Cập nhật Playlist'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit Album Modal */}
        {showEditAlbumForm && editingAlbum && (
          <div className={cx('modal-overlay')} onClick={handleCloseForm}>
            <div className={cx('modal-content')} onClick={e => e.stopPropagation()}>
              <div className={cx('modal-header')}>
                <h2>Chỉnh sửa Album</h2>
                <button className={cx('close-button')} onClick={handleCloseForm}>×</button>
              </div>
              <form onSubmit={handleSubmitEditAlbumForm} className={cx('playlist-form')}>
                <div className={cx('form-group')}>
                  <label htmlFor="editAlbumName">Tên Album</label>
                  <input 
                    type="text" 
                    id="editAlbumName" 
                    name="name" 
                    value={editAlbumForm.name} 
                    onChange={handleEditAlbumInputChange} 
                    required 
                    placeholder="Nhập tên album"
                  />
                </div>
                
                <div className={cx('form-group')}>
                  <label htmlFor="editAlbumTitle">Tiêu đề</label>
                  <input 
                    type="text" 
                    id="editAlbumTitle" 
                    name="title" 
                    value={editAlbumForm.title} 
                    onChange={handleEditAlbumInputChange} 
                    required 
                    placeholder="Nhập tiêu đề"
                  />
                </div>
                
                <div className={cx('form-group')}>
                  <label htmlFor="editAlbumImage">Ảnh Album</label>
                  <div className={cx('image-upload-container')}>
                    <div className={cx('image-preview')}>
                      {editAlbumImagePreview ? (
                        <img src={editAlbumImagePreview} alt="Album Preview" />
                      ) : (
                        <div className={cx('no-image')}>
                          <span>+</span>
                          <p>Tải ảnh lên</p>
                        </div>
                      )}
                    </div>
                    <input 
                      type="file" 
                      id="editAlbumImage" 
                      name="image" 
                      accept="image/*" 
                      onChange={handleEditAlbumImageUpload} 
                      className={cx('file-input')}
                    />
                  </div>
                </div>
                
                <div className={cx('form-group', 'song-selection')}>
                  <label>Chọn bài hát</label>
                  <div className={cx('song-selection-list')}>
                    {songs.length > 0 ? (
                      songs.map((song) => (
                        <div 
                          key={song.track_id || song.id} 
                          className={cx('song-select-item', {
                            'selected': editAlbumForm.selectedSongs.includes(song.track_id || song.id)
                          })}
                          onClick={() => handleEditAlbumSongSelection(song.track_id || song.id)}
                        >
                          <div className={cx('song-select-checkbox')}>
                            {editAlbumForm.selectedSongs.includes(song.track_id || song.id) && (
                              <svg viewBox="0 0 24 24" width="16" height="16" fill="#1DB954">
                                <path d="M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2z" />
                              </svg>
                            )}
                          </div>
                          <div className={cx('song-select-image')}>
                            <img 
                              src={song.artistImage || DEFAULT_IMAGE} 
                              alt={song.title} 
                            />
                          </div>
                          <div className={cx('song-select-info')}>
                            <div className={cx('song-select-title')}>{song.title}</div>
                            <div className={cx('song-select-artist')}>{song.artistName}</div>
                          </div>
                          <div className={cx('song-select-duration')}>{formatDuration(song.duration)}</div>
                        </div>
                      ))
                    ) : (
                      <p className={cx('no-songs-message')}>Không có bài hát nào để chọn</p>
                    )}
                  </div>
                </div>
                
                <div className={cx('form-actions')}>
                  <button type="button" className={cx('cancel-button')} onClick={handleCloseForm}>
                    Hủy
                  </button>
                  <button 
                    type="submit" 
                    className={cx('submit-button')}
                    disabled={uploadingImage || creatingPlaylist}
                  >
                    {uploadingImage ? 'Đang tải ảnh...' : creatingPlaylist ? 'Đang cập nhật...' : 'Cập nhật Album'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }, [
    activeTab, isLoading, error, songs, playlists, albums, searchQuery,
    songsPagination, playlistsPagination, albumsPagination,
    showPlaylistForm, showAlbumForm, showEditPlaylistForm, showEditAlbumForm,
    albumForm, playlistForm, editPlaylistForm, editAlbumForm,
    imagePreview, albumImagePreview, editImagePreview, editAlbumImagePreview,
    editingPlaylist, editingAlbum,
    handleTabClick, handleCreateTrack, handleCreatePlaylist, handleCreateAlbum, 
    handleCloseForm, handleEditPlaylist, handleEditAlbum, handleDeletePlaylist, 
    handleDeleteAlbum, handleAlbumInputChange, handleAlbumImageUpload, 
    handleAlbumSongSelection, handleEditInputChange, handleEditAlbumInputChange,
    handleEditImageUpload, handleEditAlbumImageUpload, handleEditSongSelection,
    handleEditAlbumSongSelection, handleSubmitPlaylistForm, handleSubmitAlbumForm, 
    handleSubmitEditPlaylistForm, handleSubmitEditAlbumForm, formatDuration,
    handleSearchChange, handleSongsPageChange, handlePlaylistsPageChange, handleAlbumsPageChange
  ]);

  // Render either in DefaultLayout or standalone
  return inArtistDashboard ? (
    MusicContent
  ) : (
    <DefaultLayout>
      {MusicContent}
    </DefaultLayout>
  );
}

export default Music; 