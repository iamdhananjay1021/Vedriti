'use client';

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowLeft, Bell, ImagePlus, MessageCircle, Phone, Send } from 'lucide-react';
import { downscale } from '../ImageField';
import { adminApi, errorMessage } from '../../lib/api';
import type { PanditThreadDetail, PanditThreadItem } from '../../lib/types';
import { formatDateTime, telLink, waLink } from '../../lib/format';
import { Button, Card, Empty, ErrorBox, Spinner, useToast } from '../ui';

const LIST_POLL_MS = 10000;
const THREAD_POLL_MS = 5000;

const subscribePermission = () => () => {};
const readPermission = () => ('Notification' in window ? Notification.permission : 'unsupported');

function AlertsButton() {
  const initial = useSyncExternalStore(subscribePermission, readPermission, () => 'unsupported' as const);
  const [chosen, setChosen] = useState<NotificationPermission | null>(null);
  const permission = chosen ?? initial;
  if (permission !== 'default') {
    return permission === 'denied' ? (
      <p className="text-xs text-[var(--text-muted)]">Alerts are blocked in this browser. Allow notifications in site settings.</p>
    ) : null;
  }
  return (
    <Button variant="outline" onClick={() => Notification.requestPermission().then(setChosen)}>
      <Bell className="h-4 w-4" /> Turn on message alerts
    </Button>
  );
}

export function LiveChatTab({ onChanged }: { onChanged?: () => void }) {
  const [threads, setThreads] = useState<PanditThreadItem[] | null>(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<string | null>(null);

  const loadThreads = useCallback(() => {
    adminApi
      .panditChats()
      .then((items) => {
        setThreads(items);
        setError('');
      })
      .catch((e) => setError(errorMessage(e)));
  }, []);

  useEffect(() => {
    loadThreads();
    const timer = setInterval(loadThreads, LIST_POLL_MS);
    return () => clearInterval(timer);
  }, [loadThreads]);

  const opened = useCallback(() => {
    loadThreads();
    onChanged?.();
  }, [loadThreads, onChanged]);

  if (!threads) return error ? <ErrorBox message={error} /> : <Spinner />;

  return (
    <div className="space-y-3">
    <AlertsButton />
    <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
      <Card className={`max-h-[75vh] overflow-y-auto p-2 ${selected ? 'hidden lg:block' : ''}`}>
        {threads.length === 0 ? <Empty title="No messages from devotees yet" /> : null}
        {threads.map((t) => (
          <button
            key={t.userId}
            onClick={() => setSelected(t.userId)}
            className={`flex w-full items-start gap-3 rounded-xl p-3 text-left transition cursor-pointer ${
              selected === t.userId ? 'bg-[var(--bg-hover)]' : 'hover:bg-[var(--bg-hover)]'
            }`}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--saffron)] font-black text-white">
              {t.name.charAt(0).toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold">{t.name}</span>
              <span className="block truncate text-xs text-[var(--text-muted)]">
                {t.lastSender === 'PANDIT' ? 'You: ' : ''}
                {t.lastText}
              </span>
              <span className="block text-[11px] text-[var(--text-muted)]">{formatDateTime(t.lastAt)}</span>
            </span>
            {t.unread > 0 && selected !== t.userId ? (
              <span className="rounded-full bg-[var(--saffron)] px-2 py-0.5 text-[11px] font-black text-white">{t.unread}</span>
            ) : null}
          </button>
        ))}
      </Card>

      {selected ? (
        <Conversation key={selected} userId={selected} onBack={() => setSelected(null)} onChanged={opened} />
      ) : (
        <Card className="hidden min-h-[50vh] items-center justify-center lg:flex">
          <Empty title="Select a devotee to reply" />
        </Card>
      )}
    </div>
    </div>
  );
}

