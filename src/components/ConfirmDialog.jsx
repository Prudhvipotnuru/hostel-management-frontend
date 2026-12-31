import { useEffect } from 'react'

/**
 * A confirm dialog for the whole app - replacing window.confirm, which cannot be
 * styled and cannot explain why.
 *
 * <p>Pass only a title and message to make it informational (one Close button);
 * pass onConfirm to get a confirm button. `tone="danger"` colours the confirm
 * red for something that removes data.
 */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  tone = 'default',
  busy = false,
  confirmDisabled = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (event) => {
      if (event.key === 'Escape') onCancel?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onCancel])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[rgba(14,_35,_23,_0.55)] [backdrop-filter:blur(3px)] p-4"
      role="dialog"
      aria-modal="true"
      onClick={onCancel}
    >
      <section
        className="confirm-modal w-[min(440px,_100%)] bg-surface rounded-[16px] border border-line-soft shadow-[0_18px_50px_rgba(20,_45,_28,_0.25)] p-6 max-mobile:p-[18px]"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="font-serif text-[22px] font-medium text-heading-strong m-0">{title}</h2>
        {/* a div, not a p: some callers pass a block of rows (the check-in
            summary), and a p cannot hold a div */}
        {message && (
          <div className="text-[17px] leading-[1.55] text-text-subtle mt-2.5 mb-0">{message}</div>
        )}
        <div className="mt-5 flex gap-2 justify-end max-mobile:flex-col-reverse">
          <button
            type="button"
            className="h-[44px] rounded-[10px] py-0 px-[17px] text-[17px] font-[650] border border-line bg-surface text-ink cursor-pointer"
            onClick={onCancel}
            disabled={busy}
          >
            {cancelLabel}
          </button>
          {onConfirm && (
            <button
              type="button"
              className={`h-[44px] rounded-[10px] py-0 px-[17px] text-[17px] font-[650] border cursor-pointer disabled:opacity-[0.58] disabled:[cursor:not-allowed] ${
                tone === 'danger'
                  ? 'border-[#d9a79b] bg-[#fdf1ee] text-[#a34430] hover:bg-[#fbe6e0]'
                  : 'border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)]'
              }`}
              onClick={onConfirm}
              disabled={busy || confirmDisabled}
            >
              {confirmLabel}
            </button>
          )}
        </div>
      </section>
    </div>
  )
}
