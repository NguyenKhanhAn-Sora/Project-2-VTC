import React, { createContext, useContext, useState, useEffect } from 'react';

const ContextMenuContext = createContext();

export const useContextMenuManager = () => {
  const context = useContext(ContextMenuContext);
  if (!context) {
    throw new Error('useContextMenuManager must be used within a ContextMenuProvider');
  }
  return context;
};

export const ContextMenuProvider = ({ children }) => {
  const [activeMenus, setActiveMenus] = useState([]);

  // Register a new context menu
  const registerMenu = (menuId, menuData) => {
    
    setActiveMenus(prev => {
      // If menu already exists, update it
      const existingIndex = prev.findIndex(menu => menu.id === menuId);
      if (existingIndex !== -1) {
        const updated = [...prev];
        updated[existingIndex] = { id: menuId, ...menuData };
        return updated;
      }
      
      // Add new menu and hide all others
      const newMenus = prev.map(menu => ({ ...menu, visible: false }));
      return [...newMenus, { id: menuId, visible: true, ...menuData }];
    });
  };

  // Unregister a context menu
  const unregisterMenu = (menuId) => {
    setActiveMenus(prev => prev.filter(menu => menu.id !== menuId));
  };

  // Hide all context menus
  const hideAllMenus = () => {
    setActiveMenus(prev => prev.map(menu => ({ ...menu, visible: false })));
  };

  // Get active (visible) menu
  const getActiveMenu = () => {
    return activeMenus.find(menu => menu.visible);
  };

  // Check if a specific menu is active
  const isMenuActive = (menuId) => {
    const menu = activeMenus.find(menu => menu.id === menuId);
    return menu?.visible || false;
  };

  // Auto-hide menus on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      const activeMenu = getActiveMenu();
      if (activeMenu) {
        // Check if click is inside any context menu
        const contextMenus = document.querySelectorAll('[data-context-menu]');
        const isInsideMenu = Array.from(contextMenus).some(menu => 
          menu.contains(event.target)
        );
        
        if (!isInsideMenu) {
          hideAllMenus();
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [activeMenus]);

  const value = {
    activeMenus,
    registerMenu,
    unregisterMenu,
    hideAllMenus,
    getActiveMenu,
    isMenuActive
  };

  return (
    <ContextMenuContext.Provider value={value}>
      {children}
    </ContextMenuContext.Provider>
  );
};

export default ContextMenuContext;
