import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../context/AuthContext.jsx'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await login(identifier, password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="min-h-[100vh] bg-[radial-gradient(circle_at_15%_20%,_rgba(135,_203,_149,_0.2),_transparent_31%),_radial-gradient(circle_at_85%_90%,_rgba(71,_133,_91,_0.17),_transparent_32%),_linear-gradient(135deg,_#eaf2e9,_#f8faf7_55%,_#e8f0e8)] grid place-items-center p-6 relative overflow-hidden [&:before]:content-[''] [&:before]:absolute [&:before]:w-100 [&:before]:h-100 [&:before]:border [&:before]:border-[rgba(50,_111,_68,_0.1)] [&:before]:rounded-[50%] [&:before]:[right:-180px] [&:before]:[top:-210px] [&:before]:shadow-[0_0_0_32px_rgba(50,_111,_68,_0.025),_0_0_0_68px_rgba(50,_111,_68,_0.02)]">
      <section className="w-[min(470px,_100%)] [background:white] border border-[rgba(226,_236,_227,_0.9)] rounded-[22px] p-10.5 shadow-[0_25px_75px_rgba(29,_67,_42,_0.12)] [&_h1]:font-serif [&_h1]:text-[38px] [&_h1]:font-medium [&_h1]:mt-2.5 [&_h1]:mx-0 [&_h1]:mb-2 [&_h1]:text-[#183725] max-[760px]:py-7.5 max-[760px]:px-[23px] [&_h1]:tracking-[-1.1px] relative max-[760px]:rounded-[18px] max-[760px]:[&_h1]:text-[33px]">
        <div className="flex items-center gap-2.5 mb-9">
          <span className="h-[39px] w-[39px] rounded-[13px] bg-[linear-gradient(145deg,_#79c489,_#338054)] text-[#fff] grid place-items-center font-serif text-[28px] font-semibold italic leading-[1] shadow-[0_5px_14px_rgba(16,_37,_25,_0.22)]">
            s
          </span>
          <span className="block font-serif font-bold text-[23px] tracking-[-0.8px] leading-[1.1] text-[#f7fbf6]">
            staywise
          </span>
        </div>
        <p className="eyebrow text-[9px] tracking-[1.55px] font-[750] text-[#64836c] mt-0 mx-0 mb-2 [.balance-section-heading_&]:mb-[5px] [.balance-section-heading_&]:text-[#668470]">
          OWNER WORKSPACE
        </p>
        <h1>Welcome back</h1>
        <p className="text-[#77857a] text-[13px] mt-2 mx-0 mb-0 max-[760px]:max-w-82.5 max-[760px]:leading-[1.5] [.confirm-modal>&]:leading-[1.6] [.confirm-modal>&]:mt-0 [.confirm-modal>&]:mx-0 [.confirm-modal>&]:mb-[17px] [.mobile-first-page_&]:text-[13px] [.mobile-first-page_&]:leading-[1.5] [.mobile-first-page_&]:m-0 leading-[1.55] max-w-162.5">
          Sign in to manage your hostels and residents.
        </p>
        <form
          className="mt-[27px] grid gap-[17px] [&_h2]:font-serif [&_h2]:text-[20px] [&_h2]:font-medium [&_h2]:m-0 [&_h2]:text-[#354238] [&_label]:grid [&_label]:gap-1.5 [&_label]:text-[#4b5d50] [&_label]:text-[12px] [&_label]:font-[650] [&_input]:w-full [&_input]:min-h-12 [&_input]:border [&_input]:border-[#dfe8e0] [&_input]:rounded-[9px] [&_input]:py-2 [&_input]:px-2.5 [&_input]:bg-[#fff] [&_input]:text-[#293b2e] [&_input]:[font:inherit] [&_input]:text-[14px] [&_input]:outline-none [&_select]:w-full [&_select]:min-h-11 [&_select]:border [&_select]:border-[#dfe8e0] [&_select]:rounded-[9px] [&_select]:py-2 [&_select]:px-2.5 [&_select]:bg-[#fff] [&_select]:text-[#293b2e] [&_select]:[font:inherit] [&_select]:text-[13px] [&_select]:outline-none [&_textarea]:w-full [&_textarea]:min-h-21 [&_textarea]:border [&_textarea]:border-[#dfe8e0] [&_textarea]:rounded-[9px] [&_textarea]:py-2 [&_textarea]:px-2.5 [&_textarea]:bg-[#fff] [&_textarea]:text-[#293b2e] [&_textarea]:[font:inherit] [&_textarea]:text-[13px] [&_textarea]:outline-none [&_textarea]:[resize:vertical] [&_input:focus]:border-[#75a985] [&_input:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [&_select:focus]:border-[#75a985] [&_select:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [&_textarea:focus]:border-[#75a985] [&_textarea:focus]:shadow-[0_0_0_3px_rgba(89,_151,_105,_0.13)] [.confirm-modal_&_input]:min-h-11 [.confirm-modal_&_input]:border [.confirm-modal_&_input]:border-[#dfe8e0] [.confirm-modal_&_input]:rounded-[9px] [.confirm-modal_&_input]:py-2 [.confirm-modal_&_input]:px-2.5 [.confirm-modal_&_input]:bg-[#fff] [.confirm-modal_&_input]:text-[#293b2e] [.confirm-modal_&_input]:[font:inherit] [.confirm-modal_&_input]:text-[13px] [.confirm-modal_&_select]:min-h-11 [.confirm-modal_&_select]:border [.confirm-modal_&_select]:border-[#dfe8e0] [.confirm-modal_&_select]:rounded-[9px] [.confirm-modal_&_select]:py-2 [.confirm-modal_&_select]:px-2.5 [.confirm-modal_&_select]:bg-[#fff] [.confirm-modal_&_select]:text-[#293b2e] [.confirm-modal_&_select]:[font:inherit] [.confirm-modal_&_select]:text-[13px] [.mobile-first-page_&]:gap-3.5 [.mobile-first-page_&_label]:text-[12px] [.mobile-first-page_&_label]:gap-[7px] [.mobile-first-page_&_input]:min-h-11.5 [.mobile-first-page_&_input]:text-[15px] [.mobile-first-page_&_input]:py-2.5 [.mobile-first-page_&_input]:px-3 [.mobile-first-page_&_select]:min-h-11.5 [.mobile-first-page_&_select]:text-[15px] [.mobile-first-page_&_select]:py-2.5 [.mobile-first-page_&_select]:px-3 [&_input]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_select]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_textarea]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [.confirm-modal_&_input]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [.confirm-modal_&_select]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_input:focus]:[outline:0] [&_select:focus]:[outline:0] [&_textarea:focus]:[outline:0]"
          onSubmit={submit}
        >
          <label>
            Email or phone number
            <input
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
              placeholder="you@example.com or phone"
            />
          </label>
          <label>
            Password
            <input
              autoComplete="current-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          {error && (
            <div
              className="flex items-center justify-between gap-3 border border-[#efd8d2] bg-[#fff6f2] text-[#a34531] rounded-[10px] py-2.5 px-3 text-[12px] border-[#f0d5cc]"
              role="alert"
            >
              {error}
            </div>
          )}
          <button
            className="h-[43px] rounded-[10px] py-0 px-[17px] inline-flex items-center justify-center gap-[7px] text-[12px] font-[650] whitespace-nowrap border border-[#286a45] text-[#fff] bg-[linear-gradient(135deg,_#347d50,_#236442)] shadow-[0_5px_12px_rgba(34,_101,_63,_0.15)] hover:bg-[linear-gradient(135deg,_#286c43,_#1b5535)] max-[760px]:[.page-heading-row>&]:mt-3 max-[430px]:[.page-heading-row>&]:mt-[15px] w-full [.mobile-first-page_.page-heading-row>&]:w-full [.mobile-first-page_.page-heading-row>&]:min-h-12 [.mobile-first-page_.page-heading-row>&]:justify-center [.mobile-first-page_.page-heading-row>&]:m-0 [.mobile-first-page_.form-actions_&]:w-full [.mobile-first-page_.form-actions_&]:min-h-12 [.mobile-first-page_.form-actions_&]:justify-center [.bed-count-form_&]:min-h-11 [.bed-count-form_&]:justify-center min-[700px]:[.mobile-first-page_.page-heading-row>&]:w-auto min-[700px]:[.mobile-first-page_.page-heading-row>&]:min-w-45 hover:shadow-[0_8px_18px_rgba(34,_101,_63,_0.2)] disabled:opacity-[0.58] disabled:shadow-[none] disabled:[cursor:not-allowed] min-h-12 mt-0.5"
            disabled={saving}
          >
            {saving ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="border-t border-t-[#edf1ed] mt-7 mx-0 mb-0 pt-5 text-center text-[#809087] text-[11px]">
          Owner accounts are created by your system administrator.
        </p>
      </section>
    </main>
  )
}
