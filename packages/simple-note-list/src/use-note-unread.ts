import { useCallback, useSyncExternalStore } from 'react'

import { getEnv } from './env'

interface NoteFlagsState {
  items: Record<string, { flag: string | null } | undefined>
}

interface AppState {
  /** Missing in Inkdrop versions that have no note flags */
  noteFlags?: NoteFlagsState
}

function subscribeToStore(onStoreChange: () => void) {
  return getEnv().store.subscribe(onStoreChange)
}

/**
 * Tells whether the note carries the app's unread mark, and re-renders when the mark changes.
 *
 * @param noteId - The ID of the note to watch
 * @returns `true` while the note is marked as unread
 */
export function useNoteUnread(noteId: string): boolean {
  const getIsUnread = useCallback(() => {
    const { noteFlags }: AppState = getEnv().store.getState()
    return noteFlags?.items[noteId]?.flag === 'unread'
  }, [noteId])
  return useSyncExternalStore(subscribeToStore, getIsUnread)
}
