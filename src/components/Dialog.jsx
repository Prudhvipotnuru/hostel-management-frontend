/**
 * The overlay and panel every modal in the app shares.
 *
 * Four dialogs had grown their own copy of the scrim, panel, rounding and
 * shadow, and they had drifted. Anything specific to one dialog (a bespoke
 * heading, a wide panel) stays with the caller as children or props.
 */
export default function Dialog({
  open,
  onClose,
  labelledBy,
  title,
  subtitle,
  footer,
  children,
}) {
  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-scrim p-4"
      role="presentation"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className="w-[min(470px,_100%)] max-h-[90vh] overflow-auto rounded-[18px] border border-line-faint bg-surface p-6 shadow-[0_25px_90px_rgba(15,_39,_24,_0.28)]"
        onClick={(event) => event.stopPropagation()}
      >
        {title && (
          <h2
            id={labelledBy}
            className="font-serif text-[26px] font-medium text-deep-green m-0"
          >
            {title}
          </h2>
        )}
        {subtitle && <p className="text-[16px] text-[#6d7a70] mt-1 mb-4">{subtitle}</p>}
        {children}
        {footer && <div className="mt-5 flex gap-2">{footer}</div>}
      </section>
    </div>
  )
}
