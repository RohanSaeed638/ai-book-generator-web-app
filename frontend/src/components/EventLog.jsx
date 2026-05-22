import { useEffect, useRef } from 'react'

const EVENT_META = {
  outline_started:      { icon: '◎', color: '#6090c8', label: 'Outline'     },
  outline_ready:        { icon: '✦', color: '#d4af50', label: 'Review'      },
  outline_approved:     { icon: '✓', color: '#7ab870', label: 'Approved'    },
  outline_regenerating: { icon: '↻', color: '#6090c8', label: 'Regen'       },
  chapter_generating:   { icon: '◎', color: '#6090c8', label: 'Writing'     },
  chapter_ready:        { icon: '✦', color: '#d4af50', label: 'Review'      },
  chapter_approved:     { icon: '✓', color: '#7ab870', label: 'Approved'    },
  chapter_regenerating: { icon: '↻', color: '#6090c8', label: 'Regen'       },
  chapters_started:     { icon: '❧', color: '#555',    label: 'Chapters'    },
  compiling:            { icon: '⊕', color: '#6090c8', label: 'Compiling'   },
  completed:            { icon: '★', color: '#7ab870', label: 'Complete'    },
  error:                { icon: '✗', color: '#e07060', label: 'Error'       },
  polling:              { icon: '·', color: '#333',    label: 'Poll'        },
  done:                 { icon: '■', color: '#555',    label: 'Done'        },
}

export function EventLog({ events }) {
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [events])

  return (
    <div style={{
      background: 'var(--terminal)',
      borderRadius: 4,
      padding: '14px 18px',
      fontFamily: 'var(--ff-mono)',
      fontSize: 11.5,
      lineHeight: 1.9,
      maxHeight: 300,
      overflowY: 'auto',
      border: '1px solid #1a1a18',
    }}>
      {/* Header bar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 6,
        paddingBottom: 10, marginBottom: 6,
        borderBottom: '1px solid #1e1e1c',
      }}>
        {['#e07060','#d4af50','#7ab870'].map(c => (
          <div key={c} style={{ width: 10, height: 10, borderRadius: '50%', background: c }} />
        ))}
        <span style={{ marginLeft: 8, color: '#444', fontSize: 10, letterSpacing: 1.5 }}>
          PIPELINE LOG
        </span>
        <span style={{
          marginLeft: 'auto', color: '#333',
          animation: events.length > 0 && events[events.length-1].type !== 'done'
            ? 'pulse 1.4s ease infinite' : 'none'
        }}>
          {events.length > 0 && events[events.length-1].type !== 'done' ? '● LIVE' : '○ IDLE'}
        </span>
      </div>

      {events.length === 0 && (
        <div style={{ color: '#333', fontStyle: 'italic' }}>
          Awaiting pipeline events
          <span style={{ animation: 'blink 1s step-end infinite' }}>_</span>
        </div>
      )}

      {events.map((e, i) => {
        const meta  = EVENT_META[e.type] || { icon: '·', color: '#555', label: e.type }
        const isPolling = e.type === 'polling'
        const cleanData = e.data?.split('|')[0] || ''   // strip uuid suffix from chapter_ready

        return (
          <div
            key={i}
            className="slide-in"
            style={{
              opacity: isPolling ? .4 : 1,
              display: 'flex', gap: 8, alignItems: 'baseline',
              animation: `slideIn .25s ease ${Math.min(i * .02, .3)}s both`,
            }}
          >
            <span style={{ color: '#2a2a28', minWidth: 28, textAlign: 'right' }}>
              {String(i + 1).padStart(3, '0')}
            </span>
            <span style={{ color: meta.color, minWidth: 14 }}>{meta.icon}</span>
            <span style={{
              color: '#3a3a38', minWidth: 80,
              fontSize: 10, letterSpacing: .5,
            }}>
              [{meta.label}]
            </span>
            <span style={{ color: e.type === 'error' ? '#e07060' : '#888', wordBreak: 'break-word' }}>
              {cleanData}
            </span>
          </div>
        )
      })}

      <div ref={bottomRef} />
    </div>
  )
}
