/// <reference types="vite/client" />
import { useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';

/**
 * A custom hook to listen to real-time changes in Supabase and trigger a refresh callback.
 * Usage: useRealtimeUpdates(['medicines', 'bills'], () => fetchData());
 */
export function useRealtimeUpdates(tables: string[], onUpdate: () => void) {
  const savedCallback = useRef(onUpdate);

  useEffect(() => {
    savedCallback.current = onUpdate;
  }, [onUpdate]);

  useEffect(() => {
    // If Supabase hasn't been configured yet, just bypass gracefully
    if (!supabase) {
      return;
    }

    const channels = tables.map((table) => {
      const channelName = `public:${table}:${Math.random().toString(36).substring(7)}`;
      return supabase!
        .channel(channelName)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: table },
          () => {
            // Silently handle realtime changes
            if (savedCallback.current) {
              savedCallback.current();
            }
          }
        )
        .subscribe((status, err) => {
          if (err) {
            const errMsg = String(err.message || err || '').toLowerCase();
            if (
              status === 'CHANNEL_ERROR' ||
              errMsg.includes('socket closed') ||
              errMsg.includes('1006') ||
              errMsg.includes('timeout')
            ) {
              // Silently ignore sandbox environment WebSocket closure or unconfigured Supabase project errors
              return;
            }
            console.warn(`Supabase Realtime subscription status for ${table}: ${status}`, err.message || err);
          }
        });
    });

    return () => {
      setTimeout(() => {
        channels.forEach((channel) => supabase!.removeChannel(channel));
      }, 100);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(tables)]);
}
