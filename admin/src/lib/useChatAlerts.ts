'use client';

import { useEffect, useRef } from 'react';
import { adminApi } from './api';

const POLL_MS = 20000;

export function useChatAlerts(enabled: boolean, onNew: () => void) {
  const latest = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    const check = () => {
      adminApi
        .panditChats()
        .then((threads) => {
          if (!active) return;
          const incoming = threads.filter((t) => t.lastSender === 'USER' && t.unread > 0);
          const newest = incoming.reduce((max, t) => Math.max(max, new Date(t.lastAt).getTime()), 0);
          if (latest.current !== null && newest > latest.current) {
            const thread = incoming.find((t) => new Date(t.lastAt).getTime() === newest);
            if (thread && 'Notification' in window && Notification.permission === 'granted') {
              try {
                const alert = new Notification(`New message from ${thread.name}`, { tag: 'vedrit-chat', icon: '/icon.png' });
                alert.onclick = () => {
                  window.focus();
                  window.location.hash = 'livechat';
                  alert.close();
                };
              } catch {}
            }
            onNew();
          }
          latest.current = Math.max(newest, latest.current ?? 0);
        })
        .catch(() => {});
    };
    check();
    const timer = setInterval(check, POLL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [enabled, onNew]);
}