function Conversation({ userId, onBack, onChanged }: { userId: string; onBack: () => void; onChanged: () => void }) {
  const [detail, setDetail] = useState<PanditThreadDetail | null>(null);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const count = detail?.messages.length ?? 0;

  const load = useCallback(
    () =>
      adminApi
        .panditChat(userId)
        .then((data) => {
          setDetail(data);
          setError('');
        })
        .catch((e) => setError(errorMessage(e))),
    [userId]
  );

  useEffect(() => {
    load().then(onChanged);
    const timer = setInterval(load, THREAD_POLL_MS);
    return () => clearInterval(timer);
  }, [load, onChanged]);

  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [count]);

  const send = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      await adminApi.replyPanditChat(userId, text);
      setDraft('');
      await load();
      onChanged();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const sendPhoto = async (file?: File) => {
    if (!file || sending) return;
    setSending(true);
    try {
      await adminApi.replyPanditPhoto(userId, await downscale(file));
      await load();
      onChanged();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSending(false);
      if (picker.current) picker.current.value = '';
    }
  };

  if (!detail) return <Card className="min-h-[50vh] p-4">{error ? <ErrorBox message={error} /> : <Spinner />}</Card>;

  const d = detail.devotee;
  const facts = [
    d.gotra && `Gotra: ${d.gotra}`,
    d.rashi && `Rashi: ${d.rashi}`,
    d.dateOfBirth && `Born: ${d.dateOfBirth}`,
    d.timeOfBirth && `Time: ${d.timeOfBirth}`,
    d.placeOfBirth && `Place: ${d.placeOfBirth}`,
    d.city && `City: ${d.city}`,
  ].filter(Boolean);

  return (
    <Card className="flex h-[75vh] flex-col overflow-hidden p-0">
      <div className="flex items-center gap-3 border-b border-[var(--border-color)] p-3">
        <button onClick={onBack} className="rounded-lg p-1.5 hover:bg-[var(--bg-hover)] lg:hidden" aria-label="Back">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-black">{d.name}</p>
          <p className="truncate text-xs text-[var(--text-muted)]">{facts.length ? facts.join(' • ') : d.phone || d.email}</p>
        </div>
        {d.phone ? (
          <>
            <a href={telLink(d.phone)} className="rounded-lg p-2 hover:bg-[var(--bg-hover)]" aria-label="Call">
              <Phone className="h-4 w-4" />
            </a>
            <a href={waLink(d.phone)} target="_blank" rel="noreferrer" className="rounded-lg p-2 hover:bg-[var(--bg-hover)]" aria-label="WhatsApp">
              <MessageCircle className="h-4 w-4 text-green-600" />
            </a>
          </>
        ) : null}
      </div>

      <div ref={box} className="flex-1 space-y-2 overflow-y-auto p-4">
        {detail.messages.map((m) => (
          <div key={m.id} className={`flex ${m.sender === 'PANDIT' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${
                m.sender === 'PANDIT' ? 'bg-[var(--saffron)] text-white' : 'border border-[var(--border-color)] bg-[var(--bg-hover)]'
              }`}
            >
              {m.imageUrl ? (
                <a href={m.imageUrl} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.imageUrl} alt="Photo" className="max-h-64 rounded-xl" onLoad={() => box.current?.scrollTo({ top: box.current.scrollHeight })} />
                </a>
              ) : null}
              {m.text ? <p className="whitespace-pre-wrap break-words">{m.text}</p> : null}
              <p className="mt-1 text-right text-[10.5px] opacity-70">
                {formatDateTime(m.createdAt)}
                {m.sender === 'PANDIT' && m.readAt ? ' • Seen' : ''}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-end gap-2 border-t border-[var(--border-color)] p-3">
        <input ref={picker} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => sendPhoto(e.target.files?.[0])} />
        <Button variant="outline" onClick={() => picker.current?.click()} disabled={sending} aria-label="Send photo">
          <ImagePlus className="h-4 w-4" />
        </Button>
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }}
          rows={2}
          maxLength={1000}
          placeholder="Type your reply"
          className="flex-1 resize-none rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-2.5 text-sm outline-none focus:border-[var(--saffron)]"
        />
        <Button onClick={send} disabled={!draft.trim() || sending}>
          <Send className="h-4 w-4" />
        </Button>
        {toast.node}
      </div>
    </Card>
  );
}
