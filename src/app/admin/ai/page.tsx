import { db } from '@/lib/db';
import { accessHas, requireAdminPage } from '@/lib/admin/server';
import { savePromptAction, activatePromptAction } from '@/app/admin/actions';
import { setAiFeatureAction } from '@/app/admin/ai-actions';
import { PageHead, Badge, Empty, Notice, dateTime, money } from '@/components/admin-ui';

export const metadata = { title: 'AI operations — Admin' };

const FEATURES = ['summarization', 'categorization', 'tagging', 'event_summary', 'translation', 'recommendation', 'duplicate_detection', 'search_enrichment'];

export default async function AdminAiPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string; error?: string; denied?: string }>;
}) {
  const params = await searchParams;
  const access = await requireAdminPage('ai.read', '/admin/ai');
  const canWrite = accessHas(access, 'ai.write');
  const [prompts, requests, totalRequests, failedRequests, costSum, withFeedback] = await Promise.all([
    db.aiPromptVersion.findMany({ orderBy: [{ feature: 'asc' }, { version: 'desc' }], take: 200 }),
    db.aiRequestLog.findMany({ orderBy: { createdAt: 'desc' }, take: 25 }),
    db.aiRequestLog.count(),
    db.aiRequestLog.count({ where: { status: 'failed' } }),
    db.aiRequestLog.aggregate({ _sum: { costUsd: true } }),
    db.aiRequestLog.count({ where: { qualityScore: { not: null } } }),
  ]);
  const providerConfigured = Boolean(process.env.AI_PROVIDER && process.env.AI_API_KEY);
  const features = [...new Set([...FEATURES, ...prompts.map((p) => p.feature)])];

  return (
    <>
      <PageHead
        title="AI operations"
        intro="Prompt versions, usage and cost records for summarization, tagging, translation, recommendations and duplicate detection. AI output never overwrites verified event details without review."
        crumbs={[{ label: 'AI operations' }]}
      />
      <Notice searchParams={params} />

      <div className="admin-grid" style={{ marginBottom: 16 }}>
        <div className="admin-card admin-stat"><div className="label">AI provider</div><div className="value" style={{ fontSize: 18 }}>{providerConfigured ? (process.env.AI_PROVIDER as string) : 'Not configured'}</div><div className="note">{providerConfigured ? `Model: ${process.env.AI_MODEL || 'not set'}` : 'Set AI_PROVIDER and AI_API_KEY to enable live generation'}</div></div>
        <div className="admin-card admin-stat"><div className="label">Logged requests</div><div className="value">{totalRequests}</div><div className="note">{failedRequests} failed</div></div>
        <div className="admin-card admin-stat"><div className="label">Recorded cost</div><div className="value">{money(Number(costSum._sum.costUsd || 0), 'USD')}</div><div className="note">From logged request costs</div></div>
        <div className="admin-card admin-stat"><div className="label">Quality feedback</div><div className="value">{withFeedback}</div><div className="note">Requests with a recorded score</div></div>
      </div>

      {!providerConfigured && (
        <div className="admin-alert warn">
          No AI provider is connected. Prompts can be prepared and versioned here, but generation does not run. Request logs stay empty until an AI provider key is set.
        </div>
      )}

      <section className="admin-card" style={{ marginBottom: 16 }}>
        <h2>Features and active prompt versions</h2>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Feature</th><th>Active prompt</th><th>Provider / model</th><th>Versions</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {features.map((feature) => {
                const versions = prompts.filter((p) => p.feature === feature);
                const active = versions.find((p) => p.isActive);
                return (
                  <tr key={feature}>
                    <td><strong>{feature.replace(/_/g, ' ')}</strong></td>
                    <td>{active ? <><Badge value={`v${active.version}`} /> <span className="admin-note">{active.prompt.slice(0, 110)}{active.prompt.length > 110 ? '…' : ''}</span></> : <span className="admin-note">No active version</span>}</td>
                    <td>{active ? `${active.provider} / ${active.model}` : '—'}</td>
                    <td>{versions.length}</td>
                    <td>{active ? <Badge value="active" /> : <Badge value="paused" />}</td>
                    <td>
                      {canWrite && (
                        <div className="admin-chip-row">
                          {active && (
                            <form action={setAiFeatureAction}>
                              <input type="hidden" name="feature" value={feature} /><input type="hidden" name="enabled" value="false" /><input type="hidden" name="returnTo" value="/admin/ai" />
                              <button className="admin-btn ghost small" type="submit">Disable</button>
                            </form>
                          )}
                          {!active && versions.length > 0 && (
                            <form action={setAiFeatureAction}>
                              <input type="hidden" name="feature" value={feature} /><input type="hidden" name="enabled" value="true" /><input type="hidden" name="returnTo" value="/admin/ai" />
                              <button className="admin-btn small" type="submit">Enable</button>
                            </form>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {canWrite && (
        <details className="admin-card" style={{ marginBottom: 16 }}>
          <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Create a new prompt version</summary>
          <form action={savePromptAction} className="admin-form" style={{ marginTop: 12 }}>
            <input type="hidden" name="returnTo" value="/admin/ai" />
            <div className="admin-form-row">
              <label>Feature *
                <select name="feature" required>
                  {features.map((f) => <option key={f} value={f}>{f.replace(/_/g, ' ')}</option>)}
                </select>
              </label>
              <label>Provider<input name="provider" placeholder="e.g. openai" /></label>
              <label>Model<input name="model" placeholder="e.g. gpt-4o-mini" /></label>
              <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" name="activate" defaultChecked style={{ width: 'auto' }} /> Make this version active</label>
            </div>
            <label>Prompt text *<textarea name="prompt" required style={{ minHeight: 120 }} /></label>
            <p className="admin-note">Saving creates the next version number. Older versions stay for the audit trail.</p>
            <div><button className="admin-btn small" type="submit">Save prompt version</button></div>
          </form>
        </details>
      )}

      <section className="admin-card" style={{ marginBottom: 16 }}>
        <h2>Prompt version history</h2>
        {prompts.length === 0 ? <Empty>No prompt versions yet.</Empty> : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Feature</th><th>Version</th><th>Provider / model</th><th>Prompt</th><th>Active</th><th>Created</th><th>Action</th></tr></thead>
              <tbody>
                {prompts.map((p) => (
                  <tr key={p.id}>
                    <td>{p.feature.replace(/_/g, ' ')}</td>
                    <td>v{p.version}</td>
                    <td>{p.provider} / {p.model}</td>
                    <td className="admin-note" style={{ maxWidth: 420 }}>{p.prompt.slice(0, 180)}{p.prompt.length > 180 ? '…' : ''}</td>
                    <td>{p.isActive ? <Badge value="active" /> : <span className="admin-note">inactive</span>}</td>
                    <td>{dateTime(p.createdAt)}</td>
                    <td>
                      {canWrite && !p.isActive && (
                        <form action={activatePromptAction}>
                          <input type="hidden" name="id" value={p.id} /><input type="hidden" name="returnTo" value="/admin/ai" />
                          <button className="admin-btn ghost small" type="submit">Activate</button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="admin-card">
        <h2>AI request log</h2>
        {requests.length === 0 ? <Empty>No AI requests logged yet.</Empty> : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>When</th><th>Feature</th><th>Provider / model</th><th>Status</th><th className="num">Cost (USD)</th><th className="num">Latency</th><th>Output / error</th><th>Score</th></tr></thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td>{dateTime(r.createdAt)}</td>
                    <td>{r.feature.replace(/_/g, ' ')}</td>
                    <td>{r.provider} / {r.model}</td>
                    <td><Badge value={r.status} /></td>
                    <td className="num">{r.costUsd !== null ? Number(r.costUsd).toFixed(4) : '—'}</td>
                    <td className="num">{r.latencyMs !== null ? `${r.latencyMs} ms` : '—'}</td>
                    <td className="admin-note" style={{ maxWidth: 320 }}>{r.error || r.outputExcerpt || '—'}</td>
                    <td>{r.qualityScore ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="admin-note" style={{ marginTop: 10 }}>
          Regeneration and quality review apply to records in this log. With no provider connected, no new AI generations are produced.
        </p>
      </section>
    </>
  );
}
