'use client';

import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { HomeSettings } from '../../lib/types';
import { todayIst } from '../../lib/format';
import { Button, Card, Input, Select, Textarea } from '../ui';

const CITIES = [
  ['varanasi', 'Varanasi'], ['delhi', 'New Delhi'], ['mumbai', 'Mumbai'], ['kolkata', 'Kolkata'], ['chennai', 'Chennai'], ['bengaluru', 'Bengaluru'],
  ['hyderabad', 'Hyderabad'], ['pune', 'Pune'], ['ahmedabad', 'Ahmedabad'], ['jaipur', 'Jaipur'], ['lucknow', 'Lucknow'], ['prayagraj', 'Prayagraj'],
  ['ayodhya', 'Ayodhya'], ['patna', 'Patna'], ['bhopal', 'Bhopal'], ['indore', 'Indore'], ['ujjain', 'Ujjain'], ['haridwar', 'Haridwar'],
].map(([value, label]) => ({ value, label }));

const RASHIS = [
  ['मेष', 'Aries'], ['वृषभ', 'Taurus'], ['मिथुन', 'Gemini'], ['कर्क', 'Cancer'], ['सिंह', 'Leo'], ['कन्या', 'Virgo'],
  ['तुला', 'Libra'], ['वृश्चिक', 'Scorpio'], ['धनु', 'Sagittarius'], ['मकर', 'Capricorn'], ['कुंभ', 'Aquarius'], ['मीन', 'Pisces'],
];

const heading = 'font-heading font-bold text-lg text-[var(--text-primary)]';
const hint = 'text-xs font-medium text-[var(--text-secondary)]';

export function PanchangCityCard({ city, onCity }: { city: string; onCity: (city: string) => void }) {
  return (
    <Card className="space-y-3 p-5 sm:p-6 shadow-sm">
      <div>
        <h2 className={heading}>Panchang city</h2>
        <p className={hint}>Tithi, nakshatra, sunrise, muhurat and vrat dates are calculated every day for this city.</p>
      </div>
      <Select className="sm:max-w-xs" label="City" options={CITIES} value={city} onChange={(e) => onCity(e.target.value)} />
    </Card>
  );
}

export function FestivalsCard({ home, onHome, pujas }: { home: HomeSettings; onHome: (next: HomeSettings) => void; pujas: { slug: string; name: string }[] }) {
  const list = home.festivals;
  const set = (index: number, patch: Partial<HomeSettings['festivals'][number]>) =>
    onHome({ ...home, festivals: list.map((f, i) => (i === index ? { ...f, ...patch } : f)) });
  const options = [{ value: '', label: 'No puja link' }, ...pujas.map((p) => ({ value: p.slug, label: p.name }))];

  return (
    <Card className="space-y-4 p-5 sm:p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className={heading}>Festivals</h2>
          <p className={hint}>Ekadashi, Pradosh, Purnima, Amavasya and Chaturthi appear automatically. Add other festivals here.</p>
        </div>
        <Button variant="outline" className="text-xs font-bold" onClick={() => onHome({ ...home, festivals: [...list, { date: '', name: '', nameHindi: '', pujaSlug: '' }] })}>
          <Plus className="h-4 w-4 mr-1" /> Add festival
        </Button>
      </div>
      {list.map((f, index) => (
        <div key={index} className="grid gap-3 sm:grid-cols-[160px_1fr_1fr_1fr_auto] sm:items-end">
          <Input label="Date" type="date" value={f.date} onChange={(e) => set(index, { date: e.target.value })} />
          <Input label="Name" maxLength={60} value={f.name} onChange={(e) => set(index, { name: e.target.value })} />
          <Input label="Name in Hindi" maxLength={60} value={f.nameHindi} onChange={(e) => set(index, { nameHindi: e.target.value })} />
          <Select label="Puja" options={options} value={f.pujaSlug} onChange={(e) => set(index, { pujaSlug: e.target.value })} />
          <Button variant="ghost" aria-label="Remove festival" className="text-red-600" onClick={() => onHome({ ...home, festivals: list.filter((_, i) => i !== index) })}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ))}
    </Card>
  );
}

export function RashifalCard({ home, onHome }: { home: HomeSettings; onHome: (next: HomeSettings) => void }) {
  const [selected, setSelected] = useState(RASHIS[0][0]);
  const today = todayIst();
  const { date, items } = home.rashifal;
  const item = items.find((i) => i.rashi === selected) ?? { rashi: selected, prediction: '', luckyColor: '', luckyNumber: '', remedy: '' };
  const filled = items.filter((i) => i.prediction.trim()).length;

  const set = (patch: Partial<typeof item>) =>
    onHome({ ...home, rashifal: { date: today, items: [...items.filter((i) => i.rashi !== selected), { ...item, ...patch }] } });

  return (
    <Card className="space-y-4 p-5 sm:p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className={heading}>Today&apos;s horoscope</h2>
          <p className={hint}>
            {date === today ? `${filled} of 12 written for today.` : 'Nothing is shown in the app until it is written for today.'}
          </p>
        </div>
        {date && date !== today && filled ? (
          <Button variant="outline" className="text-xs font-bold" onClick={() => onHome({ ...home, rashifal: { date: '', items: [] } })}>
            Clear old text
          </Button>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        {RASHIS.map(([value, english]) => (
          <button
            key={value}
            type="button"
            onClick={() => setSelected(value)}
            className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
              value === selected ? 'border-[var(--saffron)] bg-[var(--saffron)] text-white' : 'border-[var(--border-color)] text-[var(--text-primary)]'
            }`}
          >
            {english}
            {items.some((i) => i.rashi === value && i.prediction.trim()) ? ' ✓' : ''}
          </button>
        ))}
      </div>
      <Textarea label="Prediction" maxLength={600} value={item.prediction} onChange={(e) => set({ prediction: e.target.value })} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Input label="Lucky colour" maxLength={40} value={item.luckyColor} onChange={(e) => set({ luckyColor: e.target.value })} />
        <Input label="Lucky number" maxLength={20} value={item.luckyNumber} onChange={(e) => set({ luckyNumber: e.target.value })} />
        <Input label="Remedy" maxLength={200} value={item.remedy} onChange={(e) => set({ remedy: e.target.value })} />
      </div>
    </Card>
  );
}

export function GeetaCard({ home, onHome }: { home: HomeSettings; onHome: (next: HomeSettings) => void }) {
  const geeta = home.geeta;
  const set = (patch: Partial<HomeSettings['geeta']>) => onHome({ ...home, geeta: { ...geeta, ...patch } });

  return (
    <Card className="space-y-4 p-5 sm:p-6 shadow-sm">
      <div>
        <h2 className={heading}>Geeta shloka</h2>
        <p className={hint}>Leave the shloka empty to show the app&apos;s default (2.47).</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Chapter" type="number" min={0} max={18} value={geeta.chapter || ''} onChange={(e) => set({ chapter: Number(e.target.value) })} />
        <Input label="Verse" type="number" min={0} max={80} value={geeta.verse || ''} onChange={(e) => set({ verse: Number(e.target.value) })} />
      </div>
      <Textarea label="Shloka" maxLength={600} value={geeta.sanskrit} onChange={(e) => set({ sanskrit: e.target.value })} />
      <Textarea label="Meaning in Hindi" maxLength={800} value={geeta.hindi} onChange={(e) => set({ hindi: e.target.value })} />
      <Textarea label="Life lesson (optional)" maxLength={400} value={geeta.lesson} onChange={(e) => set({ lesson: e.target.value })} />
    </Card>
  );
}
