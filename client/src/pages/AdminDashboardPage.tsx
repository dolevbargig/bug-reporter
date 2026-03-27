import { useEffect, useRef, useState } from 'react';
import { apiClient } from '../api/client';
import { Report, Severity } from '../types/Report';
import { AttachmentPreview } from '../components/AttachmentPreview';

interface BlockedUser {
  email: string;
  reason: string | null;
}

function formatDate(ts: number) {
  return new Date(ts).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

const SEVERITY_STYLE: Record<Severity, { bg: string; color: string }> = {
  Critical: { bg: '#fef2f2', color: '#dc2626' },
  High:     { bg: '#fff7ed', color: '#ea580c' },
  Medium:   { bg: '#fefce8', color: '#ca8a04' },
  Low:      { bg: '#f0fdf4', color: '#16a34a' },
};

const SEVERITIES: Severity[] = ['Critical', 'High', 'Medium', 'Low'];

function ReportRow({ report, onStatusChange, onSeverityChange, onDelete, onBlock, onUnblock, blockedEmails, blockLoading, actionLoading }: {
  report: Report;
  onStatusChange: (id: string, status: 'NEW' | 'APPROVED' | 'RESOLVED' | 'REJECTED') => void;
  onSeverityChange: (id: string, severity: Severity) => void;
  onDelete: (id: string) => void;
  onBlock: (email: string) => void;
  onUnblock: (email: string) => void;
  blockedEmails: Set<string>;
  blockLoading: string | null;
  actionLoading: string | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const busy = actionLoading === report.id;
  const sev = report.severity as Severity | undefined;
  const sevStyle = sev ? SEVERITY_STYLE[sev] : null;
  const isBlocked = blockedEmails.has(report.contactEmail.toLowerCase());
  const blockBusy = blockLoading === report.contactEmail;

  return (
    <>
      <tr
        style={{ cursor: 'pointer', background: expanded ? '#f8fafc' : undefined }}
        onClick={() => setExpanded(e => !e)}
      >
        <td data-label="Title">
          <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{report.title || report.description?.slice(0, 50)}</div>
          <div className="meta">{formatDate(report.createdAt)}</div>
        </td>
        <td data-label="Type">
          <span className="badge">{report.issueType}</span>
        </td>

        {/* Severity — admin sets this, reporter never sees it */}
        <td data-label="Severity" onClick={e => e.stopPropagation()}>
          <select
            value={sev ?? ''}
            onChange={e => {
              const val = e.target.value;
              // Guard: ignore the placeholder option
              if (!val) return;
              onSeverityChange(report.id, val as Severity);
            }}
            style={{
              border: `1.5px solid ${sevStyle ? sevStyle.color : 'var(--border)'}`,
              borderRadius: '6px',
              padding: '4px 8px',
              fontSize: '0.8rem',
              fontWeight: 600,
              color: sevStyle ? sevStyle.color : 'var(--text-muted)',
              background: sevStyle ? sevStyle.bg : 'white',
              cursor: 'pointer',
              outline: 'none',
              minWidth: '100px',
            }}
          >
            <option value="">— Triage —</option>
            {SEVERITIES.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </td>

        <td data-label="Reporter">
          <div style={{ fontSize: '0.875rem' }}>{report.contactName}</div>
          <div className="meta" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {report.contactEmail}
            {isBlocked && (
              <span style={{ fontSize: '0.7rem', background: '#fee2e2', color: '#991b1b', borderRadius: '4px', padding: '1px 5px', fontWeight: 600 }}>
                Blocked
              </span>
            )}
          </div>
        </td>
        <td data-label="Date" className="meta">
          <div>{formatDate(report.createdAt)}</div>
          {report.approvedAt && <div style={{ color: '#16a34a' }}>✅ {formatDate(report.approvedAt)}</div>}
        </td>

        {/* Status — clickable dropdown: New / Approved / Not Approved / Resolved */}
        <td data-label="Status" onClick={e => e.stopPropagation()}>
          <select
            value={report.status}
            disabled={busy}
            onChange={e => onStatusChange(report.id, e.target.value as 'NEW' | 'APPROVED' | 'RESOLVED' | 'REJECTED')}
            className={`status-select ${
              report.status === 'NEW'      ? 'status-new' :
              report.status === 'APPROVED' ? 'status-approved' :
              report.status === 'REJECTED' ? 'status-rejected' : 'status-resolved'
            }`}
          >
            <option value="NEW">New</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Not Approved</option>
            <option value="RESOLVED">Resolved</option>
          </select>
        </td>

      </tr>

      {/* Expanded detail panel */}
      {expanded && (
        <tr className="detail-row">
          <td colSpan={6} style={{ padding: 0, borderBottom: '2px solid var(--border)' }}>
            <div className="detail-panel">
              <div className="detail-block">
                <strong>Description</strong>
                <p>{report.description}</p>
              </div>

              <div className="detail-block">
                <strong>Impact</strong>
                <p>{report.impact}</p>
              </div>

              <div className="detail-block">
                <strong>Steps to Reproduce</strong>
                <pre className="steps-block">{report.stepsToReproduce}</pre>
              </div>

              {report.proofOfConcept && (
                <div className="detail-block">
                  <strong>Proof of Concept</strong>
                  <pre className="code-block">{report.proofOfConcept}</pre>
                </div>
              )}

              <AttachmentPreview url={report.attachmentUrl} />
            </div>

            {/* Action footer — block user on the left, delete report on the right */}
            <div style={{ padding: '10px 24px 14px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className="meta">{report.contactEmail}</span>
                {isBlocked ? (
                  <button
                    className="btn btn-sm"
                    disabled={blockBusy}
                    onClick={() => onUnblock(report.contactEmail)}
                    style={{ background: 'none', border: '1.5px solid #86efac', color: '#16a34a', borderRadius: '6px' }}
                  >
                    {blockBusy ? 'Unblocking...' : 'Unblock user'}
                  </button>
                ) : (
                  <button
                    className="btn btn-sm"
                    disabled={blockBusy}
                    onClick={() => onBlock(report.contactEmail)}
                    style={{ background: 'none', border: '1.5px solid #fca5a5', color: '#dc2626', borderRadius: '6px' }}
                  >
                    {blockBusy ? 'Blocking...' : 'Block user'}
                  </button>
                )}
              </div>

              <button
                className="btn btn-delete btn-sm"
                disabled={busy}
                onClick={() => onDelete(report.id)}
              >
                Delete report
              </button>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export function AdminDashboardPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // Which report ID has a pending server request — disables its status dropdown while in-flight
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Undo-delete state: report is removed from UI immediately, API call fires after 5s
  const [undoToast, setUndoToast] = useState<{ report: Report; secondsLeft: number } | null>(null);
  const undoTimerRef     = useRef<ReturnType<typeof setTimeout>  | null>(null); // fires the actual delete
  const undoCountdownRef = useRef<ReturnType<typeof setInterval> | null>(null); // ticks the countdown display

  const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([]);
  // Which email has a pending block/unblock request
  const [blockLoading, setBlockLoading] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'reports' | 'blocked'>('reports');

  useEffect(() => {
    // Load reports and blocked users in parallel
    Promise.all([apiClient.getReports(), apiClient.getBlockedUsers()])
      .then(([fetchedReports, fetchedBlocked]) => {
        setReports(fetchedReports);
        setBlockedUsers(fetchedBlocked);
      })
      .catch(() => setError('Failed to load data. Is the server running?'))
      .finally(() => setLoading(false));
  }, []);

  const handleStatusChange = async (id: string, status: 'NEW' | 'APPROVED' | 'RESOLVED' | 'REJECTED') => {
    setActionLoading(id);
    try {
      const updated = await apiClient.setStatus(id, status);
      setReports(prev => prev.map(r => r.id === id ? updated : r));
    } catch { alert('Failed to update status'); }
    finally { setActionLoading(null); }
  };

  const handleSeverityChange = async (id: string, severity: Severity) => {
    try {
      const updated = await apiClient.setSeverity(id, severity);
      setReports(prev => prev.map(r => r.id === id ? updated : r));
    } catch { alert('Failed to update severity'); }
  };

  // Cancel any in-progress undo — called before starting a new delete or when undo is clicked
  const clearUndo = () => {
    if (undoTimerRef.current)     clearTimeout(undoTimerRef.current);
    if (undoCountdownRef.current) clearInterval(undoCountdownRef.current);
  };

  const handleDelete = (id: string) => {
    const report = reports.find(r => r.id === id);
    if (!report) return;

    // Remove from UI immediately
    setReports(prev => prev.filter(r => r.id !== id));

    // Clear any existing undo toast first
    clearUndo();
    if (undoToast) {
      // Previous pending delete — commit it to server now before starting a new one
      apiClient.deleteReport(undoToast.report.id).catch(() => {});
    }

    setUndoToast({ report, secondsLeft: 5 });

    // Countdown display
    undoCountdownRef.current = setInterval(() => {
      setUndoToast(prev => prev ? { ...prev, secondsLeft: prev.secondsLeft - 1 } : null);
    }, 1000);

    // After 5s — commit the delete to the server
    undoTimerRef.current = setTimeout(async () => {
      clearInterval(undoCountdownRef.current!);
      setUndoToast(null);
      try { await apiClient.deleteReport(id); }
      catch { alert('Failed to delete report'); }
    }, 5000);
  };

  const handleUndo = () => {
    if (!undoToast) return;
    clearUndo();
    // Put the report back
    setReports(prev => [undoToast.report, ...prev].sort((a, b) => b.createdAt - a.createdAt));
    setUndoToast(null);
  };

  const handleBlock = async (email: string) => {
    const reason = window.prompt(`Reason for blocking ${email} (optional):`);
    // prompt returns null when user presses Cancel — abort
    if (reason === null) return;
    setBlockLoading(email);
    try {
      await apiClient.blockUser(email, reason);
      const updated = await apiClient.getBlockedUsers();
      setBlockedUsers(updated);
    } catch { alert('Failed to block user'); }
    finally { setBlockLoading(null); }
  };

  const handleUnblock = async (email: string) => {
    setBlockLoading(email);
    try {
      await apiClient.unblockUser(email);
      setBlockedUsers(prev => prev.filter(u => u.email.toLowerCase() !== email.toLowerCase()));
    } catch { alert('Failed to unblock user'); }
    finally { setBlockLoading(null); }
  };

  if (loading) return (
    <div className="page-dashboard">
      <div className="state-box"><div className="spinner" /><p>Loading reports...</p></div>
    </div>
  );

  if (error) return (
    <div className="page-dashboard">
      <h1 style={{ marginBottom: '16px' }}>Reports Dashboard</h1>
      <p className="error-message">{error}</p>
    </div>
  );

  // Compute summary counts for the stats row — fast enough without memoization at this scale
  const total     = reports.length;
  const newCount  = reports.filter(r => r.status === 'NEW').length;
  const approved  = reports.filter(r => r.status === 'APPROVED').length;
  const resolved  = reports.filter(r => r.status === 'RESOLVED').length;
  const critical  = reports.filter(r => r.severity === 'Critical').length;
  const high      = reports.filter(r => r.severity === 'High').length;
  const untriaged = reports.filter(r => !r.severity).length;

  const stats = [
    { label: 'Total',       value: total,     color: '#6b7280' },
    { label: 'New',         value: newCount,  color: '#3b82f6' },
    { label: 'Approved',    value: approved,  color: '#f59e0b' },
    { label: 'Resolved',    value: resolved,  color: '#22c55e' },
    { label: '🔴 Critical', value: critical,  color: '#dc2626' },
    { label: '🟠 High',     value: high,      color: '#ea580c' },
    { label: 'Untriaged',   value: untriaged, color: '#94a3b8' },
  ];

  // Pre-compute as a Set so ReportRow lookups are O(1)
  const blockedEmailSet = new Set(blockedUsers.map(u => u.email.toLowerCase()));

  return (
    <div className="page-dashboard">

      {/* Header */}
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Reports Dashboard</h1>
        <p className="meta" style={{ marginTop: '4px' }}>
          {total} report{total !== 1 ? 's' : ''} · {untriaged} untriaged
        </p>
      </div>

      {/* Stats row */}
      <div className="stats-row">
        {stats.map(s => (
          <div key={s.label} className="stat-card">
            <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="table-card">
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border)' }}>
          {(['reports', 'blocked'] as const).map(t => (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              style={{
                padding: '12px 20px',
                fontWeight: 600,
                fontSize: '0.875rem',
                background: 'none',
                border: 'none',
                borderBottom: activeTab === t ? '2px solid var(--primary)' : '2px solid transparent',
                color: activeTab === t ? 'var(--primary)' : 'var(--text-muted)',
                cursor: 'pointer',
                transition: 'color 0.15s',
                marginBottom: '-1px',
              }}
            >
              {t === 'reports'
                ? `All Reports ${total > 0 ? `(${total})` : ''}`
                : `Blocked Users ${blockedUsers.length > 0 ? `(${blockedUsers.length})` : ''}`}
            </button>
          ))}
        </div>

        {/* Reports tab */}
        {activeTab === 'reports' && (
          reports.length === 0 ? (
            <div className="state-box"><p>No reports yet.</p></div>
          ) : (
            <>
              <div className="table-card-header" style={{ borderTop: 'none' }}>
                <span className="meta">Click a row to expand the full write-up</span>
              </div>
              <div className="reports-table-wrapper" style={{ margin: 0 }}>
                <table className="reports-table">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Type</th>
                      <th>Severity <span style={{ fontWeight: 400, textTransform: 'none', fontSize: '0.72rem' }}>(admin sets)</span></th>
                      <th>Reporter</th>
                      <th>Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map(report => (
                      <ReportRow
                        key={report.id}
                        report={report}
                        onStatusChange={handleStatusChange}
                        onSeverityChange={handleSeverityChange}
                        onDelete={handleDelete}
                        onBlock={handleBlock}
                        onUnblock={handleUnblock}
                        blockedEmails={blockedEmailSet}
                        blockLoading={blockLoading}
                        actionLoading={actionLoading}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )
        )}

        {/* Blocked Users tab */}
        {activeTab === 'blocked' && (
          blockedUsers.length === 0 ? (
            <div className="state-box" style={{ padding: '32px' }}>
              <p>No blocked users.</p>
            </div>
          ) : (
            <div className="reports-table-wrapper" style={{ margin: 0 }}>
              <table className="reports-table">
                <thead>
                  <tr>
                    <th>Email</th>
                    <th>Reason</th>
                    <th style={{ width: '120px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {blockedUsers.map(u => (
                    <tr key={u.email}>
                      <td style={{ fontWeight: 500 }}>{u.email}</td>
                      <td className="meta">{u.reason || '—'}</td>
                      <td>
                        <button
                          className="btn btn-sm"
                          disabled={blockLoading === u.email}
                          onClick={() => handleUnblock(u.email)}
                          style={{ background: 'none', border: '1.5px solid #86efac', color: '#16a34a', borderRadius: '6px' }}
                        >
                          {blockLoading === u.email ? 'Unblocking...' : 'Unblock'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>

      {/* Undo toast */}
      {undoToast && (
        <div style={{
          position: 'fixed', bottom: '24px', left: '50%', transform: 'translateX(-50%)',
          background: '#1e293b', color: 'white',
          padding: '12px 20px', borderRadius: '10px',
          display: 'flex', alignItems: 'center', gap: '16px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.25)',
          fontSize: '0.9rem', zIndex: 1000,
          animation: 'slideUp 0.2s ease',
        }}>
          <span>Report deleted</span>
          <button
            onClick={handleUndo}
            style={{
              background: 'none', border: '1.5px solid rgba(255,255,255,0.4)',
              color: 'white', borderRadius: '6px',
              padding: '4px 12px', cursor: 'pointer',
              fontSize: '0.85rem', fontWeight: 600,
            }}
          >
            Undo ({undoToast.secondsLeft}s)
          </button>
        </div>
      )}
    </div>
  );
}
