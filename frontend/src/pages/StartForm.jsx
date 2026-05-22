import { useState } from 'react'
import { Btn, Spinner } from '../components/UI.jsx'
import { startBook } from '../utils/api.js'

export function StartForm({ onStarted, onLibrary }) {
  const [title, setTitle]   = useState('')
  const [notes, setNotes]   = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError]   = useState('')

  async function handleSubmit() {
    if (!title.trim()) { setError('Book title is required.'); return }
    if (!notes.trim()) { setError('Outline notes are required before the pipeline can begin.'); return }
    setError('')
    setLoading(true)
    try {
      const data = await startBook({ title: title.trim(), notes_on_outline_before: notes.trim() })
      onStarted(data.book_id, title.trim())
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--paper)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Top rule */}
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, height: 4, background: 'var(--ink)' }} />

      {/* Library button — top right */}
      <button
        onClick={onLibrary}
        style={{
          position: 'fixed', top: 16, right: 24, zIndex: 10,
          background: 'none', border: '1.5px solid var(--border)',
          borderRadius: 2, padding: '7px 16px', cursor: 'pointer',
          fontFamily: 'var(--ff-mono)', fontSize: 10,
          letterSpacing: 1.2, textTransform: 'uppercase',
          color: 'var(--muted)', transition: 'all .18s',
          display: 'flex', alignItems: 'center', gap: 6,
        }}
        onMouseEnter={e => {
          e.currentTarget.style.borderColor = 'var(--gold)'
          e.currentTarget.style.color = 'var(--gold)'
        }}
        onMouseLeave={e => {
          e.currentTarget.style.borderColor = 'var(--border)'
          e.currentTarget.style.color = 'var(--muted)'
        }}
      >
        <span>❧</span> Library
      </button>

      {/* Background texture lines */}
      {Array.from({ length: 12 }).map((_, i) => (
        <div key={i} style={{
          position: 'fixed',
          left: 0, right: 0,
          top: `${8 + i * 8}%`,
          height: 1,
          background: 'var(--border)',
          opacity: .25,
          pointerEvents: 'none',
        }} />
      ))}

      <div style={{ width: '100%', maxWidth: 560, position: 'relative', zIndex: 1 }}>

        {/* Masthead */}
        <div className="fade-up" style={{ textAlign: 'center', marginBottom: 44 }}>
          <div style={{
            display: 'inline-block',
            fontFamily: 'var(--ff-mono)', fontSize: 9,
            letterSpacing: 4, color: 'var(--gold)',
            textTransform: 'uppercase', marginBottom: 20,
            padding: '4px 14px',
            border: '1px solid var(--gold)',
            borderRadius: 2,
          }}>
            AI Book Generation System
          </div>

          <h1 style={{
            fontFamily: 'var(--ff-head)',
            fontSize: 'clamp(40px, 8vw, 64px)',
            fontWeight: 900,
            lineHeight: 1.05,
            letterSpacing: -1,
            marginBottom: 6,
          }}>
            Bookwright
          </h1>
          <p style={{
            fontFamily: 'var(--ff-head)',
            fontSize: 18,
            fontStyle: 'italic',
            color: 'var(--muted)',
            marginBottom: 24,
          }}>
            From idea to full manuscript, with you in control.
          </p>
          <div style={{ width: 48, height: 3, background: 'var(--ink)', margin: '0 auto' }} />
        </div>

        {/* Card */}
        <div
          className="fade-up"
          style={{
            background: 'var(--white)',
            border: '1.5px solid var(--border)',
            borderRadius: 4,
            padding: '36px 40px',
            boxShadow: 'var(--shadow-lg)',
            animationDelay: '.1s',
          }}
        >
          {/* Title field */}
          <div style={{ marginBottom: 22 }}>
            <label style={{
              display: 'block', fontFamily: 'var(--ff-mono)', fontSize: 10,
              letterSpacing: 1.5, color: 'var(--muted)',
              textTransform: 'uppercase', marginBottom: 8,
            }}>
              Book Title *
            </label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !loading && handleSubmit()}
              placeholder="e.g. The Art of Deep Work"
              style={{ width: '100%', padding: '12px 14px', fontSize: 15 }}
              autoFocus
            />
          </div>

          {/* Notes field */}
          <div style={{ marginBottom: 28 }}>
            <label style={{
              display: 'block', fontFamily: 'var(--ff-mono)', fontSize: 10,
              letterSpacing: 1.5, color: 'var(--muted)',
              textTransform: 'uppercase', marginBottom: 8,
            }}>
              Outline Notes *
            </label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Describe the intended audience, tone, themes to cover, and anything the outline must include…"
              rows={5}
              style={{ width: '100%', padding: '12px 14px', fontSize: 13, resize: 'vertical', lineHeight: 1.75 }}
            />
            <div style={{
              fontFamily: 'var(--ff-mono)', fontSize: 10,
              color: 'var(--border)', marginTop: 6, letterSpacing: .5,
            }}>
              These notes guide the AI when generating the outline. More detail = better results.
            </div>
          </div>

          {/* Error */}
          {error && (
            <div style={{
              background: 'var(--red-bg)', border: '1px solid var(--red-bd)',
              borderRadius: 3, padding: '10px 14px', marginBottom: 20,
              fontFamily: 'var(--ff-mono)', fontSize: 11, color: 'var(--rust)',
            }}>
              ✗ {error}
            </div>
          )}

          <Btn variant="primary" onClick={handleSubmit} disabled={loading} fullWidth
               style={{ padding: '14px', fontSize: 12 }}>
            {loading ? <><Spinner /> Starting Pipeline…</> : 'Generate Book →'}
          </Btn>
        </div>

        {/* Footer note */}
        <div
          className="fade-up"
          style={{
            textAlign: 'center', marginTop: 20,
            fontFamily: 'var(--ff-mono)', fontSize: 10,
            color: 'var(--muted)', letterSpacing: .8,
            animationDelay: '.2s',
          }}
        >
          Pipeline runs in background · Review each stage before it proceeds
        </div>
      </div>
    </div>
  )
}
