import React, { useContext, useState } from 'react';
import classNames from 'classnames/bind';
import styles from './MobileLayout.module.scss';
import MobileHeader from './MobileHeader';
import MobileBottomNav from './MobileBottomNav';
import MobileMiniPlayer from './MobileMiniPlayer';
import MobileFullPlayer from './MobileFullPlayer';
import Context from '../../../store/Context';
import { useAudio } from '../../../store/AudioContext';

const cx = classNames.bind(styles);

function MobileLayout({ children }) {
    const { currentTrack } = useAudio();
    const [showFullPlayer, setShowFullPlayer] = useState(false);
    
    const mainStyle = {
        paddingBottom: currentTrack ? '140px' : '80px', // Space for mini player + bottom nav
    };

    return (
        <div className={cx('mobile-layout')}>
            {/* Mobile Header */}
            <MobileHeader />
            
            {/* Main Content */}
            <main className={cx('mobile-main')} style={mainStyle}>
                {children}
            </main>

            {/* Mini Player */}
            {currentTrack && (
                <MobileMiniPlayer 
                    onExpand={() => setShowFullPlayer(true)}
                />
            )}

            {/* Bottom Navigation */}
            <MobileBottomNav />

            {/* Full Screen Player Modal */}
            {showFullPlayer && (
                <MobileFullPlayer 
                    onClose={() => setShowFullPlayer(false)}
                />
            )}
        </div>
    );
}

export default MobileLayout;
