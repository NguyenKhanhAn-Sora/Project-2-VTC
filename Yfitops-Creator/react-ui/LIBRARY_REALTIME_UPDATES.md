# Real-time Library Updates Implementation

## Overview

This implementation adds real-time updates to the navigation library lists (Album Library, Playlist Artist Library, Playlist Public Library) when save/remove actions are performed throughout the application.

## Key Components

### 1. Library Event System (`utils/libraryEventSystem.js`)

-   Centralized event emitter/dispatcher for library-related events
-   Supports events: `album-saved`, `album-unsaved`, `playlist-saved`, `playlist-unsaved`, `artist-playlist-saved`, `artist-playlist-unsaved`
-   Provides methods for subscribing, emitting, and managing events

### 2. Updated Save Hooks

#### `hooks/useSaveAlbumSync.js`

-   Now emits `album-saved`/`album-unsaved` events after successful API calls
-   Integrated with libraryEventSystem

#### `hooks/useSavePlaylistSync.js`

-   Enhanced to accept `playlistType` parameter ('artist' or 'public')
-   Emits appropriate playlist events based on type
-   Used by detail pages and context menus

### 3. Context Providers with Event Listeners

#### `store/AlbumContext/index.js`

-   Listens for album save/unsave events
-   Automatically refreshes album list or removes items optimistically

#### `store/ArtistPlaylistContext/index.js`

-   Listens for artist playlist save/unsave events
-   Updates artist playlist list in real-time

#### `store/SavedPlaylistsProfileContext.js`

-   Listens for public playlist save/unsave events
-   Maintains saved public playlists list

### 4. Navigation Component Updates

#### `components/Layout/DefaultLayout/Nav/index.js`

-   Registers library refresh callbacks
-   Provides manual refresh capabilities for all libraries

### 5. Page Component Updates

#### `pages/ArtistPlaylistDetail/index.js`

-   Uses `useSavePlaylistSync(playlistId, 'artist')`

#### `pages/PlaylistDetail/index.js`

-   Uses `useSavePlaylistSync(playlistId, 'public')`

#### `pages/ArtistAlbumDetail/index.js`

-   Already uses `useSaveAlbumSync` (no changes needed)

### 6. Context Menu Updates

#### `components/TrackContextMenu/index.js`

-   Uses `useSavePlaylistSync(validPlaylistId, 'artist')` for artist playlists
-   Maintains compatibility with existing album save functionality

### 7. Development Tools

#### `hooks/useLibraryEvents.js`

-   Helper hooks for easy event subscription
-   `useAlbumLibraryEvents`, `usePlaylistLibraryEvents`, etc.

#### `components/Development/LibraryEventMonitor.js`

-   Visual monitor for development to track library events
-   Only rendered in development mode
-   Shows real-time event activity and listener count

## Event Flow

1. **User Action**: User clicks save/unsave button in:

    - Artist Album Detail page
    - Artist Playlist Detail page
    - Playlist Detail page
    - Track Context Menu ("Save album/playlist to library")

2. **Hook Execution**: Respective save hook (`useSaveAlbumSync` or `useSavePlaylistSync`) executes

3. **API Call**: Hook makes API call to save/unsave item

4. **Event Emission**: On successful API response, hook emits appropriate event via `libraryEventSystem`

5. **Context Listening**: Relevant context providers receive the event

6. **UI Update**: Context providers either:

    - Refresh their data (for save operations)
    - Remove item from list immediately (for unsave operations - better UX)

7. **Navigation Update**: Nav component automatically re-renders with updated lists

## Benefits

1. **Real-time Updates**: Library lists update immediately without page refresh
2. **Better UX**: Optimistic updates for unsave operations
3. **Consistent State**: All library contexts stay synchronized
4. **No Breaking Changes**: Existing functionality remains intact
5. **Debounced Refreshes**: Prevents excessive API calls
6. **Development Friendly**: Event monitor for debugging

## Usage Examples

```javascript
// In a component that needs to listen to album events
import { useAlbumLibraryEvents } from '../../hooks/useLibraryEvents';

useAlbumLibraryEvents((eventType, data) => {
    if (eventType === 'album-saved') {
        console.log('Album saved:', data.albumId);
    }
});

// Manual event emission (for testing)
import libraryEventSystem from '../../utils/libraryEventSystem';

libraryEventSystem.emitAlbumSaveChange('album123', true);
```

## Testing

The LibraryEventMonitor component provides real-time feedback during development to verify that events are being emitted and received correctly.

## Notes

-   The system is designed to be fail-safe - if events fail, the existing refresh mechanisms still work
-   All event listeners are properly cleaned up to prevent memory leaks
-   The implementation maintains backward compatibility with existing code
