export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

// ── Books ──────────────────────────────────────────────────

export async function startBook({ title, notes_on_outline_before }) {
  const res = await fetch(`${API_BASE}/books/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, notes_on_outline_before }),
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(err || 'Failed to start book')
  }
  return res.json()
}

export async function fetchBooks() {
  const res = await fetch(`${API_BASE}/books`)
  if (!res.ok) throw new Error('Failed to fetch books')
  return res.json()
}

export async function fetchBook(bookId) {
  const res = await fetch(`${API_BASE}/books/${bookId}`)
  if (!res.ok) throw new Error('Failed to fetch book')
  return res.json()
}

export async function approveOutline(bookId, { status, notes }) {
  const body = { status_outline_notes: status }
  if (notes) body.notes_on_outline_after = notes
  const res = await fetch(`${API_BASE}/books/${bookId}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error('Failed to approve outline')
  return res.json()
}

export async function approveChapter(bookId, { chapterId, status, notes }) {
  const body = { chapter_id: chapterId, chapter_notes_status: status }
  if (notes) body.chapter_notes = notes
  const res = await fetch(`${API_BASE}/books/${bookId}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error('Failed to approve chapter')
  return res.json()
}

// ── SSE stream ─────────────────────────────────────────────

export function createBookStream(bookId, handlers) {
  const es = new EventSource(`${API_BASE}/books/${bookId}/stream`)

  const EVENTS = [
    'outline_started', 'outline_ready', 'outline_approved', 'outline_regenerating',
    'chapter_generating', 'chapter_ready', 'chapter_approved', 'chapter_regenerating',
    'chapters_started', 'compiling', 'completed', 'error', 'polling', 'done',
  ]

  EVENTS.forEach(type => {
    es.addEventListener(type, (e) => {
      handlers.onEvent?.({ type, data: e.data })
      handlers[type]?.(e.data)
    })
  })

  es.onerror = (e) => handlers.onError?.(e)

  return () => es.close()
}
