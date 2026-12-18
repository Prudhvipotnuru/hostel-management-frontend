import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useHostels } from '../context/HostelContext.jsx'

export default function CreateHostelPage() {
  const { createHostel } = useHostels()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '',
    address: '',
    defaultMonthlyRent: '',
    defaultDailyRate: '',
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await createHostel({
        ...form,
        defaultMonthlyRent:
          form.defaultMonthlyRent === '' ? null : Number(form.defaultMonthlyRent),
        defaultDailyRate:
          form.defaultDailyRate === '' ? null : Number(form.defaultDailyRate),
      })
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-content feature-page w-[min(1320px,_100%)] my-0 mx-auto pt-[38px] px-[clamp(20px,_4vw,_54px)] pb-12 flex-1 max-[1100px]:pl-[25px] max-[1100px]:pr-[25px] max-[760px]:pt-[23px] max-[760px]:px-[15px] max-[760px]:pb-8.5 min-[1200px]:pl-14 min-[1200px]:pr-14">
      <div className="page-heading-row flex justify-between items-end mb-6.5 [&_h1]:font-serif [&_h1]:text-[length:clamp(30px,_3vw,_38px)] [&_h1]:tracking-[-1.1px] [&_h1]:font-medium [&_h1]:leading-[1.2] [&_h1]:m-0 [&_h1]:text-[#183725] [.feature-page_&]:mb-[23px] max-[760px]:items-start max-[760px]:gap-3 max-[760px]:[&_h1]:text-[30px] max-[430px]:block [.mobile-first-page_&]:grid [.mobile-first-page_&]:gap-3.5 [.mobile-first-page_&]:items-stretch [.mobile-first-page_&]:mb-4.5 [.mobile-first-page_&_h1]:text-[27px] [.mobile-first-page_&_h1]:mt-0 [.mobile-first-page_&_h1]:mx-0 [.mobile-first-page_&_h1]:mb-1.5 min-[700px]:[.mobile-first-page_&]:flex min-[700px]:[.mobile-first-page_&]:items-end min-[700px]:[.mobile-first-page_&]:justify-between min-[700px]:[.mobile-first-page_&]:gap-5 gap-4.5 max-[760px]:[.feature-page_&]:mb-4.5">
        <div>
          <p className="eyebrow text-[9px] tracking-[1.55px] font-[750] text-[#64836c] mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-[#668470]">
            GET STARTED
          </p>
          <h1>Create your hostel</h1>
          <p className="text-[#77857a] text-[13px] mt-2 mx-0 mb-0 max-[760px]:max-w-82.5 max-[760px]:leading-[1.5] [.confirm-modal>&]:leading-[1.6] [.confirm-modal>&]:mt-0 [.confirm-modal>&]:mx-0 [.confirm-modal>&]:mb-[17px] [.mobile-first-page_&]:text-[13px] [.mobile-first-page_&]:leading-[1.5] [.mobile-first-page_&]:m-0 leading-[1.55] max-w-162.5">
            Set up a hostel workspace. You can add more hostels later.
          </p>
        </div>
      </div>
      <section className="bg-[rgba(255,_255,_255,_0.94)] border border-[var(--line)] rounded-[15px] min-w-0 p-6 mb-[15px] shadow-[var(--shadow)] overflow-hidden [&_h2]:m-0 [&_h2]:text-[#203d2c] [&_h2]:font-serif [&_h2]:text-[22px] [&_h2]:font-medium max-[760px]:rounded-[13px]">
        <form
          className="grid gap-[17px] [&_h2]:font-serif [&_h2]:text-[20px] [&_h2]:font-medium [&_h2]:m-0 [&_h2]:text-[#354238] [&_label]:grid [&_label]:gap-1.5 [&_label]:text-[#4b5d50] [&_label]:text-[11px] [&_label]:font-[650] [&_input]:w-full [&_input]:min-h-11 [&_input]:border [&_input]:border-[#dfe8e0] [&_input]:rounded-[9px] [&_input]:py-2 [&_input]:px-2.5 [&_input]:bg-[#fff] [&_input]:text-[#293b2e] [&_input]:[font:inherit] [&_input]:text-[13px] [&_input]:outline-none [&_select]:w-full [&_select]:min-h-11 [&_select]:border [&_select]:border-[#dfe8e0] [&_select]:rounded-[9px] [&_select]:py-2 [&_select]:px-2.5 [&_select]:bg-[#fff] [&_select]:text-[#293b2e] [&_select]:[font:inherit] [&_select]:text-[13px] [&_select]:outline-none [&_textarea]:w-full [&_textarea]:min-h-21 [&_textarea]:border [&_textarea]:border-[#dfe8e0] [&_textarea]:rounded-[9px] [&_textarea]:py-2 [&_textarea]:px-2.5 [&_textarea]:bg-[#fff] [&_textarea]:text-[#293b2e] [&_textarea]:[font:inherit] [&_textarea]:text-[13px] [&_textarea]:outline-none [&_textarea]:[resize:vertical] [&_input:focus]:border-[#75a985] [&_input:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [&_select:focus]:border-[#75a985] [&_select:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [&_textarea:focus]:border-[#75a985] [&_textarea:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [.confirm-modal_&_input]:min-h-11 [.confirm-modal_&_input]:border [.confirm-modal_&_input]:border-[#dfe8e0] [.confirm-modal_&_input]:rounded-[9px] [.confirm-modal_&_input]:py-2 [.confirm-modal_&_input]:px-2.5 [.confirm-modal_&_input]:bg-[#fff] [.confirm-modal_&_input]:text-[#293b2e] [.confirm-modal_&_input]:[font:inherit] [.confirm-modal_&_input]:text-[13px] [.confirm-modal_&_select]:min-h-11 [.confirm-modal_&_select]:border [.confirm-modal_&_select]:border-[#dfe8e0] [.confirm-modal_&_select]:rounded-[9px] [.confirm-modal_&_select]:py-2 [.confirm-modal_&_select]:px-2.5 [.confirm-modal_&_select]:bg-[#fff] [.confirm-modal_&_select]:text-[#293b2e] [.confirm-modal_&_select]:[font:inherit] [.confirm-modal_&_select]:text-[13px] [.mobile-first-page_&]:gap-3.5 [.mobile-first-page_&_label]:text-[12px] [.mobile-first-page_&_label]:gap-[7px] [.mobile-first-page_&_input]:min-h-11.5 [.mobile-first-page_&_input]:text-[15px] [.mobile-first-page_&_input]:py-2.5 [.mobile-first-page_&_input]:px-3 [.mobile-first-page_&_select]:min-h-11.5 [.mobile-first-page_&_select]:text-[15px] [.mobile-first-page_&_select]:py-2.5 [.mobile-first-page_&_select]:px-3 [&_input]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_select]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_textarea]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [.confirm-modal_&_input]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [.confirm-modal_&_select]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_input:focus]:[outline:0] [&_select:focus]:[outline:0] [&_textarea:focus]:[outline:0]"
          onSubmit={submit}
        >
          <label>
            Hostel name
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Greenview Residency"
            />
          </label>
          <label>
            Address <span className="text-[#a2aaa2] font-normal ml-[3px]">Optional</span>
            <textarea
              rows="2"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Area, city, state"
            />
          </label>
          <div className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[13px] max-[760px]:grid-cols-[1fr] [.mobile-first-page_&]:grid-cols-[1fr] [.mobile-first-page_&]:gap-3 min-[700px]:[.mobile-first-page_&]:grid-cols-[repeat(2,_minmax(0,_1fr))]">
            <label>
              Default monthly rent (₹)
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.defaultMonthlyRent}
                onChange={(e) => setForm({ ...form, defaultMonthlyRent: e.target.value })}
                placeholder="Set later or enter amount"
              />
            </label>
            <label>
              Default daily rate (₹)
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.defaultDailyRate}
                onChange={(e) => setForm({ ...form, defaultDailyRate: e.target.value })}
                placeholder="Used for prorated rent"
              />
            </label>
          </div>
          <p className="text-[11px] text-[#7e8c81] leading-[1.6] mt-[-7px] mx-0 mb-0">
            These amounts prefill each resident’s rent at check-in. You can change them
            for individual residents.
          </p>
          {error && (
            <div
              className="flex items-center justify-between gap-3 border border-[#efd8d2] bg-[#fff6f2] text-[#a34531] rounded-[10px] py-2.5 px-3 text-[12px] border-[#f0d5cc]"
              role="alert"
            >
              {error}
            </div>
          )}
          <div className="form-actions flex justify-end pt-[3px]">
            <button
              className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[12px] font-[650] whitespace-nowrap border border-[#286a45] text-[#fff] bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-[760px]:[.page-heading-row>&]:mt-3 max-[430px]:[.page-heading-row>&]:mt-[15px] [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center min-[700px]:[.mobile-first-page_.page-heading-row>&]:w-auto min-[700px]:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed]"
              disabled={saving}
            >
              {saving ? 'Creating…' : 'Create hostel'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
