import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { translations, SUPPORTED_LANGUAGES } from './translations.js'
import { setFormatterLocale } from '../utils/formatters.js'

const STORAGE_KEY = 'staywise.lang'
const LanguageContext = createContext(null)

function initialLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved && translations[saved]) return saved
    if ((navigator.language || '').toLowerCase().startsWith('te')) return 'te'
  } catch {
    /* localStorage unavailable */
  }
  return 'en'
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(initialLanguage)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      /* ignore */
    }
    document.documentElement.lang = lang
  }, [lang])

  const value = useMemo(() => {
    const dict = translations[lang] || translations.en
    const locale = lang === 'te' ? 'te-IN' : 'en-IN'
    setFormatterLocale(locale)

    const t = (key, vars) => {
      let out = dict[key] ?? translations.en[key] ?? key
      if (vars) {
        out = out.replace(/\{(\w+)\}/g, (match, name) =>
          vars[name] !== undefined && vars[name] !== null ? String(vars[name]) : match,
        )
      }
      return out
    }

    // Translate a backend enum (e.g. OVERDUE) falling back to the raw code
    const translateCode = (code, prefix = 'status') => {
      if (!code) return ''
      const key = `${prefix}.${String(code).toLowerCase()}`
      const value = dict[key] ?? translations.en[key]
      return value ?? String(code)
    }

    return {
      lang,
      locale,
      t,
      translateCode,
      languages: SUPPORTED_LANGUAGES,
      setLang: (next) => {
        if (translations[next]) setLangState(next)
      },
    }
  }, [lang])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLanguage must be used within a LanguageProvider')
  return ctx
}

export function useT() {
  return useLanguage().t
}
