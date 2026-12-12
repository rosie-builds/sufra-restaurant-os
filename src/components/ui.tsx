import { useEffect, type ReactNode } from 'react'
import { useT } from '../lib/i18n'
import type { OrderStatus } from '../db/types'

export function Logo({ light = false, size = 38 }: { light?: boolean; size?: number }) {
  return (
    <div
      className="brand-mark"
      style={{
        width: size,
        height: size,
        background: light ? 'var(--ivory)' : 'var(--ink)',
        borderRadius: Math.round(size * 0.29)
      }}
    >
      <svg width={size * 0.66} height={size * 0.66} viewBox="0 0 64 64" aria-hidden>
        <circle cx="32" cy="34" r="17" fill="none" stroke={light ? '#14201A' : '#F6EFE3'} strokeWidth="3" />
        <circle cx="32" cy="34" r="6" fill="#C0562F" />
        <path d="M22 15c4-5 16-5 20 0" fill="none" stroke="#E3A03C" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </div>
  )
}

export const STATUS_KEY: Record<OrderStatus, [string, string]> = {
  new: ['جديد', 'New'],
  preparing: ['بيتحضّر', 'Preparing'],
  ready: ['جاهز', 'Ready'],
  served: ['اتقدّم', 'Served'],
  closed: ['مقفول', 'Closed']
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  const t = useT()
  const cls =
    status === 'new' ? 'badge-new' : status === 'preparing' ? 'badge-prep' : status === 'ready' ? 'badge-ready' : status === 'served' ? 'badge-served' : 'badge-closed'
  const [ar, en] = STATUS_KEY[status]
  return <span className={`badge ${cls}`}>{t(ar, en)}</span>
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  wide
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="qr-modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="card" style={{ maxWidth: wide ? 640 : 420, width: '100%', maxHeight: '90vh', overflow: 'auto' }}>
        <div className="row-between" style={{ marginBottom: 12 }}>
          <h3 style={{ fontSize: 21 }}>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="close">
            ✕
          </button>
        </div>
        {children}
        {footer ? <div style={{ marginTop: 16 }}>{footer}</div> : null}
      </div>
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        border: '1.5px dashed var(--line-2)',
        borderRadius: 12,
        padding: '26px 16px',
        textAlign: 'center',
        color: 'var(--muted)',
        fontSize: 13.5
      }}
    >
      {children}
    </div>
  )
}

export function Toast({ msg }: { msg: string | null }) {
  if (!msg) return null
  return (
    <div
      style={{
        position: 'fixed',
        bottom: 92,
        left: '50%',
        transform: 'translateX(-50%)',
        background: 'var(--ink)',
        color: 'var(--ivory)',
        padding: '10px 18px',
        borderRadius: 999,
        fontSize: 13.5,
        fontWeight: 500,
        zIndex: 80,
        boxShadow: '0 6px 24px rgba(0,0,0,.25)',
        maxWidth: '90vw',
        textAlign: 'center'
      }}
    >
      {msg}
    </div>
  )
}
