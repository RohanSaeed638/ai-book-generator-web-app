import { Spinner, Divider, Label } from '../components/UI.jsx'
import { EventLog } from '../components/EventLog.jsx'
import { OutlineReview } from '../components/OutlineReview.jsx'
import { ChapterReviewCard } from '../components/ChapterReviewCard.jsx'
import { useBookStream } from '../hooks/useBookStream.js'

export function PipelineScreen({ bookId, bookTitle, onComplete }) {
  const {
    events,
    outlineText,
    outlineApproved,
    pendingUnapproved,
    isDone,
    isError,
    approveChapterId,
  } = useBookStream(bookId)

  if (isDone && !isError) {
    // Trigger parent to load full book
    setTimeout(onComplete, 800)
  }

  // Progress estimation
  const chaptersDone = events.filter(e => e.type === 'chapter_approved').length
  const chaptersTotal = 8
  const pct = Math.min(100, Math.round((chaptersDone / chaptersTotal) * 100))

  return (
    <div style={{ maxWidth: 820, margin: '0 auto', padding: '40px 24px 80px' }}>

      {/* Title block */}
      <div className="fade-up" style={{ marginBottom: 36 }}>
        <Label style={{ marginBottom: 8 }}>
          {isDone ? 'Pipeline Complete' : 'Pipeline Running'}
        </Label>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {!isDone && <Spinner size={18} />}
          {isDone && <span style={{ color: 'var(--sage)', fontSize: 22 }}>★</span>}
          <h1 style={{ fontFamily: 'var(--ff-head)', fontSize: 28, fontWeight: 700 }}>
            {isDone ? 'Book generation complete' : `Writing "${bookTitle}"…`}
          </h1>
        </div>

        {/* Progress bar */}
        {!isDone && (
          <div style={{ marginTop: 16, maxWidth: 400 }}>
            <div style={{
              height: 4, background: 'var(--cream-2)',
              borderRadius: 2, overflow: 'hidden',
            }}>
              <div style={{
                height: '100%',
                width: `${pct}%`,
                background: 'var(--gold)',
                borderRadius: 2,
                transition: 'width .6s ease',
              }} />
            </div>
            <div style={{
              fontFamily: 'var(--ff-mono)', fontSize: 10,
              color: 'var(--muted)', marginTop: 6, letterSpacing: .5,
            }}>
              {chaptersDone} / {chaptersTotal} chapters approved
            </div>
          </div>
        )}
      </div>

      {/* Outline review */}
      {outlineText && !outlineApproved && (
        <OutlineReview
          bookId={bookId}
          outline={outlineText}
          onApproved={() => {/* hook handles state */}}
        />
      )}

      {outlineApproved && pendingUnapproved.length === 0 && !isDone && (
        <div style={{
          padding: '14px 20px', marginBottom: 24,
          background: 'var(--sage-bg)', border: '1px solid var(--sage-bd)',
          borderRadius: 4,
          fontFamily: 'var(--ff-mono)', fontSize: 11,
          color: 'var(--sage)', letterSpacing: .5,
        }}>
          ✓ Outline approved — chapters are being generated…
        </div>
      )}

      {/* Chapter review cards */}
      {pendingUnapproved.length > 0 && (
        <div style={{ marginBottom: 28 }}>
          <div style={{
            display: 'flex', justifyContent: 'space-between',
            alignItems: 'center', marginBottom: 14,
          }}>
            <Label>Chapters Awaiting Review</Label>
            <span style={{
              fontFamily: 'var(--ff-mono)', fontSize: 10,
              background: 'var(--gold-pale)',
              color: 'var(--gold)',
              border: '1px solid #e2c55a',
              borderRadius: 2, padding: '2px 10px',
            }}>
              {pendingUnapproved.length} pending
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {pendingUnapproved.map(ch => (
              <ChapterReviewCard
                key={ch.id}
                chapter={ch}
                bookId={bookId}
                onApproved={approveChapterId}
              />
            ))}
          </div>
          <Divider />
        </div>
      )}

      {/* Event log */}
      <div>
        <Label style={{ marginBottom: 10 }}>Live Log</Label>
        <EventLog events={events} />
      </div>

      {/* Done banner */}
      {isDone && (
        <div className="fade-up" style={{
          marginTop: 28, padding: '24px 28px',
          background: 'var(--sage-bg)',
          border: '1.5px solid var(--sage-bd)',
          borderRadius: 4, textAlign: 'center',
        }}>
          <div style={{
            fontFamily: 'var(--ff-head)', fontSize: 22,
            color: 'var(--sage)', fontWeight: 700, marginBottom: 6,
          }}>
            ✦ Your Book is Ready
          </div>
          <div style={{
            fontFamily: 'var(--ff-body)', fontSize: 13,
            color: 'var(--sage)',
          }}>
            All chapters generated and compiled. Loading your book…
          </div>
        </div>
      )}
    </div>
  )
}
