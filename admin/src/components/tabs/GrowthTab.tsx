'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { adminApi, errorMessage } from '../../lib/api';
import { Badge, Button, Card, Empty, ErrorBox, Input, Select, Spinner, Textarea, Toggle } from '../ui';
import type { Automation, AutomationStep, Growth } from '../../lib/types';

const CHANNELS: { id: AutomationStep['channels'][number]; label: string }[] = [
  { id: 'push', label: 'App notification' },
  { id: 'email', label: 'Email' },
  { id: 'whatsapp', label: 'WhatsApp' },
];

const ACTIONS: Record<string, string> = {
  product_view: 'Viewed',
  puja_view: 'Viewed',
  add_to_cart: 'Added to cart',
  open_app: 'Tapped to open app',
  whatsapp_click: 'Tapped WhatsApp',
  call_click: 'Tapped call',
  play_click: 'Tapped Play Store',
  link_open: 'Opened a reminder link',
};

const when = (value: string) => new Date(value).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  if (!rows.length) return <Empty title="No data yet" />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} className="whitespace-nowrap px-3 py-2 font-bold opacity-70">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-black/5 dark:border-white/10">
              {row.map((cell, j) => (
                <td key={j} className="px-3 py-2 align-top">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="p-4">
      <h2 className="mb-3 text-sm font-extrabold">{title}</h2>
      {children}
    </Card>
  );
}

function AutomationForm() {
  const [value, setValue] = useState<Automation | null>(null);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminApi.automation().then(setValue).catch((e) => setMessage(errorMessage(e)));
  }, []);

  if (!value) return message ? <ErrorBox message={message} /> : <Spinner />;

  const setStep = (index: number, patch: Partial<AutomationStep>) =>
    setValue({ ...value, steps: value.steps.map((s, i) => (i === index ? { ...s, ...patch } : s)) });

  const save = async () => {
    setSaving(true);
    setMessage('');
    try {
      setValue(await adminApi.saveAutomation(value));
      setMessage('Saved');
    } catch (e) {
      setMessage(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const hours = Array.from({ length: 24 }, (_, h) => ({ value: String(h), label: `${String(h).padStart(2, '0')}:00` }));

  return (
    <div className="space-y-4">
      <Toggle checked={value.enabled} onChange={(enabled) => setValue({ ...value, enabled })} label="Send automatic reminders to signed-in users" />
      <div className="flex flex-wrap gap-2">
        <Badge tone={value.providers.email ? 'green' : 'gray'}>{value.providers.email ? 'Email ready' : 'Email not set up'}</Badge>
        <Badge tone={value.providers.whatsapp ? 'green' : 'gray'}>{value.providers.whatsapp ? 'WhatsApp ready' : 'WhatsApp API not set up'}</Badge>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Input label="Days between sequences" type="number" min={1} max={90} value={value.cooldownDays} onChange={(e) => setValue({ ...value, cooldownDays: Number(e.target.value) })} />
        <Select label="No messages from" value={String(value.quietFromHour)} onChange={(e) => setValue({ ...value, quietFromHour: Number(e.target.value) })} options={hours} />
        <Select label="Until" value={String(value.quietToHour)} onChange={(e) => setValue({ ...value, quietToHour: Number(e.target.value) })} options={hours} />
      </div>
      {value.steps.map((step, index) => (
        <div key={index} className="space-y-3 rounded-xl border border-black/10 p-3 dark:border-white/10">
          <div className="flex flex-wrap items-end gap-4">
            <Input label={`Step ${index + 1}: hours after the visit`} type="number" min={0.25} step={0.25} value={step.delayMinutes / 60} onChange={(e) => setStep(index, { delayMinutes: Math.round(Number(e.target.value) * 60) })} />
            {CHANNELS.map((c) => (
              <label key={c.id} className="flex items-center gap-1.5 pb-2 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={step.channels.includes(c.id)}
                  onChange={(e) => setStep(index, { channels: e.target.checked ? [...step.channels, c.id] : step.channels.filter((x) => x !== c.id) })}
                />
                {c.label}
              </label>
            ))}
          </div>
          <Input label="Title" hint="{{item}} and {{name}} are filled in" value={step.title} onChange={(e) => setStep(index, { title: e.target.value })} />
          <Textarea label="Message" rows={2} value={step.message} onChange={(e) => setStep(index, { message: e.target.value })} />
        </div>
      ))}
      <div className="flex items-center gap-3">
        <Button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save reminders'}</Button>
        {message ? <span className="text-xs font-bold">{message}</span> : null}
      </div>
    </div>
  );
}

export function GrowthTab() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Growth | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    adminApi
      .growth(days)
      .then((d) => {
        setData(d);
        setError('');
      })
      .catch((e) => setError(errorMessage(e)));
  }, [days]);

  useEffect(load, [load]);

  const person = (user: { name: string; contact: string } | null) => (user ? `${user.name || 'Devotee'} • ${user.contact}` : 'Visitor');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[7, 30, 90].map((d) => (
          <Button key={d} variant={d === days ? 'primary' : 'outline'} onClick={() => setDays(d)}>{d} days</Button>
        ))}
        <Button variant="outline" onClick={load}>Refresh</Button>
      </div>

      {error ? <ErrorBox message={error} onRetry={load} /> : null}
      {!data && !error ? <Spinner /> : null}

      {data ? (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              ['People', data.totals.people],
              ['Product views', data.totals.productViews],
              ['Puja views', data.totals.pujaViews],
              ['Added to cart', data.totals.addToCart],
              ['Open app taps', data.totals.openApp],
              ['Play Store taps', data.totals.playClicks],
              ['WhatsApp taps', data.totals.whatsappClicks],
            ].map(([label, value]) => (
              <Card key={label} className="p-4">
                <p className="text-2xl font-extrabold">{value}</p>
                <p className="text-xs font-bold opacity-70">{label}</p>
              </Card>
            ))}
          </div>

          <Section title="Where people came from">
            <Table head={['Source', 'People', 'Looked at an item', 'Signed in']} rows={data.sources.map((s) => [s.source, s.people, s.interested, s.signedIn])} />
          </Section>

          <Section title="Pujas and products">
            <Table
              head={['Item', 'People', 'Views', 'Cart', 'App taps', 'WhatsApp', 'Bought or booked', 'Left without']}
              rows={data.items.map((i) => [i.name, i.people, i.views, i.addToCart, i.openApp, i.whatsapp, i.bought, i.left])}
            />
          </Section>

          <Section title="Recent activity">
            <Table
              head={['Time', 'Who', 'Action', 'Item', 'From']}
              rows={data.activity.map((a) => [when(a.at), person(a.user), ACTIONS[a.type] ?? a.type, a.item, `${a.source} (${a.platform})`])}
            />
          </Section>

          <Section title="Reminders sent">
            <Table
              head={['Who', 'Item', 'Status', 'Messages', 'Clicked']}
              rows={data.followUps.map((f) => [
                person(f.user),
                f.item,
                f.status === 'active' && f.nextAt ? `Next ${when(f.nextAt)}` : f.status,
                <div key="sent" className="space-y-0.5">
                  {f.sent.map((s, i) => (
                    <p key={i}>{`${s.channel}: ${s.status}${s.note ? ` (${s.note})` : ''}`}</p>
                  ))}
                </div>,
                f.clickedAt ? when(f.clickedAt) : '-',
              ])}
            />
          </Section>
        </>
      ) : null}

      <Section title="Automatic reminders">
        <AutomationForm />
      </Section>
    </div>
  );
}
