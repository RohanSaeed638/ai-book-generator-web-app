import { Btn } from './UI.jsx'

export function Navbar({ onLibrary, onNew }) {
  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 200,
      background: 'var(--ink)',
      borderBottom: '1px solid var(--border-dk)',
      height: 52,
      display: 'flex', alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 28px',
    }}>
      <button
        onClick={onLibrary}
        style={{
          background: 'none', border: 'none', cursor: 'pointer',
          display: 'flex', alignItems: 'center', gap: 8,
        }}
      >
        <span style={{ color: 'var(--gold)', fontSize: 20, fontFamily: 'var(--ff-head)' }}>§</span>
        <span style={{
          fontFamily: 'var(--ff-head)', fontSize: 17,
          color: 'var(--paper)', fontStyle: 'italic',
        }}>
          Bookwright
        </span>
      </button>

      <div style={{ display: 'flex', gap: 8 }}>
        <Btn
          variant="dark"
          onClick={onLibrary}
          style={{ fontSize: 10, padding: '6px 14px' }}
        >
          Library
        </Btn>
        <Btn
          variant="gold"
          onClick={onNew}
          style={{ fontSize: 10, padding: '6px 14px' }}
        >
          + New Book
        </Btn>
      </div>
    </div>
  )
}
