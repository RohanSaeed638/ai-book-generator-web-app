import { useState } from 'react'
import { Btn, Tag, Spinner } from './UI.jsx'
import { approveOutline } from '../utils/api.js'

export function OutlineReview({ bookId, outline, onApproved }) {
  const [notes, setNotes]     = useState('')
  const [mode, setMode]       = useState('idle')   // idle | noting
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')

  async function submit(withNotes) {
    setLoading(true)
    setError('')
    try {
      await approveOutline(bookId, {
        status: withNotes ? 'yes' : 'no_notes_needed',
        notes:  withNotes ? notes.trim() : undefined,
      })
      if (!withNotes) {
        onApproved()
      } else {
        // pipeline will regenerate — reset UI and wait for next outline_ready
        setMode('idle')
        setNotes('')
      }
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="fade-up"
      style={{
        border: '2px solid var(--gold)',
        borderRadius: 4,
        overflow: 'hidden',
        background: 'var(--gold-bg)',
        marginBottom: 24,
      }}
    >
      {/* Header */}
      <div style={{
        padding: '16px 24px',
        borderBottom: '1.5px solid #e8d898',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        background: 'var(--gold-pale)',
      }}>
        <div>
          <div style={{
            fontFamily: 'var(--ff-mono)', fontSize: 10, color: 'var(--gold)',
            letterSpacing: 2, textTransform: 'uppercase', marginBottom: 4,
          }}>
            Step 1 — Outline Review
          </div>
          <div style={{ fontFamily: 'var(--ff-head)', fontSize: 20, fontWeight: 700 }}>
            Your Book Outline is Ready
          </div>
        </div>
        <Tag color="gold">★ Needs Approval</Tag>
      </div>

      {/* Outline content */}
      <div style={{
        padding: '20px 24px',
        borderBottom: '1px solid #e8d898',
      }}>
        <div style={{
          background: 'var(--cream)',
          borderRadius: 3,
          padding: '16px 20px',
          borderLeft: '4px solid var(--gold)',
          fontFamily: 'var(--ff-mono)',
          fontSize: 12,
          lineHeight: 2,
          maxHeight: 300,
          overflowY: 'auto',
          whiteSpace: 'pre-wrap',
        }}>
          {outline}
        </div>
      </div>

      {/* Notes input */}
      {mode === 'noting' && (
        <div style={{ padding: '16px 24px', borderBottom: '1px solid #e8d898' }}>
          <label style={{
            display: 'block',
            fontFamily: 'var(--ff-mono)', fontSize: 10,
            letterSpacing: 1.5, color: 'var(--muted)',
            textTransform: 'uppercase', marginBottom: 8,
          }}>
            Revision Notes
          </label>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="What should be changed? Be specific — e.g. 'Add a chapter on neural networks before chapter 4, make tone more conversational'"
            rows={4}
            style={{ width: '100%', padding: '12px 14px', fontSize: 13, resize: 'vertical', lineHeight: 1.7 }}
          />
        </div>
      )}

      {/* Actions */}
      <div style={{
        padding: '16px 24px',
        display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center',
      }}>
        <Btn variant="gold" onClick={() => submit(false)} disabled={loading}>
          {loading && mode === 'idle' && <Spinner />}
          Approve Outline
        </Btn>

        {mode === 'idle' ? (
          <Btn variant="outline" onClick={() => setMode('noting')} disabled={loading}>
            Request Changes
          </Btn>
        ) : (
          <>
            <Btn
              variant="primary"
              onClick={() => submit(true)}
              disabled={loading || !notes.trim()}
            >
              {loading && <Spinner />}
              Submit & Regenerate
            </Btn>
            <Btn
              variant="ghost"
              onClick={() => { setMode('idle'); setNotes('') }}
              disabled={loading}
            >
              Cancel
            </Btn>
          </>
        )}

        {error && (
          <span style={{
            fontFamily: 'var(--ff-mono)', fontSize: 11,
            color: 'var(--rust)', marginLeft: 8,
          }}>
            ✗ {error}
          </span>
        )}
      </div>
    </div>
  )
}
