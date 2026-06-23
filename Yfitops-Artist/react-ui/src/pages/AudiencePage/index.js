import React, { useState, useEffect } from 'react';
import { 
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import styles from './AudiencePage.module.scss';
import audienceService from '../../services/audienceService';
import { getCurrentUser } from '../../services/authService';
const AudiencePage = () => {
  
  const [selectedTimeframe, setSelectedTimeframe] = useState('last_7_days');
  const [selectedTab, setSelectedTab] = useState('streams');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [audienceData, setAudienceData] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);

  // Filter thời gian
  const timeframes = [
    { value: 'last_7_days', label: 'Last 7 days' },
    { value: 'last_28_days', label: 'Last 28 days' },
    { value: 'last_6_months', label: 'Last 6 months' },
    { value: 'last_year', label: 'Last year' },
    { value: 'all_time', label: 'All time' }
  ];

  // Load dữ liệu từ API
  const fetchAudienceData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🎯 Fetching audience data with timeframe:', selectedTimeframe);
      console.log('👤 Current user:', currentUser?.user_id, currentUser?.display_name);
      
      const response = await audienceService.getAudienceStats({
        timeframe: selectedTimeframe
      });
      
      if (response.success) {
        setAudienceData(response.data);
        console.log('✅ Audience data loaded for artist:', response.data?.artist_info?.name);
        console.log('🚻 Gender data from API:', response.data?.listeners_gender_data);
        console.log('📈 Age data from API:', response.data?.listeners_age_data);
      } else {
        throw new Error(response.message || 'Failed to fetch audience data');
      }
    } catch (err) {
      console.error('❌ Error fetching audience data:', err);
      setError(err.response?.data?.message || err.message || 'Failed to load audience data');
    } finally {
      setLoading(false);
    }
  };

  // Load current user khi component mount và theo dõi thay đổi localStorage
  useEffect(() => {
    const loadUser = () => {
      const user = getCurrentUser();
      setCurrentUser(user);
      console.log('🎯 Current user loaded:', user);
    };

    // Load user lần đầu
    loadUser();

    // Theo dõi thay đổi localStorage
    const handleStorageChange = (e) => {
      if (e.key === 'user' || e.key === null) { // null means localStorage.clear() was called
        console.log('🔄 Storage changed, reloading user');
        loadUser();
      }
    };

    window.addEventListener('storage', handleStorageChange);

    // Cleanup
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // Load dữ liệu khi component mount, khi timeframe thay đổi, hoặc khi user thay đổi
  useEffect(() => {
    if (currentUser) {
      console.log('🔄 Fetching audience data for user:', currentUser.user_id);
      fetchAudienceData();
    }
  }, [selectedTimeframe, currentUser]);

  // Data fallback nếu chưa có dữ liệu
  const areaData = audienceData?.chart_data ? 
    audienceService.processChartData(audienceData.chart_data) : 
    Array.from({length: 28}, (_, i) => ({ date: (i + 1).toString(), value: 0 }));

  // Data cho listeners chart
  const listenersAreaData = audienceData?.listeners_chart_data ? 
    audienceService.processChartData(audienceData.listeners_chart_data) : 
    Array.from({length: 28}, (_, i) => ({ date: (i + 1).toString(), value: 0 }));

  // Data cho followers chart
  const followersAreaData = audienceData?.followers_chart_data ? 
    audienceService.processChartData(audienceData.followers_chart_data) : 
    Array.from({length: 28}, (_, i) => ({ date: (i + 1).toString(), value: 0 }));

  // Cải thiện hiển thị biểu đồ - sử dụng artist name thay vì Justin Bieber
  const artistDisplayName = audienceData?.artist_info?.name || 'Artist';
  const chartHasData = areaData.some(item => item.value > 0);
  const listenersChartHasData = listenersAreaData.some(item => item.value > 0);
  const followersChartHasData = followersAreaData.some(item => item.value > 0);

  // Lấy data hiện tại dựa trên tab được chọn
  const currentChartData = selectedTab === 'listeners' ? listenersAreaData : 
                          selectedTab === 'followers' ? followersAreaData : areaData;
  const currentChartHasData = selectedTab === 'listeners' ? listenersChartHasData : 
                             selectedTab === 'followers' ? followersChartHasData : chartHasData;
  const currentChartLabel = selectedTab === 'listeners' ? 'listeners' : 
                           selectedTab === 'followers' ? 'followers' : 'streams';
  const currentChartUnit = selectedTab === 'listeners' ? 'người nghe' : 
                          selectedTab === 'followers' ? 'followers' : 'streams';

  // Dữ liệu cho Source of streams - sử dụng dữ liệu thật từ API hoặc fallback
  const sourceData = audienceData?.source_of_streams || [
    { name: 'Your profile and catalog', value: 0, percentage: '0%' },
    { name: "Listener's own playlists and library", value: 3, percentage: '3%' },
    { name: "Other listener's playlists", value: 2, percentage: '2%' },
    { name: 'Yfitops editorial playlists', value: 90, percentage: '90%' },
    { name: 'Yfitops algorithmic playlists', value: 4, percentage: '4%' },
    { name: 'Other', value: 1, percentage: '1%' },
  ];

  // Dữ liệu cho Listeners gender - sử dụng dữ liệu thật từ API hoặc fallback
  const rawGenderData = audienceData?.listeners_gender_data || [
    { name: 'Female', value: 0, color: '#4169E1', absolute_count: 0 },
    { name: 'Male', value: 0, color: '#59C2EB', absolute_count: 0 },
    { name: 'Something else', value: 0, color: '#8B6B94', absolute_count: 0 },
    { name: 'Not specified', value: 0, color: '#333', absolute_count: 0 },
  ];

  // Chỉ hiển thị những giới tính có giá trị > 0% (có listeners thực)
  const genderData = rawGenderData.filter(item => item.value > 0);
  
  // Kiểm tra có dữ liệu gender thực không
  const hasGenderData = genderData.length > 0;
  
  // Tính tổng số listeners từ gender data để hiển thị trong tooltip
  const totalGenderListeners = rawGenderData.reduce((sum, item) => sum + (item.absolute_count || 0), 0);
  
  // DEBUG: Log dữ liệu gender để kiểm tra (sau khi khai báo tất cả variables)
  console.log('🚻 FINAL DEBUG Gender Data:', {
    audienceData_exists: !!audienceData,
    api_gender_data: audienceData?.listeners_gender_data,
    processed_gender_data: genderData,
    total_listeners: audienceData?.listeners_data?.total_listeners,
    timeframe: selectedTimeframe,
    has_real_data: hasGenderData
  });

  // Dữ liệu cho Listeners age - sử dụng dữ liệu thật từ API hoặc fallback (bao gồm "Other")
  const rawAgeData = audienceData?.listeners_age_data || [
    { age: '<18', value: 0, maleValue: 0, femaleValue: 0, percentage: '0%' },
    { age: '18-22', value: 0, maleValue: 0, femaleValue: 0, percentage: '0%' },
    { age: '23-27', value: 0, maleValue: 0, femaleValue: 0, percentage: '0%' },
    { age: '28-34', value: 0, maleValue: 0, femaleValue: 0, percentage: '0%' },
    { age: '35-44', value: 0, maleValue: 0, femaleValue: 0, percentage: '0%' },
    { age: '45-59', value: 0, maleValue: 0, femaleValue: 0, percentage: '0%' },
    { age: '60+', value: 0, maleValue: 0, femaleValue: 0, percentage: '0%' },
    { age: 'Other', value: 0, maleValue: 0, femaleValue: 0, percentage: '0%' },
  ];

  // Transform dữ liệu để hiển thị số lượng listeners thay vì phần trăm
  const ageData = rawAgeData.map(item => {
    const totalListeners = audienceData?.listeners_data?.total_listeners || 0;
    const MIN_VISUAL_COUNT = 0.5; // Minimum visual count để có thể nhìn thấy
    
    // Tính số lượng listeners từ phần trăm
    const absoluteCount = Math.round((item.value / 100) * totalListeners);
    const maleCount = Math.round((item.maleValue / 100) * totalListeners);
    const femaleCount = Math.round((item.femaleValue / 100) * totalListeners);
    
    return {
      ...item,
      // Giữ nguyên giá trị phần trăm gốc
      originalValue: item.value,
      originalMaleValue: item.maleValue,
      originalFemaleValue: item.femaleValue,
      // Sử dụng số lượng listeners cho visualization
      visualValue: absoluteCount > 0 ? Math.max(absoluteCount, MIN_VISUAL_COUNT) : 0,
      visualMaleValue: maleCount > 0 ? Math.max(maleCount, MIN_VISUAL_COUNT) : 0,
      visualFemaleValue: femaleCount > 0 ? Math.max(femaleCount, MIN_VISUAL_COUNT) : 0,
      // Thêm absolute counts để dễ truy cập
      absoluteCount,
      maleCount,
      femaleCount,
    };
  });
  
  // Kiểm tra có dữ liệu thực không (có ít nhất 1 age group có value > 0)
  const hasAgeData = rawAgeData.some(item => item.value > 0);

  const COLORS = ['#4169E1', '#59C2EB', '#8B6B94', '#333333'];

  // DEBUG: Log dữ liệu age để kiểm tra (sau khi khai báo tất cả variables)
  console.log('📈 FINAL DEBUG Age Data:', {
    api_age_data: audienceData?.listeners_age_data,
    processed_age_data: ageData,
    total_listeners: audienceData?.listeners_data?.total_listeners,
    has_real_data: hasAgeData
  });

  const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, index, name }) => {
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text x={x} y={y} fill="white" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central">
        {name} {(percent * 100).toFixed(0)}%
      </text>
    );
  };

  // Custom label untuk biểu đồ cột Source of streams
  const renderCustomBarLabel = (props) => {
    const { x, y, width, height, value } = props;
    return (
      <text x={x + width / 2} y={y - 5} fill="#1E3A8A" textAnchor="middle" dominantBaseline="middle">
        {value}%
      </text>
    );
  };

  return (
    <div className={styles.audiencePage}>
      <div className={styles.headerContainer}>
        <div className={styles.headerLeft}>
          <h1 className={styles.title}>Audience</h1>
        </div>
        <div className={styles.headerRight}>
          <div className={styles.filterContainer}>
            <select 
              className={styles.timeframeSelect}
              value={selectedTimeframe}
              onChange={(e) => setSelectedTimeframe(e.target.value)}
              disabled={loading}
            >
              {timeframes.map((timeframe) => (
                <option key={timeframe.value} value={timeframe.value}>
                  {timeframe.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Streams summary */}
      <div className={styles.streamsSummary}>
        <div className={styles.streamsMetrics}>
          {loading ? (
            <div>
              <h2 className={styles.streamsCount}>Loading...</h2>
              <div className={styles.changePercentage}>
                <span>Đang tải dữ liệu...</span>
              </div>
            </div>
          ) : error ? (
            <div>
              <h2 className={styles.streamsCount}>Error</h2>
              <div className={styles.changePercentage}>
                <span className={styles.errorText}>{error}</span>
              </div>
              <button onClick={fetchAudienceData} className={styles.retryButton}>
                Thử lại
              </button>
            </div>
          ) : (
            <>
              {selectedTab === 'followers' ? (
                <>
                  <h2 className={styles.streamsCount}>
                    {audienceData?.followers_data?.total_followers_formatted || '0'} followers
                  </h2>
                  <div className={styles.changePercentage}>
                    <span className={
                      audienceData?.followers_data?.change_percentage >= 0 ? 
                      styles.positiveChange : 
                      styles.negativeChange
                    }>
                      {audienceData?.followers_data?.change_percentage >= 0 ? '▲' : '▼'} {Math.abs(audienceData?.followers_data?.change_percentage || 0)}% change since last period
                    </span>
                  </div>
                  <div className={styles.dateRange}>
                    {audienceData?.artist_active_period || 'N/A'} • {audienceData?.followers_data?.new_followers || '0'} new followers
                  </div>
                </>
              ) : selectedTab === 'listeners' ? (
                <>
                  <h2 className={styles.streamsCount}>
                    {audienceData?.listeners_data?.total_listeners || '0'} listeners
                  </h2>
                  <div className={styles.changePercentage}>
                    <span className={
                      audienceData?.listeners_data?.change_percentage >= 0 ? 
                      styles.positiveChange : 
                      styles.negativeChange
                    }>
                      {audienceData?.listeners_data?.change_percentage >= 0 ? '▲' : '▼'} {Math.abs(audienceData?.listeners_data?.change_percentage || 0)}% change since last period
                    </span>
                  </div>
                  <div className={styles.dateRange}>
                    {audienceData?.artist_active_period || 'N/A'} • {audienceData?.listeners_data?.new_listeners || '0'} new listeners
                  </div>
                </>
              ) : (
                <>
                  <h2 className={styles.streamsCount}>
                    {audienceData?.total_streams_formatted || '0'} streams
                  </h2>
                  <div className={styles.changePercentage}>
                    <span className={
                      audienceData?.change_percentage >= 0 ? 
                      styles.positiveChange : 
                      styles.negativeChange
                    }>
                      {audienceData?.change_percentage >= 0 ? '▲' : '▼'} {Math.abs(audienceData?.change_percentage || 0)}% change since last period
                    </span>
                  </div>
                  <div className={styles.dateRange}>
                    {audienceData?.artist_active_period || 'N/A'}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className={styles.tabsContainer}>
        <button 
          className={`${styles.tab} ${selectedTab === 'listeners' ? styles.activeTab : ''}`}
          onClick={() => setSelectedTab('listeners')}
        >
          LISTENERS
        </button>
        <button 
          className={`${styles.tab} ${selectedTab === 'streams' ? styles.activeTab : ''}`}
          onClick={() => setSelectedTab('streams')}
        >
          STREAMS
        </button>
        <button 
          className={`${styles.tab} ${selectedTab === 'followers' ? styles.activeTab : ''}`}
          onClick={() => setSelectedTab('followers')}
        >
          FOLLOWERS
        </button>
      </div>

      {/* Area Chart */}
      <div className={styles.chartContainer}>
        <div className={styles.chartLegend}>
          <div className={styles.legendItem}>
            <span className={styles.legendDot} style={{ backgroundColor: '#1DB954' }}></span>
            <span>{artistDisplayName}</span>
          </div>
        </div>
        {!currentChartHasData && (
          <div style={{ 
            textAlign: 'center', 
            padding: '20px', 
            color: '#888', 
            backgroundColor: 'rgba(255,255,255,0.05)',
            borderRadius: '8px',
            margin: '10px 0'
          }}>
            📊 Chưa có dữ liệu {currentChartLabel} cho khoảng thời gian này
            <br />
            <small>Timeframe: {selectedTimeframe}</small>
          </div>
        )}
        {currentChartHasData && (
          <div style={{ 
            textAlign: 'center', 
            padding: '10px', 
            color: '#59C2EB', 
            fontSize: '14px',
            marginBottom: '10px'
          }}>
            📊 Hiển thị {currentChartData.length} {selectedTimeframe.includes('months') || selectedTimeframe.includes('year') ? 'tháng' : 'ngày'} • 
            Tổng: {currentChartData.reduce((sum, item) => sum + item.value, 0)} {currentChartUnit}
          </div>
        )}
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart
            data={currentChartData}
            margin={{
              top: 10,
              right: 30,
              left: 0,
              bottom: 0,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis 
              dataKey="date" 
              tick={{ fontSize: 12, fill: '#888' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis 
              hide={true}
            />
                          <Tooltip 
                formatter={(value, name) => [
                  `${value} ${currentChartUnit}`, 
                  selectedTab === 'listeners' ? 'Tổng người nghe trong ngày' : 
                  selectedTab === 'followers' ? 'Tổng followers tích lũy' : 'Tổng streams trong ngày'
                ]}
                labelFormatter={(label) => {
                  // Tìm data point tương ứng để lấy thông tin chi tiết
                  const dataPoint = currentChartData.find(item => item.date === label);
                  if (dataPoint && dataPoint.detailed_date) {
                    return `Ngày: ${dataPoint.detailed_date}`;
                  }
                  return `Ngày: ${label}`;
                }}
                contentStyle={{
                  backgroundColor: 'rgba(26, 11, 46, 0.95)',
                  border: '1px solid rgba(139, 92, 246, 0.5)',
                  borderRadius: '12px',
                  color: '#FFFFFF',
                  boxShadow: '0 8px 25px rgba(139, 92, 246, 0.3)',
                  backdropFilter: 'blur(20px)',
                  fontSize: '14px',
                  fontFamily: 'Spotify Mix, sans-serif'
                }}
                labelStyle={{
                  color: '#A78BFA',
                  fontWeight: '600',
                  marginBottom: '5px'
                }}
                itemStyle={{
                  color: '#E2E8F0'
                }}
              />
            <Area 
              type="monotone" 
              dataKey="value" 
              stroke={
                selectedTab === 'listeners' ? "#1DB954" : 
                selectedTab === 'followers' ? "#FF6B35" : "#59C2EB"
              }
              fill={
                selectedTab === 'listeners' ? "#E8F5E8" : 
                selectedTab === 'followers' ? "#FFE8E0" : "#D4F2FC"
              }
              fillOpacity={0.8}
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Source of streams */}
      <div className={styles.sectionContainer}>
        <h2 className={styles.sectionTitle}>Source of streams</h2>
        <div className={styles.sectionSubtitle}>
          STREAMS • {audienceData?.artist_active_period || 'Tổng stream từ lúc thành lập đến hiện tại'}
          {audienceData?.source_of_streams && (
            <span style={{ marginLeft: '10px', fontSize: '12px', color: '#888' }}>
              (Tổng: {audienceData.source_of_streams.reduce((sum, item) => sum + (item.absolute_count || 0), 0)} streams)
            </span>
          )}
        </div>
        
        <div className={styles.sourceChartContainer}>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart
              data={sourceData}
              margin={{
                top: 30,
                right: 30,
                left: 20,
                bottom: 120, // Thêm khoảng trống cho labels
              }}
              barSize={60}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={false} // Ẩn labels mặc định
                height={5}
              />
              <YAxis 
                hide={true}
                domain={[0, 100]} 
              />
              <Tooltip 
                formatter={(value, name, props) => {
                  const absoluteCount = props.payload?.absolute_count || 0;
                  return [`${value}% (${absoluteCount} streams)`, 'Phần trăm streams'];
                }}
                labelFormatter={(name) => name}
                contentStyle={{
                  backgroundColor: 'rgba(26, 11, 46, 0.95)',
                  border: '1px solid rgba(139, 92, 246, 0.5)',
                  borderRadius: '12px',
                  color: '#FFFFFF',
                  boxShadow: '0 8px 25px rgba(139, 92, 246, 0.3)',
                  backdropFilter: 'blur(20px)',
                  fontSize: '14px',
                  fontFamily: 'Spotify Mix, sans-serif'
                }}
                labelStyle={{
                  color: '#A78BFA',
                  fontWeight: '600',
                  marginBottom: '5px'
                }}
                itemStyle={{
                  color: '#E2E8F0'
                }}
              />
              <Bar 
                dataKey="value" 
                fill="#1E3A8A" 
                isAnimationActive={false}
                label={{
                  position: 'top',
                  formatter: (value) => `${value}%`,
                  fill: '#1E3A8A',
                  fontSize: 16,
                  fontWeight: 'bold'
                }}
              />
            </BarChart>
          </ResponsiveContainer>
          
          {/* Chú thích phía dưới */}
          <div className={styles.sourceBarLabels}>
            {sourceData.map((source, index) => (
              <div key={index} className={styles.sourceBarLabel}>
                <div className={styles.sourceName}>{source.name}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Listeners sections (gender and age) */}
      <div className={styles.doubleSection}>
        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Listeners' gender</h2>
          <div className={styles.sectionSubtitle}>LISTENERS • {audienceData?.artist_active_period || 'LAST 28 DAYS • WORLDWIDE'}</div>
          
          <div className={styles.pieChartContainer}>
            {!hasGenderData && (
              <div style={{ 
                textAlign: 'center', 
                padding: '40px', 
                color: '#888', 
                backgroundColor: 'rgba(255,255,255,0.05)',
                borderRadius: '8px',
                margin: '20px 0'
              }}>
                📊 Chưa có dữ liệu giới tính listeners
                <br />
                <small>Dữ liệu sẽ hiển thị khi có người nghe nhạc</small>
              </div>
            )}
            {hasGenderData && (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={genderData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  outerRadius={80}
                  dataKey="value"
                    label={({ name, percent, value }) => {
                      // Chỉ hiển thị label cho những phần có giá trị > 0%
                      if (value > 0) {
                        return `${name} ${(percent * 100).toFixed(0)}%`;
                      }
                      return null;
                    }}
                >
                  {genderData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                    formatter={(value, name, props) => {
                      const absoluteCount = props.payload?.absolute_count || 0;
                      return [`${value}% (${absoluteCount} listeners)`, 'Phần trăm listeners'];
                    }}
                    contentStyle={{
                      backgroundColor: 'rgba(26, 11, 46, 0.95)',
                      border: '1px solid rgba(139, 92, 246, 0.5)',
                      borderRadius: '12px',
                      color: '#FFFFFF',
                      boxShadow: '0 8px 25px rgba(139, 92, 246, 0.3)',
                      backdropFilter: 'blur(20px)',
                      fontSize: '14px',
                      fontFamily: 'Spotify Mix, sans-serif'
                    }}
                    labelStyle={{
                      color: '#A78BFA',
                      fontWeight: '600',
                      marginBottom: '5px'
                    }}
                    itemStyle={{
                      color: '#E2E8F0'
                    }}
                />
              </PieChart>
            </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Listeners' age</h2>
          <div className={styles.sectionSubtitle}>
            LISTENERS • {audienceData?.artist_active_period || 'LAST 28 DAYS • WORLDWIDE'}
            <div style={{fontSize: '12px', color: '#888', marginTop: '4px'}}>
              📊 Total: {audienceData?.listeners_data?.total_listeners || 0}
            </div>
          </div>
          
          <div className={styles.chartContainer}>
            {!hasAgeData && (
              <div style={{ 
                textAlign: 'center', 
                padding: '40px', 
                color: '#888', 
                backgroundColor: 'rgba(255,255,255,0.05)',
                borderRadius: '8px',
                margin: '20px 0'
              }}>
                📊 Chưa có dữ liệu độ tuổi listeners
                <br />
                <small>Dữ liệu sẽ hiển thị khi có người nghe nhạc</small>
              </div>
            )}
            {hasAgeData && (
              <>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={ageData}
                margin={{
                  top: 20,
                  right: 30,
                  left: 20,
                  bottom: 5,
                }}
                barSize={30}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="age" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} hide={true} />
                <Tooltip 
                      formatter={(value, name, props) => {
                        const genderType = name === 'visualFemaleValue' ? 'Female' : 'Male';
                        
                        // Lấy số lượng listeners thực tế
                        const listenerCount = genderType === 'Female' ? 
                          props.payload?.femaleCount || 0 : 
                          props.payload?.maleCount || 0;
                        
                        const originalPercentage = genderType === 'Female' ? 
                          props.payload?.originalFemaleValue || 0 : 
                          props.payload?.originalMaleValue || 0;
                        
                        return [`${listenerCount} (${originalPercentage}%)`, `${genderType}`];
                      }}
                      contentStyle={{
                        backgroundColor: 'rgba(26, 11, 46, 0.95)',
                        border: '1px solid rgba(139, 92, 246, 0.5)',
                        borderRadius: '12px',
                        color: '#FFFFFF',
                        boxShadow: '0 8px 25px rgba(139, 92, 246, 0.3)',
                        backdropFilter: 'blur(20px)',
                        fontSize: '14px',
                        fontFamily: 'Spotify Mix, sans-serif'
                      }}
                      labelStyle={{
                        color: '#A78BFA',
                        fontWeight: '600',
                        marginBottom: '5px'
                      }}
                      itemStyle={{
                        color: '#E2E8F0'
                      }}
                />
                    <Bar dataKey="visualFemaleValue" stackId="a" fill="#4169E1" minPointSize={5} />
                    <Bar dataKey="visualMaleValue" stackId="a" fill="#59C2EB" minPointSize={5} />
              </BarChart>
            </ResponsiveContainer>
            <div className={styles.ageLabels}>
              {ageData.map((age, index) => (
                <div key={index} className={styles.ageItem}>
                  <div className={styles.ageRange}>{age.age}</div>
                                        <div className={styles.agePercentage}>
                    {(() => {
                      const listenerCount = age.absoluteCount || 0;
                      
                      // Chỉ hiển thị số lượng, không có chữ "listeners"
                      return listenerCount.toString();
                    })()}
                    {age.absoluteCount > 0 && (
                      <div style={{fontSize: '12px', color: '#888', marginTop: '2px'}}>
                        ({Math.round(age.originalValue || age.value)}%)
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AudiencePage; 