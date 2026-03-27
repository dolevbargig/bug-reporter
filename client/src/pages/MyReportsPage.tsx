import { useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Report } from '../types/Report';
import { AttachmentPreview } from '../components/AttachmentPreview';

function formatDate(ts: number) {
  return new Date(ts).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

function StatusBadge({ status }: { status: Report['status'] }) {
  const statusClass = {
    NEW:      'status-new',
    APPROVED: 'status-approved',
    RESOLVED: 'status-resolved',
    REJECTED: 'status-rejected',
  }[status];
  return <span className={`status-badge ${statusClass}`}>{status === 'REJECTED' ? 'Not Approved' : status}</span>;
}

function ReportCard({ report }: { report: Report }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      style={{
        background: 'var(--card-bg)',
        border: '1px solid var(--border)',
        borderRadius: '8px',
        overflow: 'hidden',
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
      }}
    >
      {/* Card header — always visible */}
      <div
        style={{ padding: '16px 20px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}
        onClick={() => setExpanded(e => !e)}
      >
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px', flexWrap: 'wrap' }}>
            <span className="badge">{report.issueType}</span>
            <StatusBadge status={report.status} />
          </div>
          <div style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: '4px' }}>
            {report.title || report.description.slice(0, 60) + '...'}
          </div>
          <div className="meta">{formatDate(report.createdAt)}</div>
        </div>
        <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginLeft: '12px', flexShrink: 0 }}>
          {expanded ? '▲ Hide' : '▼ Details'}
        </span>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div style={{ borderTop: '1px solid var(--border)', padding: '16px 20px', background: '#f8fafc' }}>
          <div style={{ display: 'grid', gap: '14px' }}>
            <div>
              <strong className="meta" style={{ textTransform: 'uppercase', fontSize: '0.72rem', letterSpacing: '0.05em' }}>
                Description
              </strong>
              <p style={{ marginTop: '4px', fontSize: '0.875rem', lineHeight: 1.6 }}>{report.description}</p>
            </div>

            {report.stepsToReproduce && (
              <div>
                <strong className="meta" style={{ textTransform: 'uppercase', fontSize: '0.72rem', letterSpacing: '0.05em' }}>
                  Steps to Reproduce
                </strong>
                <pre style={{
                  marginTop: '4px', fontSize: '0.8rem', whiteSpace: 'pre-wrap',
                  fontFamily: 'inherit', lineHeight: 1.6,
                  background: 'white', border: '1px solid var(--border)',
                  borderRadius: '4px', padding: '8px',
                }}>
                  {report.stepsToReproduce}
                </pre>
              </div>
            )}

            {report.impact && (
              <div>
                <strong className="meta" style={{ textTransform: 'uppercase', fontSize: '0.72rem', letterSpacing: '0.05em' }}>
                  Impact
                </strong>
                <p style={{ marginTop: '4px', fontSize: '0.875rem', lineHeight: 1.6 }}>{report.impact}</p>
              </div>
            )}

            <AttachmentPreview url={report.attachmentUrl} />

            {report.approvedAt && (
              <div className="meta">
                ✅ Approved on {formatDate(report.approvedAt)}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function MyReportsPage() {
  const { user } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user?.email) return;
    // Uses a dedicated endpoint — server returns only this user's reports
    apiClient.getMyReports(user.email)
      .then(setReports)
      .catch(() => setError('Could not load your reports. Please try again.'))
      .finally(() => setLoading(false));
  }, [user?.email]);

  if (loading) return (
    <div className="page">
      <div className="state-box"><div className="spinner" /><p>Loading your reports...</p></div>
    </div>
  );

  if (error) return (
    <div className="page">
      <h1>My Reports</h1>
      <p className="error-message">{error}</p>
    </div>
  );

  return (
    <div className="page">
      <h1>My Reports</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '24px', fontSize: '0.9rem' }}>
        All bug reports you've submitted. Click a report to see the full details.
      </p>

      {reports.length === 0 ? (
        <div className="state-box">
          <p style={{ fontSize: '1.5rem', marginBottom: '8px' }}>📭</p>
          <p>You haven't submitted any reports yet.</p>
          <a href="/report" className="btn btn-primary" style={{ display: 'inline-block', marginTop: '12px', textDecoration: 'none' }}>
            Submit your first report
          </a>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {reports.map(report => (
            <ReportCard key={report.id} report={report} />
          ))}
        </div>
      )}
    </div>
  );
}
