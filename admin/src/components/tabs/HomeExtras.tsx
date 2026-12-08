'use client';

import React from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import type { HomeSettings } from '../../lib/types';
import { Button, Card, Input, Select, Textarea, Toggle } from '../ui';
import { ImageField } from '../ImageField';

export const SECTION_META: Record<string, { label: string; note: string }> = {
  banners: { label: 'Banners', note: 'Festival and offer banners' },
  panchang: { label: 'Today\'s Panchang', note: 'Tithi, nakshatra and muhurat' },
  quickActions: { label: 'Quick services', note: 'Grid of shortcuts' },
  nextBooking: { label: 'My next booking', note: 'Shown only if the user has one' },
  pandit: { label: 'Pandit Ji profile', note: 'Photo, experience and consult button' },
  popularPujas: { label: 'Popular pujas', note: 'Top pujas from the catalog' },
  vrat: { label: 'Vrat & festivals', note: 'Upcoming vrat calendar' },
  kits: { label: 'Puja kits', note: 'Store products rail' },
  kundli: { label: 'Kundli promo', note: 'Send birth details to Pandit Ji' },
  geeta: { label: 'Daily Geeta shloka', note: 'Thought of the day' },
  testimonials: { label: 'Devotee reviews', note: 'Your own approved reviews' },
  support: { label: 'Help & support', note: 'Call and WhatsApp card' },
};

export const ACTION_META: Record<string, string> = {
  puja: 'Book a puja',
  appointment: 'Talk to Pandit Ji',
  kundli: 'Kundli & Jyotish',
  store: 'Puja kits store',
  mandir: 'Virtual mandir',
  japa: 'Mantra japa',
  rashifal: 'Daily rashifal',
  aarti: 'Aarti & chalisa',
};

const move = <T,>(list: T[], index: number, dir: -1 | 1) => {
  const to = index + dir;
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
};

const csv = (value: string) => value.split(',').map((v) => v.trim()).filter(Boolean);

export interface PanditProfile {
  panditName: string;
  panditTitle: string;
  panditBio: string;
  experienceYears: number;
}

interface Props {
  home: HomeSettings;
  profile: PanditProfile;
  onHome: (next: HomeSettings) => void;
  onProfile: (next: PanditProfile) => void;
}

