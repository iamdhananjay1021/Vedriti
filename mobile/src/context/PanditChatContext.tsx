import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { api } from '../services/api';
import { onPushReceived, setChatVisible } from '../services/push';
import { PanditChatModal } from '../components/chat/PanditChatModal';

interface PanditChatValue {
  unread: number;
  openChat: () => void;
}

const PanditChatContext = createContext<PanditChatValue>({ unread: 0, openChat: () => undefined });

export const usePanditChat = () => useContext(PanditChatContext);

const POLL_MS = 30000;

export const PanditChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [visible, setVisible] = useState(false);
  const [unread, setUnread] = useState(0);

  const refresh = useCallback(() => {
    api
      .panditUnread()
      .then((data) => setUnread(data.unread))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    setChatVisible(visible);
  }, [visible]);

  useEffect(() => {
    if (visible) return;
    refresh();
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') refresh();
    }, POLL_MS);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    const stop = onPushReceived((type) => {
      if (type === 'chat') refresh();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
      stop();
    };
  }, [visible, refresh]);

  const openChat = useCallback(() => {
    setUnread(0);
    setVisible(true);
  }, []);

  const value = useMemo(() => ({ unread, openChat }), [unread, openChat]);

  return (
    <PanditChatContext.Provider value={value}>
      {children}
      <PanditChatModal visible={visible} onClose={() => setVisible(false)} />
    </PanditChatContext.Provider>
  );
};
