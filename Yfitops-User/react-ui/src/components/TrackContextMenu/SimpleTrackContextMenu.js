import React, { useEffect, useRef } from 'react';
import { useSimpleContextMenu } from '../../contexts/SimpleContextMenuManager';
import TrackContextMenu from './index';

const SimpleTrackContextMenu = ({
  isVisible,
  menuId,
  onClose,
  ...props
}) => {
  const { activeMenu, openMenu, closeMenu, isMenuActive } = useSimpleContextMenu();
  const mountedRef = useRef(true);

  // Register menu when visible
  useEffect(() => {
    if (isVisible && mountedRef.current) {
      const uniqueId = menuId || `menu-${Date.now()}-${Math.random()}`;
      openMenu(uniqueId, {
        type: 'track',
        position: props.position,
        track: props.track
      });

      return () => {
        if (mountedRef.current) {
          closeMenu();
        }
      };
    }
  }, [isVisible, menuId, openMenu, closeMenu, props.position, props.track]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Handle close
  const handleClose = () => {
    closeMenu();
    if (onClose) {
      onClose();
    }
  };

  // Only render if this is the active menu
  const shouldRender = isVisible && (!menuId || isMenuActive(menuId));

  if (!shouldRender) {
    return null;
  }
  return (
    <div data-context-menu="simple-track">
      <TrackContextMenu
        {...props}
        onClose={handleClose}
      />
    </div>
  );
};

export default SimpleTrackContextMenu;
