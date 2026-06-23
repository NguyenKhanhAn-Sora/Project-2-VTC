import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

const SimpleContextMenuContext = createContext();

export const useSimpleContextMenu = () => {
  const context = useContext(SimpleContextMenuContext);
  if (!context) {
    throw new Error('useSimpleContextMenu must be used within SimpleContextMenuProvider');
  }
  return context;
};

export const SimpleContextMenuProvider = ({ children }) => {
  const [activeMenu, setActiveMenu] = useState(null);

  // Close any existing menu and open new one
  const openMenu = useCallback((menuId, menuData) => {
    setActiveMenu({ id: menuId, ...menuData });
  }, []);

  // Close menu
  const closeMenu = useCallback(() => {
    setActiveMenu(null);
  }, []);

  // Check if specific menu is active
  const isMenuActive = useCallback((menuId) => {
    return activeMenu?.id === menuId;
  }, [activeMenu]);

  // Auto-close menu on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (activeMenu) {
        // Check if click is inside context menu
        const contextMenus = document.querySelectorAll('[data-context-menu]');
        const isInsideMenu = Array.from(contextMenus).some(menu => 
          menu.contains(event.target)
        );
        
        if (!isInsideMenu) {
          closeMenu();
        }
      }
    };

    if (activeMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [activeMenu, closeMenu]);

  const value = {
    activeMenu,
    openMenu,
    closeMenu,
    isMenuActive
  };

  return (
    <SimpleContextMenuContext.Provider value={value}>
      {children}
    </SimpleContextMenuContext.Provider>
  );
};
