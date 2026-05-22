import { useState, useEffect } from 'react'
import { Btn, Spinner, Tag } from '../components/UI.jsx'
import { fetchBooks } from '../utils/api.js'

export function Library({ onSelect, onNew }) {
  const [books, setBooks]     = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState('')

  useEffect(() => {
    fetchBooks()
      .then(data => { setBooks(data); setLoading(false) })
      .catch(e   => { setError(e.message); setLoading(false) })
  }, [])

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', padding: '48px 28px 80px' }}>

      {/* Header */}
      <div className="fade-up" style={{
        display: 'flex', justifyContent: 'space-between',
        alignItems: 'flex-end', marginBottom: 40,
        borderBottom: '2px solid var(--ink)', paddingBottom: 20,
      }}>
        <div>
          <div style={{
            fontFamily: 'var(--ff-mono)', fontSize: 10,
            letterSpacing: 2, color: 'var(--gold)',
            textTransform: 'uppercase', marginBottom: 6,
          }}>
            Book Library
          </div>
          <h1 style={{ fontFamily: 'var(--ff-head)', fontSize: 36, fontWeight: 900 }}>
            Your Books
          </h1>
        </div>
        <Btn variant="primary" onClick={onNew}>+ New Book</Btn>
      </div>

      {loading && (
        <div style={{ color: 'var(--muted)', fontFamily: 'var(--ff-mono)', fontSize: 13 }}>
          <Spinner /> Loading library…
        </div>
      )}

      {error && (
        <div style={{
          background: 'var(--red-bg)', border: '1px solid var(--red-bd)',
          borderRadius: 3, padding: '12px 16px',
          fontFamily: 'var(--ff-mono)', fontSize: 12, color: 'var(--rust)',
        }}>
          ✗ {error}
        </div>
      )}

      {!loading && books.length === 0 && !error && (
        <div style={{ textAlign: 'center', padding: '80px 0' }}>
          <div style={{
            fontFamily: 'var(--ff-head)', fontSize: 32,
            fontStyle: 'italic', color: 'var(--muted)', marginBottom: 14,
          }}>
            No books yet
          </div>
          <div style={{
            fontFamily: 'var(--ff-body)', fontSize: 14,
            color: 'var(--muted)', marginBottom: 28,
          }}>
            Generate your first book to see it here.
          </div>
          <Btn variant="primary" onClick={onNew}>Start Writing →</Btn>
        </div>
      )}

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
        gap: 20,
      }}>
        {books.map((b, i) => {
          const isComplete = b.final_review_notes_status === 'completed'
          const date = new Date(b.created_at).toLocaleDateString('en-US', {
            year: 'numeric', month: 'short', day: 'numeric',
          })

          return (
            <div
              key={b.id}
              className="fade-up"
              onClick={() => onSelect(b.id)}
              style={{
                border: '1.5px solid var(--border)',
                borderRadius: 4,
                padding: 24,
                cursor: 'pointer',
                background: 'var(--cream)',
                transition: 'all .18s',
                animationDelay: `${i * 0.05}s`,
                position: 'relative',
                overflow: 'hidden',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = 'var(--gold)'
                e.currentTarget.style.transform = 'translateY(-3px)'
                e.currentTarget.style.boxShadow = 'var(--shadow)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = 'var(--border)'
                e.currentTarget.style.transform = 'none'
                e.currentTarget.style.boxShadow = 'none'
              }}
            >
              {/* Decorative corner */}
              <div style={{
                position: 'absolute', top: 0, right: 0,
                width: 40, height: 40,
                background: isComplete ? 'var(--sage-bg)' : 'var(--gold-pale)',
                clipPath: 'polygon(100% 0, 0 0, 100% 100%)',
              }} />

              <div style={{ marginBottom: 14 }}>
                <Tag color={isComplete ? 'green' : 'gold'}>
                  {isComplete ? '✓ Complete' : '◎ In Progress'}
                </Tag>
              </div>

              <div style={{
                fontFamily: 'var(--ff-head)',
                fontSize: 18, fontWeight: 700,
                lineHeight: 1.3, marginBottom: 12,
              }}>
                {b.title}
              </div>

              <div style={{
                fontFamily: 'var(--ff-mono)', fontSize: 10,
                color: 'var(--muted)', letterSpacing: .5,
              }}>
                {date}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