export function PanditProfileCard({ home, profile, onHome, onProfile }: Props) {
  const p = home.pandit;
  const set = (patch: Partial<HomeSettings['pandit']>) => onHome({ ...home, pandit: { ...p, ...patch } });
  return (
    <Card className="space-y-5 p-5 shadow-sm sm:p-6">
      <div className="border-b border-[var(--border-color)] pb-3">
        <h2 className="text-lg font-bold">Pandit Ji Profile</h2>
        <p className="text-xs font-medium text-[var(--text-secondary)]">Shown on the home screen as the main profile card. Add only facts you can stand behind.</p>
      </div>
      <div className="grid gap-5 md:grid-cols-[220px_1fr]">
        <ImageField label="Photo" hint="(square or portrait, face clearly visible)" aspect="aspect-[4/5]" value={p.photoUrl} onChange={(v) => set({ photoUrl: v })} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Name" value={profile.panditName} onChange={(e) => onProfile({ ...profile, panditName: e.target.value })} maxLength={100} />
          <Input label="Title" value={profile.panditTitle} onChange={(e) => onProfile({ ...profile, panditTitle: e.target.value })} maxLength={150} placeholder="Vedic Acharya, Karmakand & Jyotish" />
          <Input
            label="Years of experience"
            type="number"
            min={0}
            value={profile.experienceYears}
            onChange={(e) => onProfile({ ...profile, experienceYears: Math.max(0, Number(e.target.value) || 0) })}
          />
          <Input label="Languages" hint="(comma separated)" value={p.languages.join(', ')} onChange={(e) => set({ languages: csv(e.target.value) })} placeholder="Hindi, Sanskrit, English" />
          <Input className="sm:col-span-2" label="Specialities" hint="(comma separated, up to 12)" value={p.specialities.join(', ')} onChange={(e) => set({ specialities: csv(e.target.value) })} placeholder="Griha Pravesh, Rudrabhishek, Kundli milan" />
          <Textarea className="sm:col-span-2" label="About" maxLength={2000} value={profile.panditBio} onChange={(e) => onProfile({ ...profile, panditBio: e.target.value })} />
          <Input className="sm:col-span-2" label="Short quote or blessing" hint="(optional)" maxLength={200} value={p.quote} onChange={(e) => set({ quote: e.target.value })} />
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-[var(--border-color)] p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold">Highlight numbers</p>
            <p className="text-[11px] text-[var(--text-muted)]">For example "Pujas performed: 500+". Up to 4. Use real numbers only.</p>
          </div>
          <Toggle checked={p.showStats} onChange={(v) => set({ showStats: v })} label="Show" />
        </div>
        {p.stats.map((s, i) => (
          <div key={i} className="grid grid-cols-[1fr_120px_auto] items-end gap-2">
            <Input label={i === 0 ? 'Label' : undefined} value={s.label} maxLength={30} onChange={(e) => set({ stats: p.stats.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} placeholder="Pujas performed" />
            <Input label={i === 0 ? 'Value' : undefined} value={s.value} maxLength={20} onChange={(e) => set({ stats: p.stats.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)) })} placeholder="500+" />
            <button className="rounded-lg p-2 hover:bg-red-500/10" aria-label="Remove" onClick={() => set({ stats: p.stats.filter((_, j) => j !== i) })}>
              <Trash2 className="h-4 w-4 text-[var(--red)]" />
            </button>
          </div>
        ))}
        {p.stats.length < 4 ? (
          <Button variant="outline" onClick={() => set({ stats: [...p.stats, { label: '', value: '' }] })}>
            <Plus className="h-4 w-4" /> Add number
          </Button>
        ) : null}
      </div>
    </Card>
  );
}

function RowButtons({ index, length, onMove }: { index: number; length: number; onMove: (dir: -1 | 1) => void }) {
  return (
    <div className="flex gap-1">
      <button className="rounded-lg p-1.5 hover:bg-[var(--bg-hover)] disabled:opacity-30" disabled={index === 0} onClick={() => onMove(-1)} aria-label="Move up">
        <ArrowUp className="h-4 w-4" />
      </button>
      <button className="rounded-lg p-1.5 hover:bg-[var(--bg-hover)] disabled:opacity-30" disabled={index === length - 1} onClick={() => onMove(1)} aria-label="Move down">
        <ArrowDown className="h-4 w-4" />
      </button>
    </div>
  );
}

