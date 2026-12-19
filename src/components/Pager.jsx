import { useLanguage } from '../i18n/LanguageContext.jsx'

export default function Pager({ page, totalPages, totalElements, size, onChange }) {
  const { t } = useLanguage()
  if (!totalPages || totalPages <= 1) return null
  const from = page * size + 1
  const to = Math.min((page + 1) * size, totalElements)
  const btn =
    'h-10 min-w-11 rounded-[9px] border border-line bg-surface px-3 text-[14px] font-[650] text-ink disabled:opacity-40 disabled:cursor-not-allowed'
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
      <span className="text-[13px] text-text-subtle pl-3">
        {t('pager.showing', { from, to, total: totalElements })}
      </span>
      <div className="flex items-center gap-2 pr-3">
        <button type="button" className={btn} disabled={page <= 0} onClick={() => onChange(page - 1)}>
          {t('pager.prev')}
        </button>
        <span className="text-[13px] font-[650] text-ink">
          {t('pager.pageOf', { page: page + 1, total: totalPages })}
        </span>
        <button
          type="button"
          className={btn}
          disabled={page >= totalPages - 1}
          onClick={() => onChange(page + 1)}
        >
          {t('pager.next')}
        </button>
      </div>
    </div>
  )
}
