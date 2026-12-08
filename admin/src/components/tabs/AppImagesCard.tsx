'use client';

import React, { useState } from 'react';
import type { HomeSettings } from '../../lib/types';
import { Card } from '../ui';
import { ImageField } from '../ImageField';

const GROUPS: { id: string; label: string; items: [string, string][] }[] = [
  { id: 'daily', label: 'Home circles', items: [['mandir', 'Daily Mandir'], ['japa', 'Rudraksha Mala'], ['rashifal', 'Daily Rashifal'], ['aarti', 'Aarti Sangrah']] },
  { id: 'tile', label: 'Home tiles', items: [['puja', 'Puja booking'], ['appointment', 'Pandit consultation'], ['kundli', 'Janam Kundli'], ['store', 'Puja store']] },
  { id: 'deity', label: 'Mandir', items: [['shiva', 'Shiva'], ['ganesha', 'Ganesha'], ['hanuman', 'Hanuman'], ['lakshmi', 'Lakshmi'], ['krishna', 'Krishna'], ['durga', 'Durga']] },
  {
    id: 'mantra',
    label: 'Mala mantras',
    items: [
      ['shiva-panchakshari', 'Shiva Panchakshari'], ['gayatri', 'Gayatri'], ['mrityunjaya', 'Mahamrityunjaya'], ['ganesh-mool', 'Ganesh'],
      ['hanuman-beej', 'Hanuman'], ['lakshmi-beej', 'Mahalakshmi'], ['krishna-dwadasakshari', 'Vasudeva'], ['hare-krishna', 'Hare Krishna'],
    ],
  },
  {
    id: 'rashi',
    label: 'Rashifal',
    items: [
      ['aries', 'Aries'], ['taurus', 'Taurus'], ['gemini', 'Gemini'], ['cancer', 'Cancer'], ['leo', 'Leo'], ['virgo', 'Virgo'],
      ['libra', 'Libra'], ['scorpio', 'Scorpio'], ['sagittarius', 'Sagittarius'], ['capricorn', 'Capricorn'], ['aquarius', 'Aquarius'], ['pisces', 'Pisces'],
    ],
  },
  {
    id: 'store',
    label: 'Store categories',
    items: [['all', 'All'], ['gemstone', 'Gems'], ['rudraksha', 'Rudraksha'], ['yantra', 'Yantra'], ['bracelet', 'Bracelets'], ['puja-kit', 'Puja kits'], ['samagri', 'Samagri']],
  },
  { id: 'kundli', label: 'Kundli services', items: [['janam-kundli', 'Janam Kundli'], ['guna-milan', 'Guna Milan'], ['dosha-nivaran', 'Dosha Nivaran'], ['general-query', 'Ask a question']] },
  {
    id: 'aarti',
    label: 'Aarti',
    items: [['hanuman-chalisa', 'Hanuman Chalisa'], ['ganesh-aarti', 'Ganesh Aarti'], ['jagdish-aarti', 'Om Jai Jagdish'], ['shiv-tandav', 'Shiv Tandav'], ['lakshmi-aarti', 'Lakshmi Aarti']],
  },
];

export function AppImagesCard({ home, onHome }: { home: HomeSettings; onHome: (next: HomeSettings) => void }) {
  const [active, setActive] = useState(GROUPS[0].id);
  const group = GROUPS.find((g) => g.id === active) ?? GROUPS[0];
  const set = (key: string, url: string) =>
    onHome({ ...home, images: [...home.images.filter((i) => i.key !== key), ...(url ? [{ key, url }] : [])] });

  return (
    <Card className="space-y-4 p-5 sm:p-6 shadow-sm">
      <div>
        <h2 className="font-heading font-bold text-lg text-[var(--text-primary)]">App images</h2>
        <p className="text-xs font-medium text-[var(--text-secondary)]">Upload a picture to replace the default. Remove it to go back to the default. Press Save when done.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {GROUPS.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setActive(g.id)}
            className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
              g.id === active ? 'border-[var(--saffron)] bg-[var(--saffron)] text-white' : 'border-[var(--border-color)] text-[var(--text-primary)]'
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {group.items.map(([id, name]) => {
          const key = `${group.id}.${id}`;
          return (
            <ImageField
              key={key}
              label={name}
              aspect="aspect-square"
              fallback={`/art/${group.id}-${id}.jpg`}
              value={home.images.find((i) => i.key === key)?.url || ''}
              onChange={(url) => set(key, url)}
            />
          );
        })}
      </div>
    </Card>
  );
}
