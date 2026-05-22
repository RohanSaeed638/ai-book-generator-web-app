// ── Spinner ────────────────────────────────────────────────
export function Spinner({ size = 14 }) {
  return (
    <span style={{
      display: 'inline-block',
      width: size, height: size,
      border: '2px solid var(--border)',
      borderTopColor: 'var(--gold)',
      borderRadius: '50%',
      animation: 'spin .7s linear infinite',
      verticalAlign: 'middle',
      marginRight: 7,
      flexShrink: 0,
    }} />
  )
}

// ── Tag ────────────────────────────────────────────────────
const TAG_COLORS = {
  gold:  { bg: 'var(--gold-pale)', text: '#8a6a10',       border: '#e2c55a' },
  green: { bg: 'var(--sage-bg)',   text: 'var(--sage)',    border: 'var(--sage-bd)' },
  red:   { bg: 'var(--red-bg)',    text: 'var(--red-txt)', border: 'var(--red-bd)' },
  blue:  { bg: 'var(--blue-bg)',   text: 'var(--blue-txt)',border: 'var(--blue-bd)' },
  muted: { bg: 'var(--cream)',     text: 'var(--muted)',   border: 'var(--border)' },
}

export function Tag({ color = 'gold', children }) {
  const c = TAG_COLORS[color] || TAG_COLORS.muted
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '2px 10px', borderRadius: 2,
      fontSize: 10, fontFamily: 'var(--ff-mono)',
      letterSpacing: .8, fontWeight: 500, textTransform: 'uppercase',
      background: c.bg, color: c.text, border: `1px solid ${c.border}`,
      whiteSpace: 'nowrap',
    }}>
      {children}
    </span>
  )
}

// ── Button ─────────────────────────────────────────────────
const BTN_VARIANTS = {
  primary: { background: 'var(--ink)',    color: 'var(--paper)', border: 'none' },
  gold:    { background: 'var(--gold)',   color: '#fff',         border: 'none' },
  outline: { background: 'transparent',  color: 'var(--ink)',   border: '1.5px solid var(--ink)' },
  danger:  { background: 'var(--rust)',   color: '#fff',         border: 'none' },
  ghost:   { background: 'transparent',  color: 'var(--muted)', border: '1.5px solid var(--border)' },
  dark:    { background: 'transparent',  color: '#aaa',         border: '1.5px solid #444' },
}

export function Btn({ onClick, disabled, variant = 'primary', children, style: s, fullWidth }) {
  const v = BTN_VARIANTS[variant] || BTN_VARIANTS.primary
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        fontFamily: 'var(--ff-mono)',
        fontSize: 11,
        letterSpacing: 1.2,
        fontWeight: 500,
        textTransform: 'uppercase',
        padding: '10px 22px',
        borderRadius: 'var(--radius)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'all .18s',
        opacity: disabled ? .5 : 1,
        width: fullWidth ? '100%' : undefined,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        ...v,
        ...s,
      }}
    >
      {children}
    </button>
  )
}

// ── Divider ────────────────────────────────────────────────
export function Divider({ margin = '28px 0' }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, margin }}>
      <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
      <span style={{ color: 'var(--gold)', fontSize: 20, fontFamily: 'var(--ff-head)', lineHeight: 1 }}>§</span>
      <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
    </div>
  )
}

// ── Section label ──────────────────────────────────────────
export function Label({ children, style: s }) {
  return (
    <div style={{
      fontFamily: 'var(--ff-mono)', fontSize: 10,
      letterSpacing: 2, color: 'var(--muted)',
      textTransform: 'uppercase', ...s,
    }}>
      {children}
    </div>
  )
}
