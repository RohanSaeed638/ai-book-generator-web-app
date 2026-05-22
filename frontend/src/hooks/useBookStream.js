import { useState, useEffect, useRef, useCallback } from 'react'
import { createBookStream, fetchBook } from '../utils/api'

export function useBookStream(bookId) {
  const [events, setEvents]               = useState([])
  const [outlineText, setOutlineText]     = useState(null)
  const [outlineApproved, setOutlineApproved] = useState(false)
  const [pendingChapters, setPendingChapters] = useState([])
  const [approvedChapterIds, setApprovedChapterIds] = useState(new Set())
  const [isDone, setIsDone]               = useState(false)
  const [isError, setIsError]             = useState(false)
  const closeRef = useRef(null)

  const pushEvent = useCallback((evt) => {
    setEvents(prev => [...prev, evt])
  }, [])

  useEffect(() => {
    if (!bookId) return

    const close = createBookStream(bookId, {
      onEvent: pushEvent,

      outline_ready: () => {
        fetchBook(bookId).then(b => setOutlineText(b.outline))
      },

      outline_regenerating: () => {
        setOutlineText(null)
        setOutlineApproved(false)
      },

      outline_approved: () => {
        setOutlineApproved(true)
        setOutlineText(null)
      },

      chapter_ready: (data) => {
        // data: "Chapter N ready — awaiting review|uuid"
        const chapterId = data.split('|')[1]
        if (!chapterId) return
        fetchBook(bookId).then(b => {
          const ch = b.chapters?.find(c => c.id === chapterId)
          if (ch) {
            setPendingChapters(prev =>
              prev.find(p => p.id === chapterId) ? prev : [...prev, ch]
            )
          }
        })
      },

      chapter_regenerating: () => {
        // chapter will resurface as chapter_ready after regeneration
      },

      completed: () => setIsDone(true),
      done:      () => setIsDone(true),

      error: (data) => {
        setIsError(true)
        pushEvent({ type: 'error', data })
      },
    })

    closeRef.current = close
    return close
  }, [bookId])

  function approveChapterId(id) {
    setApprovedChapterIds(prev => new Set([...prev, id]))
  }

  const pendingUnapproved = pendingChapters.filter(
    c => !approvedChapterIds.has(c.id)
  )

  return {
    events,
    outlineText,
    outlineApproved,
    pendingUnapproved,
    isDone,
    isError,
    approveChapterId,
  }
}
