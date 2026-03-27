import { useState, FormEvent } from 'react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { CreateReportPayload, IssueType } from '../types/Report';
import { MarkdownEditor } from '../components/MarkdownEditor';
import { CustomSelect } from '../components/CustomSelect';

const ISSUE_TYPES: IssueType[] = ['Bug', 'Feature Request', 'Improvement', 'Documentation', 'Other'];

// BEFORE: validateField created 10,000 items × 100 sort/filter/map iterations on every keystroke — O(n²)
// AFTER:  direct string check — O(1). Typing is instant.
function validate(value: string, min = 10): string {
  if (!value.trim()) return 'This field is required';
  if (value.trim().length < min) return `Must be at least ${min} characters`;
  return '';
}

function validateEmail(value: string): string {
  if (!value.trim()) return 'Email is required';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Please enter a valid email';
  return '';
}

const STEPS_TEMPLATE = `Users: [e.g. UserA, UserB where UserA is logged in]

Environment: [e.g. production, staging]

Browser: [e.g. Chrome 120, Firefox 121, or n/a]

OS: [e.g. macOS 14, Windows 11, or n/a]

Steps:
1.
2.
3.
4.
5. `;

const STEPS = [
  { label: "What's the bug?",   short: 'Problem'  },
  { label: 'How to reproduce?', short: 'Reproduce' },
  { label: 'Impact & Proof',    short: 'Impact'    },
  { label: 'Finish',            short: 'Finish'    },
];

