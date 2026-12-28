'use client';

import { useState } from 'react';

export default function ExportDataButton() {
  const [status, setStatus] = useState('');

  async function run() {
    setStatus('Preparing your export…');
    try {
      const res = await fetch('/api/account/data-export', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      if (!res.ok) throw new Error('failed');
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data.export, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `expressions-of-india-account-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatus('Export downloaded.');
    } catch {
      setStatus('Export failed. Please try again.');
    }
  }

  return (
    <div className="form-actions">
      <button className="btn-small" type="button" onClick={run}>Download my data (JSON)</button>
      {status && <span className="muted" role="status">{status}</span>}
    </div>
  );
}
