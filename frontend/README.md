# Bookwright — React Frontend

React + Vite frontend for the Automated Book Generation System.

## Stack
- React 18
- Vite 5
- No UI library — pure CSS variables + custom components
- Server-Sent Events for live pipeline updates

## Setup

```bash
npm install
cp .env.example .env     # edit VITE_API_URL if your API is not on port 8000
npm run dev              # runs on http://localhost:3000
```

## Folder Structure

```
src/
  components/
    UI.jsx               # Btn, Tag, Spinner, Divider, Label
    Navbar.jsx           # Top navigation bar
    EventLog.jsx         # Terminal-style SSE event log
    OutlineReview.jsx    # Outline approve / request changes
    ChapterReviewCard.jsx# Per-chapter approve / revise
  hooks/
    useBookStream.js     # SSE hook — drives all pipeline state
  pages/
    StartForm.jsx        # Input form to start a new book
    PipelineScreen.jsx   # Live pipeline view with review panels
    BookPage.jsx         # Full book reader with TOC + download
    Library.jsx          # Grid of all generated books
  utils/
    api.js               # All fetch() calls to the FastAPI backend
  App.jsx                # Screen routing
  main.jsx               # React root
  index.css              # Global CSS + design tokens
```

## Environment Variables

| Variable        | Default                   | Description               |
|-----------------|---------------------------|---------------------------|
| VITE_API_URL    | http://localhost:8000     | FastAPI backend URL       |

## Screens

1. **Start Form** — Enter title + outline notes → starts pipeline
2. **Pipeline Screen** — Live log + inline outline/chapter review cards
3. **Book Page** — Full reader: TOC sidebar, chapter nav, download .txt
4. **Library** — All books, click to open any completed book
