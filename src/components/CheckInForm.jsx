import { useLanguage } from '../i18n/LanguageContext.jsx'

/**
 * The check-in form, extracted from ResidentsPage.
 *
 * Presentational: the page owns the form state and the submit handler, so
 * moving this out cannot change behaviour.
 */
export default function CheckInForm({ form, setForm, rooms, pickRoom, saving, onSubmit }) {
  const { t } = useLanguage()
  return (
    <section className="bg-[rgba(255,_255,_255,_0.94)] border border-line-soft rounded-[15px] min-w-0 p-6 mb-[15px] [&_h2]:mb-0.5 [.mobile-first-page_&]:p-4 [.mobile-first-page_&]:mb-3.5 shadow-[0_8px_26px_rgba(29,_55,_39,_0.055)] overflow-hidden [&_h2]:m-0 [&_h2]:text-heading-strong [&_h2]:font-serif [&_h2]:text-[26px] [&_h2]:font-medium max-mobile:rounded-[13px] max-mobile:p-[17px]">
      <form
        className="inline-form"
        onSubmit={onSubmit}
      >
        <h2>{t('dash.step2Title')}</h2>
        <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-mobile:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 compact:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
          <label>
            {t('form.fullName')}
            <input
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
          </label>
          <label>
            {t('form.phone')}
            <input
              required
              type="tel"
              value={form.phoneNumber}
              onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
              placeholder={t('form.phonePlaceholder')}
            />
          </label>
        </div>
        <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-mobile:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 compact:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
          <label>
            Email{' '}
            <span className="text-text-ghost font-normal ml-[3px]">{t('form.optional')}</span>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </label>
          <label>
            {t('form.joiningDate')}
            <input
              required
              type="date"
              value={form.joinedOn}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  joinedOn: e.target.value,
                  // follow the joining date until the owner picks a billing date
                  // of their own, so a back-dated resident needs one change
                  billingStartOn: prev.billingStartTouched
                    ? prev.billingStartOn
                    : e.target.value,
                }))
              }
            />
          </label>
          <label>
            {t('form.openingBalance')}
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              value={form.openingBalance || ''}
              onChange={(e) => setForm({ ...form, openingBalance: e.target.value })}
            />
          </label>
          <label>
            {t('form.billingStart')}
            <input
              type="date"
              value={form.billingStartOn || ''}
              min={form.joinedOn}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  billingStartOn: e.target.value,
                  billingStartTouched: true,
                }))
              }
            />
          </label>
        </div>
        <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-mobile:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 compact:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
          <label>
            {t('form.billing')}
            <select
              value={form.billingMethod}
              onChange={(e) => setForm({ ...form, billingMethod: e.target.value })}
            >
              <option value="JOINING_DATE">{t('billing.JOINING_DATE')}</option>
              <option value="FIRST_OF_MONTH">{t('billing.FIRST_OF_MONTH')}</option>
              <option value="CUSTOM_DAY">{t('billing.CUSTOM_DAY')}</option>
            </select>
          </label>
          {form.billingMethod === 'CUSTOM_DAY' && (
            <label>
              {t('form.cycleDay')}
              <input
                required
                type="number"
                min="1"
                max="31"
                value={form.cycleDay}
                onChange={(e) => setForm({ ...form, cycleDay: e.target.value })}
              />
            </label>
          )}
          <label>
            {t('form.room')}{' '}
            <span className="text-text-ghost font-normal ml-[3px]">
              {t('form.assignLater')}
            </span>
            <select
              value={form.roomId}
              onChange={(e) => pickRoom(e, (roomId, firstBed, rates) => setForm({
                ...form,
                roomId,
                bedId: firstBed,
                monthlyRent: rates?.monthlyRent ?? form.monthlyRent,
                dailyRate: rates?.dailyRate ?? form.dailyRate,
              }))}
            >
              <option value="">{t('form.noBedYet')}</option>
              {rooms.map((room) => (
                <option key={room.roomId} value={room.roomId} disabled={room.free.length === 0}>
                  {room.roomNumber} ·{' '}
                  {room.free.length === 0
                    ? t('form.roomFull')
                    : t('form.roomFree').replace('{count}', room.free.length)}
                </option>
              ))}
            </select>
          </label>
          {form.roomId && (
            <label>
              {t('form.bed')}
              <select
                value={form.bedId}
                onChange={(e) => setForm({ ...form, bedId: e.target.value })}
              >
                {(rooms.find((room) => room.roomId === form.roomId)?.free || []).map((bed, index) => (
                  <option key={bed.id} value={bed.id}>
                    {bed.bedLabel}{index === 0 ? ` · ${t('form.firstFree')}` : ''}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-mobile:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 compact:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
          <label>
            {t('form.monthlyRent')}
            <input
              required
              type="number"
              min="0"
              step="0.01"
              value={form.monthlyRent}
              onChange={(e) => setForm({ ...form, monthlyRent: e.target.value })}
            />
          </label>
          <label>
            {t('form.dailyRate')}
            <input
              required
              type="number"
              min="0"
              step="0.01"
              value={form.dailyRate}
              onChange={(e) => setForm({ ...form, dailyRate: e.target.value })}
            />
          </label>
        </div>
        <p className="text-[16px] text-text-dim leading-[1.6] mt-[-7px] mx-0 mb-0">
          Rent defaults came from this hostel and can be adjusted for this resident.
          The backend creates the initial prorated and cycle rent records at check-in.
        </p>
        <div className="form-actions flex justify-end pt-[3px]">
          <button
            className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[17px] font-[650] whitespace-nowrap border border-accent-strong text-on-accent bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-mobile:[.page-heading-row>&]:mt-3 max-narrow:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center compact:[.mobile-first-page_.page-heading-row>&]:w-auto compact:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
            disabled={saving}
          >
            {saving ? 'Saving check-in…' : 'Confirm check-in'}
          </button>
        </div>
      </form>
    </section>
  )
}
