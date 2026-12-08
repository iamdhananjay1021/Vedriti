'use client';

import React, { useState } from 'react';
import { adminApi, errorMessage } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type { EmailLog, EmailStatus } from '../lib/types';
import { Badge, Button } from './ui';

export const EMAIL_STATUS: Record<EmailStatus, { label: string; tone: 'amber' | 'green' | 'blue' | 'gray' | 'red' }> = {
  QUEUED: { label: 'Queued', tone: 'amber' },
  SENDING: { label: 'Sending', tone: 'amber' },
  SENT: { label: 'Sent', tone: 'blue' },
  DELAYED: { label: 'Delayed', tone: 'amber' },
  DELIVERED: { label: 'Delivered', tone: 'green' },
  OPENED: { label: 'Opened', tone: 'green' },
  CLICKED: { label: 'Clicked', tone: 'green' },
  BOUNCED: { label: 'Bounced', tone: 'red' },
  COMPLAINED: { label: 'Marked spam', tone: 'red' },
  FAILED: { label: 'Failed', tone: 'red' },
};

const kindLabel = (kind: string) => kind.replace(/_/g, ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase());

const timeline = (email: EmailLog) =>
  [
    ['Sent', email.sentAt],
    ['Delivered', email.deliveredAt],
    ['Opened', email.openedAt],
    ['Clicked', email.clickedAt],
  ]
    .filter((step): step is [string, string] => Boolean(step[1]))
    .map(([label, at]) => `${label} ${formatDateTime(at)}`)
    .join(' • ');

export function EmailList({ emails, onResent, onError }: { emails: EmailLog[]; onResent: () => void; onError: (message: string) => void }) {
  const [busy, setBusy] = useState('');

  const resend = async (email: EmailLog) => {
    if (!window.confirm(`Send this email again to ${email.to}?`)) return;
    setBusy(email._id);
    try {
      await adminApi.resendEmail(email._id);
      onResent();
    } catch (e) {
      onError(errorMessage(e));
    } finally {
      setBusy('');
    }
  };

  return (
    <ul className="divide-y divide-[var(--border-color)]">
      {emails.map((email) => (
        <li key={email._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              {kindLabel(email.kind)} <span className="font-medium text-[var(--text-muted)]">#{email.reference}</span>
              <Badge tone={EMAIL_STATUS[email.status].tone}>{EMAIL_STATUS[email.status].label}</Badge>
            </p>
            <p className="truncate text-xs text-[var(--text-secondary)]">{email.to}</p>
            <p className="text-xs text-[var(--text-muted)]">{timeline(email) || formatDateTime(email.createdAt)}</p>
            {email.error ? <p className="text-xs text-[var(--red)]">{email.error}</p> : null}
          </div>
          <Button variant="outline" className="text-xs" loading={busy === email._id} onClick={() => resend(email)}>
            Send again
          </Button>
        </li>
      ))}
    </ul>
  );
}
