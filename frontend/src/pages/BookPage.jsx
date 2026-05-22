import { useState } from 'react'
import { Btn, Divider, Tag } from '../components/UI.jsx'

function downloadTxt(book) {
  const chapters = book.chapters || []
  const lines = [
    book.title,
    '═'.repeat(60),
    '',
    ...chapters.flatMap(ch => [
      `Chapter ${ch.chapter_number}: ${ch.chapter_title}`,
      '─'.repeat(50),
      '',
      ch.chapter_content || '',
      '',
      '',
    ])
  ]
  const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${book.title.replace(/\s+/g, '_')}.txt`
  a.click()
}

export function BookPage({ book, onBack }) {
  const [active, setActive] = useState(0)
  const chapters = book.chapters || []

  return (
    <div style={{ minHeight: '100vh', background: 'var(--paper)', display: 'flex', flexDirection: 'column' }}>

      {/* Top bar */}
      <div style={{
        background: 'var(--ink)',
        borderBottom: '1px solid var(--border-dk)',
        padding: '0 32px',
        height: 56,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        position: 'sticky', top: 0, zIndex: 100,
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button
            onClick={onBack}
            style={{
              background: 'none', border: 'none',
              color: '#666', cursor: 'pointer',
              fontFamily: 'var(--ff-mono)', fontSize: 11,
              letterSpacing: 1, textTransform: 'uppercase',
              padding: '4px 0',
              transition: 'color .2s',
            }}
            onMouseEnter={e => e.target.style.color = '#aaa'}
            onMouseLeave={e => e.target.style.color = '#666'}
          >
            ← Library
          </button>
          <div style={{ width: 1, height: 20, background: '#2a2a28' }} />
          <div style={{
            fontFamily: 'var(--ff-head)', fontSize: 16,
            color: 'var(--paper)', fontStyle: 'italic',
            maxWidth: 400,
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {book.title}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Tag color="green">Complete</Tag>
          <Btn
            variant="gold"
            onClick={() => downloadTxt(book)}
            style={{ fontSize: 10, padding: '7px 16px' }}
          >
            ↓ Download .txt
          </Btn>
        </div>
      </div>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

        {/* Sidebar TOC */}
        <div style={{
          width: 260, flexShrink: 0,
          borderRight: '1px solid var(--border)',
          overflowY: 'auto',
          height: 'calc(100vh - 56px)',
          position: 'sticky',
          top: 56,
        }}>
          <div style={{
            padding: '24px 24px 12px',
            fontFamily: 'var(--ff-mono)', fontSize: 9,
            letterSpacing: 2, color: 'var(--muted)',
            textTransform: 'uppercase',
            borderBottom: '1px solid var(--border)',
            marginBottom: 8,
          }}>
            Table of Contents
          </div>

          {chapters.map((ch, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              style={{
                display: 'block', width: '100%', textAlign: 'left',
                padding: '11px 24px',
                background: i === active ? 'var(--cream)' : 'transparent',
                border: 'none',
                borderLeft: i === active ? '3px solid var(--gold)' : '3px solid transparent',
                cursor: 'pointer',
                transition: 'all .15s',
              }}
              onMouseEnter={e => { if (i !== active) e.currentTarget.style.background = 'var(--cream)' }}
              onMouseLeave={e => { if (i !== active) e.currentTarget.style.background = 'transparent' }}
            >
              <div style={{
                fontFamily: 'var(--ff-mono)', fontSize: 9,
                color: i === active ? 'var(--gold)' : 'var(--border)',
                letterSpacing: 1, marginBottom: 3,
              }}>
                {String(ch.chapter_number).padStart(2, '0')}
              </div>
              <div style={{
                fontFamily: 'var(--ff-head)', fontSize: 13,
                color: i === active ? 'var(--ink)' : 'var(--muted)',
                fontWeight: i === active ? 700 : 400,
                lineHeight: 1.3,
              }}>
                {ch.chapter_title}
              </div>
            </button>
          ))}
        </div>

        {/* Chapter content */}
        <div style={{ flex: 1, overflowY: 'auto', height: 'calc(100vh - 56px)' }}>
          {chapters[active] && (
            <div
              key={active}
              className="fade-up"
              style={{ padding: '56px 72px', maxWidth: 780 }}
            >
              <div style={{
                fontFamily: 'var(--ff-mono)', fontSize: 10,
                color: 'var(--gold)', letterSpacing: 2,
                textTransform: 'uppercase', marginBottom: 14,
              }}>
                Chapter {chapters[active].chapter_number}
              </div>

              <h1 style={{
                fontFamily: 'var(--ff-head)',
                fontSize: 'clamp(26px, 4vw, 40px)',
                fontWeight: 900, lineHeight: 1.15,
                fontStyle: 'italic', marginBottom: 36,
              }}>
                {chapters[active].chapter_title}
              </h1>

              <div style={{
                fontFamily: 'var(--ff-body)', fontSize: 16,
                lineHeight: 1.95, color: '#2a2820',
                whiteSpace: 'pre-wrap',
              }}>
                {chapters[active].chapter_content}
              </div>

              {chapters[active].chapter_summary && (
                <>
                  <Divider />
                  <div style={{
                    background: 'var(--cream)',
                    borderRadius: 3, padding: '20px 24px',
                    borderLeft: '4px solid var(--gold)',
                  }}>
                    <div style={{
                      fontFamily: 'var(--ff-mono)', fontSize: 9,
                      letterSpacing: 2, color: 'var(--gold)',
                      textTransform: 'uppercase', marginBottom: 10,
                    }}>
                      Chapter Summary
                    </div>
                    <div style={{
                      fontFamily: 'var(--ff-body)', fontSize: 13,
                      color: 'var(--muted)', lineHeight: 1.8,
                      whiteSpace: 'pre-wrap',
                    }}>
                      {chapters[active].chapter_summary}
                    </div>
                  </div>
                </>
              )}

              {/* Prev / Next */}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 48 }}>
                <Btn
                  variant="ghost"
                  onClick={() => setActive(a => Math.max(0, a - 1))}
                  disabled={active === 0}
                >
                  ← Previous
                </Btn>
                <Btn
                  variant="ghost"
                  onClick={() => setActive(a => Math.min(chapters.length - 1, a + 1))}
                  disabled={active === chapters.length - 1}
                >
                  Next →
                </Btn>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
