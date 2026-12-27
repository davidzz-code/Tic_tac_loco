import { useEffect, useId } from 'react'
import Button from './Button'

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Aceptar',
  cancelLabel = 'Cancelar',
  danger = false,
  onConfirm,
  onCancel,
}) {
  const titleId = useId()

  // Escape cancels, like tapping outside.
  useEffect(() => {
    if (!open) return
    const onKeyDown = (e) => e.key === 'Escape' && onCancel?.()
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onCancel])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 bg-black/60 flex justify-center items-center z-50 p-4"
      onClick={onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="winner-modal bg-surface border border-white/10 rounded-2xl shadow-modal p-5 w-full max-w-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id={titleId} className="text-xl font-semibold text-white mb-2">{title}</h3>
        {message && <p className="text-gray-300 text-[15px] leading-snug mb-5">{message}</p>}
        {/* Stacked on phones (main action on top, nearest the thumb's reach), side by side on wider screens. */}
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <Button variant="secondary" className="w-full sm:w-auto" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} className="w-full sm:w-auto" autoFocus={!danger} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
