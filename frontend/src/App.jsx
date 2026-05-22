import { useState, useCallback } from 'react'
import { StartForm }      from './pages/StartForm.jsx'
import { PipelineScreen } from './pages/PipelineScreen.jsx'
import { BookPage }        from './pages/BookPage.jsx'
import { Library }         from './pages/Library.jsx'
import { Navbar }          from './components/Navbar.jsx'
import { fetchBook }       from './utils/api.js'

// screens: "form" | "pipeline" | "book" | "library"

export default function App() {
  const [screen,    setScreen]    = useState('form')
  const [bookId,    setBookId]    = useState(null)
  const [bookTitle, setBookTitle] = useState('')
  const [bookData,  setBookData]  = useState(null)

  function goForm()    { setScreen('form') }
  function goLibrary() { setScreen('library') }

  function handleStarted(id, title) {
    setBookId(id)
    setBookTitle(title)
    setScreen('pipeline')
  }

  const handlePipelineComplete = useCallback(() => {
    fetchBook(bookId)
      .then(data => { setBookData(data); setScreen('book') })
      .catch(() => setScreen('library'))
  }, [bookId])

  function handleSelectBook(id) {
    fetchBook(id)
      .then(data => { setBookData(data); setBookId(id); setScreen('book') })
  }

  // BookPage has its own full-screen layout (with its own top bar)
  if (screen === 'book' && bookData) {
    return <BookPage book={bookData} onBack={goLibrary} />
  }

  // Form has its own centered layout (no navbar)
  if (screen === 'form') {
    return <StartForm onStarted={handleStarted} onLibrary={goLibrary} />
  }

  // Library + Pipeline share the Navbar
  return (
    <>
      <Navbar onLibrary={goLibrary} onNew={goForm} />
      <div style={{ paddingTop: 52 }}>
        {screen === 'pipeline' && (
          <PipelineScreen
            bookId={bookId}
            bookTitle={bookTitle}
            onComplete={handlePipelineComplete}
          />
        )}
        {screen === 'library' && (
          <Library
            onSelect={handleSelectBook}
            onNew={goForm}
          />
        )}
      </div>
    </>
  )
}
