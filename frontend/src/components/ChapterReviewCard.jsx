import { useState } from 'react'
import { Btn, Tag, Spinner } from './UI.jsx'
import { approveChapter } from '../utils/api.js'

export function ChapterReviewCard({ chapter, bookId, onApproved }) {
  const [notes, setNotes]     = useState('')
  const [mode, setMode]       = useState('idle')
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const [expanded, setExpanded] = useState(false)

  async function submit(withNotes) {
    setLoading(true)
    setError('')
    try {
      await approveChapter(bookId, {
        chapterId: chapter.id,
        status: withNotes ? 'yes' : 'no_notes_needed',
        notes:  withNotes ? notes.trim() : undefined,
      })
      if (!withNotes) {
        onApproved(chapter.id)
      } else {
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
        border: '1.5px solid var(--border)',
        borderRadius: 4,
        background: 'var(--cream)',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div style={{
        padding: '14px 20px',
        borderBottom: '1px solid var(--border)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
      }}>
        <div style={{ flex: 1 }}>
          <div style={{
            fontFamily: 'var(--ff-mono)', fontSize: 9,
            letterSpacing: 2, color: 'var(--muted)',
            textTransform: 'uppercase', marginBottom: 4,
          }}>
            Chapter {chapter.chapter_number}
          </div>
          <div style={{
            fontFamily: 'var(--ff-head)', fontSize: 17,
            fontWeight: 700, lineHeight: 1.25,
          }}>
            {chapter.chapter_title}
          </div>
        </div>
        <Tag color="gold">Review Needed</Tag>
      </div>

      {/* Preview / Expanded content */}
      <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)' }}>
        <div style={{
          fontFamily: 'var(--ff-body)', fontSize: 13,
          color: 'var(--muted)', lineHeight: 1.75,
          maxHeight: expanded ? 400 : 90,
          overflowY: expanded ? 'auto' : 'hidden',
          borderLeft: '3px solid var(--gold)',
          paddingLeft: 14,
          transition: 'max-height .3s ease',
          position: 'relative',
        }}>
          {chapter.chapter_content}
          {!expanded && (
            <div style={{
              position: 'absolute', bottom: 0, left: 0, right: 0, height: 40,
              background: 'linear-gradient(transparent, var(--cream))',
            }} />
          )}
        </div>
        <button
          onClick={() => setExpanded(e => !e)}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            fontFamily: 'var(--ff-mono)', fontSize: 10,
            color: 'var(--gold)', letterSpacing: 1,
            textTransform: 'uppercase', marginTop: 8, padding: 0,
          }}
        >
          {expanded ? '↑ Collapse' : '↓ Read More'}
        </button>
      </div>

      {/* Notes input */}
      {mode === 'noting' && (
        <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)' }}>
          <label style={{
            display: 'block', fontFamily: 'var(--ff-mono)', fontSize: 10,
            letterSpacing: 1.5, color: 'var(--muted)',
            textTransform: 'uppercase', marginBottom: 8,
          }}>
            Revision Notes for Chapter {chapter.chapter_number}
          </label>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="What needs to change in this chapter?"
            rows={3}
            style={{ width: '100%', padding: '10px 12px', fontSize: 13, resize: 'vertical' }}
          />
        </div>
      )}

      {/* Actions */}
      <div style={{
        padding: '12px 20px',
        display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center',
      }}>
        <Btn variant="gold" onClick={() => submit(false)} disabled={loading}>
          {loading && mode === 'idle' && <Spinner />}
          Approve
        </Btn>

        {mode === 'idle' ? (
          <Btn variant="ghost" onClick={() => setMode('noting')} disabled={loading}>
            Revise
          </Btn>
        ) : (
          <>
            <Btn
              variant="primary"
              onClick={() => submit(true)}
              disabled={loading || !notes.trim()}
            >
              {loading && <Spinner />}
              Submit Notes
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
          <span style={{ fontFamily: 'var(--ff-mono)', fontSize: 11, color: 'var(--rust)' }}>
            ✗ {error}
          </span>
        )}
      </div>
    </div>
  )
}
