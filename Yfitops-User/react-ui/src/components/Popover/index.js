import styles from './Popover.module.scss'
import classNames from 'classnames/bind'
import { useRef, useEffect, useState } from 'react';
import { useAudio } from '../../store/AudioContext'; 

function Popover({ children, show, position, onClose, actions, track }) {
    const cx = classNames.bind(styles);
    const popoverRef = useRef(null);
    const audio = useAudio();
    
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (popoverRef.current && !popoverRef.current.contains(event.target)) {
                onClose();
            }
        };
        
        if (show) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [show, onClose]);

    if (!show) return null;

    const handleAction = (action) => {
        if (action.onClick) {
            action.onClick(track);
        }
        onClose();
    };

    return (
        <div 
            className={cx('popover')} 
            ref={popoverRef}
            style={{
                top: position?.y || 0,
                left: position?.x || 0,
                background: '#2c2c2c',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5)',
                borderRadius: '4px'
            }}
        >
            <ul className={cx('popover-menu')}>
                {actions.map((action, index) => (
                    <li key={index} className={cx('popover-item')} onClick={() => handleAction(action)}>
                        {action.icon && (
                            <span className={cx('popover-icon')}>
                                {action.icon}
                            </span>
                        )}
                        <span className={cx('popover-text')}>{action.text}</span>
                    </li>
                ))}
            </ul>
        </div>
    )
}

export default Popover;