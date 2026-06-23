import Aside from './Aside';
import Nav from './Nav';
import Footer from './Footer';
import ControlBar from './ControlBar';
import HeaderPage from './HeaderPage';
import classNames from 'classnames/bind';
import styles from './DefaultLayout.module.scss';
import asideStyles from './Aside/Aside.module.scss';
import { Fragment, useState, useContext, useEffect } from 'react';
import Context from '../../../store/Context';
import { useAudio } from '../../../store/AudioContext';

function DefaultLayout({ children }) {
    const cx = classNames.bind(styles);
    const asideCx = classNames.bind(asideStyles);
    const { showAside, setShowAside } = useContext(Context);
    const { showQueueView, setShowQueueView } = useContext(Context);
    const { currentTrack, clearQueue } = useAudio();
    
    // Global state for clear queue modal
    const [showClearQueueModal, setShowClearQueueModal] = useState(false);
    
    // Make the modal state available to child components
    useEffect(() => {
        window.showClearQueueModal = (show) => setShowClearQueueModal(show);
    }, []);

    const LayoutStyle = {
        gridTemplateColumns: showAside || showQueueView ? '2fr 6fr 2fr' : '2fr 8fr',
    };

    const mainStyle = {
        height: currentTrack ? 'calc(100vh - 160px)' : 'calc(100vh - 80px)',
    };    return (
        <div className={cx('main-super-root')}>
            <div className={cx('main-content-root')} style={LayoutStyle}>
                {' '}
                <div className={cx('nav--default')}>
                    <Nav />
                </div>
                <main className={cx('main--default')}>
                    <HeaderPage />
                    <div className={cx('children--root')}>{children}</div>
                    <Footer />
                </main>
                <div className={cx('aside--default')}>
                    <Aside />
                </div>
            </div>
            <ControlBar />
            
            {/* Clear Queue Confirmation Modal - Moved from Aside component */}
            {showClearQueueModal && (
                <div className={asideCx('clear-queue-modal')}>
                    <div className={asideCx('clear-queue-modal-wrapper')}>
                        <div className={asideCx('clear-queue-modal-content')}>
                            <div className={asideCx('clear-queue-modal-body')}>
                                <h3>Clear Queue</h3>
                                <p>Are you sure you want to clear your queue? This will remove all upcoming tracks.</p>
                            </div>
                            <div className={asideCx('clear-queue-modal-footer')}>
                                <button 
                                    className={asideCx('btn-cancel')}
                                    onClick={() => setShowClearQueueModal(false)}
                                >
                                    Cancel
                                </button>
                                <button 
                                    className={asideCx('btn-clear-confirm')}
                                    onClick={async () => {
                                        await clearQueue();
                                        setShowClearQueueModal(false);
                                    }}
                                >
                                    Clear
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default DefaultLayout;
