'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../../lib/api';
import { useLoader } from '../../lib/useLoader';
import { EMAIL_STATUS, EmailList } from '../EmailList';
import { Card, Empty, ErrorBox, Input, Pagination, Select, Spinner, useToast } from '../ui';

const SUMMARY = ['SENT', 'DELIVERED', 'OPENED', 'CLICKED', 'BOUNCED', 'FAILED'] as const;

export function EmailsTab() {
  const [status, setStatus] = useState('ALL');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const toast = useToast();

  const fetcher = useCallback(() => adminApi.emails({ status, search: query, page, limit: 25 }), [status, query, page]);
  const { data, error, reload } = useLoader(fetcher);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <div className="space-y-5 pb-12">
      <h1 className="text-2xl font-black tracking-tight text-[var(--text-primary)] sm:text-3xl">Order Emails</h1>

      {data && !data.sending ? <ErrorBox message="Email sending is off. Add RESEND_API_KEY on the server." /> : null}
      {data && !data.tracking ? <ErrorBox message="Delivery and open tracking is off. Add the Resend webhook and RESEND_WEBHOOK_SECRET on the server." /> : null}

      <div className="grid grid-cols-3 gap-3 lg:grid-cols-6">
        {SUMMARY.map((key) => (
          <Card key={key} className="p-4">
            <p className="text-xs font-bold text-[var(--text-muted)]">{EMAIL_STATUS[key].label}</p>
            <p className="mt-1 text-2xl font-black text-[var(--text-primary)]">{data?.counts[key] ?? 0}</p>
          </Card>
        ))}
      </div>

      <Card className="p-4">
        <div className="mb-3 flex flex-col gap-3 sm:flex-row">
          <Input className="flex-1" placeholder="Search by email or order ID" aria-label="Search emails" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Select
            aria-label="Status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            options={[{ value: 'ALL', label: 'All statuses' }, ...Object.entries(EMAIL_STATUS).map(([value, meta]) => ({ value, label: meta.label }))]}
          />
        </div>
        {error ? <ErrorBox message={error} onRetry={reload} /> : null}
        {!data && !error ? <Spinner /> : null}
        {data && !data.items.length ? <Empty title="No emails yet" /> : null}
        {data?.items.length ? (
          <EmailList
            emails={data.items}
            onResent={() => {
              toast.ok('Email queued');
              reload();
            }}
            onError={toast.error}
          />
        ) : null}
        {data ? <Pagination page={data.page} total={data.total} limit={data.limit} onPage={setPage} /> : null}
      </Card>
      {toast.node}
    </div>
  );
}
