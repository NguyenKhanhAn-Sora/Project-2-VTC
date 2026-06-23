import React, { useState, useEffect, useRef } from 'react';
import TrackContextMenu from './TrackContextMenu';

/**
 * DebouncedTrackContextMenu - Prevents duplicate context menus during hook state changes
 * Delays rendering until state has stabilized
 */
const DebouncedTrackContextMenu = ({ 
  track, 
  position, 
  onClose, 
  isLoading = false,
  debounceMs = 100,
  ...props 
}) => {
  const [shouldRender, setShouldRender] = useState(false);
  const [stableTrack, setStableTrack] = useState(track);
  const [stablePosition, setStablePosition] = useState(position);
  const timeoutRef = useRef(null);
  const lastPropsRef = useRef({ track, position, isLoading });

  useEffect(() => {
    // Clear previous timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // If no track, hide immediately
    if (!track) {
      setShouldRender(false);
      setStableTrack(null);
      return;
    }

    // Check if props have changed significantly
    const propsChanged = 
      track !== lastPropsRef.current.track ||
      position?.x !== lastPropsRef.current.position?.x ||
      position?.y !== lastPropsRef.current.position?.y ||
      isLoading !== lastPropsRef.current.isLoading;

    if (propsChanged) {
      console.log('🔄 DebouncedTrackContextMenu: Props changed, debouncing render...', {
        trackChanged: track !== lastPropsRef.current.track,
        positionChanged: position?.x !== lastPropsRef.current.position?.x || position?.y !== lastPropsRef.current.position?.y,
        loadingChanged: isLoading !== lastPropsRef.current.isLoading
      });

      // Hide current menu immediately if track changed
      if (track !== lastPropsRef.current.track) {
        setShouldRender(false);
      }

      // Debounce the new render
      timeoutRef.current = setTimeout(() => {
        console.log('✅ DebouncedTrackContextMenu: Debounce complete, rendering menu');
        setStableTrack(track);
        setStablePosition(position);
        setShouldRender(true);
        lastPropsRef.current = { track, position, isLoading };
      }, isLoading ? debounceMs * 2 : debounceMs); // Longer delay when loading
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [track, position, isLoading, debounceMs]);

  // Handle close - clear everything immediately
  const handleClose = () => {
    console.log('❌ DebouncedTrackContextMenu: Closing menu');
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setShouldRender(false);
    setStableTrack(null);
    onClose();
  };

  // Don't render if we're not ready or if track is loading
  if (!shouldRender || !stableTrack) {
    return null;
  }

  console.log('🎯 DebouncedTrackContextMenu: Rendering menu for track:', stableTrack.track_id || stableTrack.title);

  return (
    <TrackContextMenu
      track={stableTrack}
      position={stablePosition}
      onClose={handleClose}
      {...props}
    />
  );
};

export default DebouncedTrackContextMenu;