export function LayoutCard({ home, onHome }: Pick<Props, 'home' | 'onHome'>) {
  const order = home.sectionOrder;
  return (
    <Card className="space-y-4 p-5 shadow-sm sm:p-6">
      <div className="border-b border-[var(--border-color)] pb-3">
        <h2 className="text-lg font-bold">Home Screen Layout</h2>
        <p className="text-xs font-medium text-[var(--text-secondary)]">Turn sections on or off and change their order. The list below is exactly the order users see, top to bottom.</p>
      </div>
      <div className="divide-y divide-[var(--border-color)] rounded-xl border border-[var(--border-color)]">
        {order.map((key, i) => {
          const meta = SECTION_META[key];
          if (!meta) return null;
          const on = (home.sections as Record<string, boolean | undefined>)[key] !== false;
          return (
            <div key={key} className="flex flex-wrap items-center gap-3 px-3.5 py-2.5">
              <span className="w-6 text-center text-xs font-black text-[var(--text-muted)]">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className={`text-sm font-bold ${on ? '' : 'text-[var(--text-muted)] line-through'}`}>{meta.label}</p>
                <p className="text-[11px] text-[var(--text-muted)]">{meta.note}</p>
              </div>
              <Toggle checked={on} onChange={(v) => onHome({ ...home, sections: { ...home.sections, [key]: v } })} label={on ? 'On' : 'Off'} />
              <RowButtons index={i} length={order.length} onMove={(dir) => onHome({ ...home, sectionOrder: move(order, i, dir) })} />
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export function QuickActionsCard({ home, onHome }: Pick<Props, 'home' | 'onHome'>) {
  const list = home.quickActions;
  return (
    <Card className="space-y-4 p-5 shadow-sm sm:p-6">
      <div className="border-b border-[var(--border-color)] pb-3">
        <h2 className="text-lg font-bold">Quick Services</h2>
        <p className="text-xs font-medium text-[var(--text-secondary)]">The shortcut tiles on the home screen. Keep 4 to 8 for the cleanest look.</p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {list.map((a, i) => (
          <div key={a.id} className="flex items-center gap-3 rounded-xl border border-[var(--border-color)] px-3.5 py-2.5">
            <span className="w-5 text-center text-xs font-black text-[var(--text-muted)]">{i + 1}</span>
            <p className={`min-w-0 flex-1 truncate text-sm font-bold ${a.enabled ? '' : 'text-[var(--text-muted)] line-through'}`}>{ACTION_META[a.id] || a.id}</p>
            <Toggle checked={a.enabled} onChange={(v) => onHome({ ...home, quickActions: list.map((x, j) => (j === i ? { ...x, enabled: v } : x)) })} label="" />
            <RowButtons index={i} length={list.length} onMove={(dir) => onHome({ ...home, quickActions: move(list, i, dir) })} />
          </div>
        ))}
      </div>
    </Card>
  );
}

export function TestimonialsCard({ home, onHome }: Pick<Props, 'home' | 'onHome'>) {
  const list = home.testimonials;
  const edit = (i: number, patch: Partial<HomeSettings['testimonials'][number]>) => onHome({ ...home, testimonials: list.map((t, j) => (j === i ? { ...t, ...patch } : t)) });
  return (
    <Card className="space-y-4 p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] pb-3">
        <div>
          <h2 className="text-lg font-bold">Devotee Reviews</h2>
          <p className="text-xs font-medium text-[var(--text-secondary)]">Add real feedback you received, with the person&apos;s permission. The section stays hidden while this list is empty.</p>
        </div>
        <Button variant="outline" disabled={list.length >= 20} onClick={() => onHome({ ...home, testimonials: [...list, { name: '', city: '', puja: '', rating: 5, text: '' }] })}>
          <Plus className="h-4 w-4" /> Add review
        </Button>
      </div>
      {list.length === 0 ? <p className="text-sm text-[var(--text-muted)]">No reviews yet.</p> : null}
      <div className="grid gap-4 lg:grid-cols-2">
        {list.map((t, i) => (
          <div key={t.id || i} className="space-y-2.5 rounded-xl border border-[var(--border-color)] p-4">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Input label="Name" value={t.name} maxLength={60} onChange={(e) => edit(i, { name: e.target.value })} />
              <Input label="City" value={t.city} maxLength={60} onChange={(e) => edit(i, { city: e.target.value })} />
              <Input label="Puja / service" value={t.puja} maxLength={80} onChange={(e) => edit(i, { puja: e.target.value })} />
              <Select
                label="Rating"
                value={String(t.rating)}
                onChange={(e) => edit(i, { rating: Number(e.target.value) })}
                options={[5, 4, 3].map((n) => ({ value: String(n), label: `${n} stars` }))}
              />
            </div>
            <Textarea label="What they said" maxLength={300} value={t.text} onChange={(e) => edit(i, { text: e.target.value })} />
            <button className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--red)]" onClick={() => onHome({ ...home, testimonials: list.filter((_, j) => j !== i) })}>
              <Trash2 className="h-3.5 w-3.5" /> Remove
            </button>
          </div>
        ))}
      </div>
    </Card>
  );
}