export function ReportPage() {
  const { user } = useAuth();
  const [step, setStep] = useState(0); // 0-indexed

  // Fields
  const [issueType, setIssueType]       = useState<IssueType | ''>('');
  const [title, setTitle]               = useState('');
  const [description, setDescription]   = useState('');
  const [stepsToReproduce, setSteps]    = useState('');
  const [impact, setImpact]             = useState('');
  const [poc, setPoc]                   = useState('');
  const [contactName, setName]          = useState('');
  const [attachment, setAttachment]     = useState<File | null>(null);
  const [termsAccepted, setTerms]       = useState(false);
  const [fileInputKey, setFileInputKey] = useState(0);

  // UI state
  const [touched, setTouched]     = useState(false); // show errors only after Next is pressed
  const [loading, setLoading]     = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState('');

  // Maps each wizard step to its validation rules. Empty string = valid, any text = error message.
  // currentHasErrors uses .some(Boolean) — empty strings are falsy, so only real messages return true.
  const stepErrors: Record<number, Record<string, string>> = {
    0: {
      issueType:   !issueType ? 'Please select an issue type' : '',
      title:       !title.trim() ? 'Title is required' : title.trim().length < 5 ? 'Too short (min 5 chars)' : '',
      description: validate(description),
    },
    1: {
      stepsToReproduce: validate(stepsToReproduce),
    },
    2: {
      impact:     validate(impact),
      attachment: attachment && attachment.size > 5 * 1024 * 1024 ? 'File must be under 5MB' : '',
    },
    3: {
      contactName: !contactName.trim() ? 'Name is required' : '',
      terms:       !termsAccepted ? 'You must agree to responsible disclosure' : '',
    },
  };

  const currentErrors = stepErrors[step];
  const currentHasErrors = Object.values(currentErrors).some(Boolean);

  const err = (field: string) =>
    touched && currentErrors[field]
      ? <span className="field-error">{currentErrors[field]}</span>
      : null;

  const handleNext = () => {
    setTouched(true);
    if (currentHasErrors) return;
    setTouched(false);
    setStep(s => s + 1);
  };

  const handleBack = () => {
    setTouched(false);
    setStep(s => s - 1);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (currentHasErrors) return;

    setLoading(true);
    setServerError('');
    try {
      const payload: CreateReportPayload = {
        issueType: issueType as IssueType,
        title, description, stepsToReproduce,
        impact, proofOfConcept: poc || undefined,
        contactName,
        contactEmail: user?.email ?? '',   // comes from login — no need to ask again
      };
      await apiClient.createReport(payload, attachment ?? undefined);
      setSubmitted(true);
    } catch {
      setServerError('Failed to submit. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setStep(0); setIssueType(''); setTitle(''); setDescription(''); setSteps('');
    setImpact(''); setPoc(''); setName('');
    setAttachment(null); setTerms(false);
    setFileInputKey(k => k + 1);
    setTouched(false); setSubmitted(false); setServerError('');
  };

  // ── Success screen ──
  if (submitted) {
    return (
      <div className="wizard">
        <div className="wizard-success">
          <div className="success-icon">✅</div>
          <h2>Report submitted!</h2>
          <p>Your report has been received and will be reviewed by our team.</p>
          <button className="btn btn-primary" onClick={handleReset}>
            Submit another report
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="wizard">
      <h1 style={{ marginBottom: '8px' }}>Report a Bug</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '28px', fontSize: '0.9rem' }}>
        Help us improve by describing the issue clearly. Takes about 3 minutes.
      </p>

      {/* Progress indicator */}
      <div className="wizard-progress">
        {STEPS.map((s, i) => (
          <div
            key={i}
            className={`wizard-step-dot ${i < step ? 'done' : i === step ? 'active' : ''}`}
          >
            <div className="wizard-dot-circle">
              {i < step ? '✓' : i + 1}
            </div>
            <span className="wizard-dot-label">{s.short}</span>
          </div>
        ))}
      </div>

      {/* Step card */}
      <div className="wizard-card">
        <h2>{STEPS[step].label}</h2>

        <form onSubmit={handleSubmit}>

          {/* ── Step 0: What's the bug? ── */}
          {step === 0 && (
            <>
              <p className="wizard-subtitle">
                Give your report a clear title, then describe what you found.
              </p>

              <div className="form-group">
                <label htmlFor="issueType">Issue Type <span className="required">*</span></label>
                <CustomSelect
                  id="issueType"
                  value={issueType}
                  onChange={val => setIssueType(val as IssueType)}
                  options={ISSUE_TYPES}
                  placeholder="— Select type —"
                />
                {err('issueType')}
              </div>

              <div className="form-group">
                <label htmlFor="title" style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Title <span className="required">*</span></span>
                  <span style={{ fontWeight: 400, fontSize: '0.8rem', color: title.length > 90 ? 'var(--danger)' : 'var(--text-muted)' }}>
                    {title.length}/100
                  </span>
                </label>
                <input
                  id="title"
                  type="text"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. Login page crashes when password contains emoji"
                  maxLength={100}
                  autoFocus
                />
                {err('title')}
              </div>

              <div className="form-group">
                <label htmlFor="description">
                  Description <span className="required">*</span>
                </label>
                <MarkdownEditor
                  id="description"
                  value={description}
                  onChange={setDescription}
                  placeholder="What did you find? What's the unexpected behavior?"
                  rows={7}
                />
                {err('description')}
              </div>
            </>
          )}

          {/* ── Step 1: How to reproduce? ── */}
          {step === 1 && (
            <>
              <p className="wizard-subtitle">
                Walk us through exactly how to trigger the issue. Be as specific as possible —
                a good reproduction is half the fix.
              </p>
              <div className="form-group">
                <label htmlFor="stepsToReproduce">
                  Steps to Reproduce <span className="required">*</span>
                </label>
                <MarkdownEditor
                  id="stepsToReproduce"
                  value={stepsToReproduce}
                  onChange={setSteps}
                  placeholder="Reproduction steps*"
                  rows={10}
                  defaultTemplate={STEPS_TEMPLATE}
                />
                {err('stepsToReproduce')}
              </div>
            </>
          )}

          {/* ── Step 2: Impact & Proof ── */}
          {step === 2 && (
            <>
              <p className="wizard-subtitle">
                What can go wrong because of this bug? Attach any evidence — screenshots, recordings, or a PoC.
              </p>
              <div className="form-group">
                <label htmlFor="impact">
                  Impact <span className="required">*</span>
                </label>
                <MarkdownEditor
                  id="impact"
                  value={impact}
                  onChange={setImpact}
                  placeholder="What's the real-world consequence? Who is affected and how?"
                  rows={5}
                />
                {err('impact')}
              </div>

              <div className="form-group">
                <label htmlFor="poc">
                  Proof of Concept <span className="optional">(optional)</span>
                </label>
                <MarkdownEditor
                  id="poc"
                  value={poc}
                  onChange={setPoc}
                  placeholder="Paste a payload, script, curl command, or any technical details..."
                  rows={4}
                />
              </div>

              <div className="form-group">
                <label>Attachment <span className="optional">(optional)</span></label>
                <label className="file-upload-label">
                  <input
                    key={fileInputKey}
                    type="file"
                    accept=".png,.jpg,.jpeg,.pdf,.mp4,.mov"
                    onChange={e => setAttachment(e.target.files?.[0] ?? null)}
                  />
                  📎 Choose file
                </label>
                {attachment && (
                  <p className="file-selected">
                    ✅ {attachment.name} ({(attachment.size / 1024).toFixed(1)} KB)
                    <button
                      type="button"
                      onClick={() => { setAttachment(null); setFileInputKey(k => k + 1); }}
                      style={{ marginLeft: '8px', background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: '0.8rem' }}
                    >
                      ✕ Remove
                    </button>
                  </p>
                )}
                <small className="form-hint">PNG, JPG, PDF, MP4 — max 5MB</small>
                {err('attachment')}
              </div>
            </>
          )}

          {/* ── Step 3: Finish ── */}
          {step === 3 && (
            <>
              <p className="wizard-subtitle">
                Almost done. Tell us your name so we can credit you — your email is already set from login.
              </p>

              <div className="form-group">
                <label htmlFor="contactName">Name <span className="required">*</span></label>
                <input
                  id="contactName"
                  type="text"
                  value={contactName}
                  onChange={e => setName(e.target.value)}
                  placeholder="Your name"
                  autoFocus
                />
                {err('contactName')}
              </div>

              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  value={user?.email ?? ''}
                  disabled
                  style={{ background: '#f1f5f9', color: 'var(--text-muted)', cursor: 'not-allowed' }}
                />
                <small className="form-hint">This is your login email — it will be attached to the report automatically.</small>
              </div>

              <label className="terms-row" style={{ marginTop: '8px' }}>
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={e => setTerms(e.target.checked)}
                />
                <span>
                  I commit to responsible disclosure — I will not publicly share details
                  of this vulnerability before it has been resolved.
                </span>
              </label>
              {err('terms')}

              {serverError && (
                <div className="alert alert-error" style={{ marginTop: '12px' }}>{serverError}</div>
              )}
            </>
          )}

          {/* Navigation */}
          <div className="wizard-nav">
            {step > 0
              ? <button type="button" className="btn btn-secondary" onClick={handleBack}>← Back</button>
              : <span />
            }
            {step < STEPS.length - 1
              ? <button type="button" className="btn btn-primary" onClick={handleNext}>Next →</button>
              : <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Submitting...' : 'Submit Report'}
                </button>
            }
          </div>

        </form>
      </div>

      {/* Step counter hint */}
      <p style={{ textAlign: 'center', marginTop: '12px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
        Step {step + 1} of {STEPS.length}
      </p>
    </div>
  );
}
