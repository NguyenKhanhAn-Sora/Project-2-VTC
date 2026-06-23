import React, { useEffect, useRef } from 'react';
import { useContextMenuManager } from '../../contexts/ContextMenuContext';
import TrackContextMenu from './index';

const ManagedTrackContextMenu = ({ 
  isVisible, 
  menuId, 
  onClose, 
  ...props 
}) => {
  const { registerMenu, unregisterMenu, isMenuActive, hideAllMenus } = useContextMenuManager();
  const menuRef = useRef();
  const isChecking = useRef(false);

  useEffect(() => {
    if (isVisible) {
      const uniqueMenuId = menuId || `menu-${Date.now()}-${Math.random()}`;
      
      // Register this menu - this will hide all other menus
      registerMenu(uniqueMenuId, {
        type: 'track',
        position: props.position,
        track: props.track
      });

      // Cleanup function
      return () => {
        unregisterMenu(uniqueMenuId);
      };
    }
  }, [isVisible, menuId, registerMenu, unregisterMenu]);

  // Handle close with manager
  const handleClose = () => {
    hideAllMenus();
    if (onClose) {
      onClose();
    }
  };

  // Only render if this menu is the active one
  const shouldRender = isVisible && (menuId ? isMenuActive(menuId) : true);

  if (!shouldRender) {
    return null;
  }

  return (
    <div 
      ref={menuRef}
      data-context-menu="true"
      data-menu-id={menuId}
    >
      <TrackContextMenu
        {...props}
        onClose={handleClose}
      />
    </div>
  );
};

export default ManagedTrackContextMenu;
