import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  AlignLeft,
  Calendar,
  Check,
  ChevronRight,
  Copy,
  Edit,
  LayoutGrid,
  Mail,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Settings,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Zap,
} from 'lucide-react'
import { defaultData, sampleTokenValues, STORAGE_KEY, type Template } from './data'

type View = 'library' | 'admin'
type PreviewMode = 'template' | 'gemini'
type ChannelFilter = 'all' | 'SMS' | 'Email'
type StatusFilter = 'all' | Template['status']

interface DraftVersion {
  subject: string
  body: string
  notes: string
}

interface GeminiHealthResponse {
  ok: boolean
  geminiConfigured: boolean
}

interface GeminiDraftResponse {
  draft?: string
  error?: string
}

const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-transparent bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-white shadow-[0_4px_16px_-4px_var(--brand-glow)] transition-all hover:-translate-y-px hover:brightness-110 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-card)] disabled:cursor-not-allowed disabled:opacity-50'
const btnSecondary =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-input)] px-4 py-2 text-sm font-semibold text-[var(--text-secondary)] transition-all hover:border-[var(--border-hover)] hover:text-[var(--text-primary)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]'
const btnDanger =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--danger-bg)] bg-[var(--danger-bg)] px-4 py-2 text-sm font-semibold text-[var(--danger)] transition-all hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--danger)]'

const levelOptions = ['1-story', '2-story']
const serviceOptions = defaultData.packages
  .map((pkg) => pkg.label)
  .filter((label, index, labels) => labels.indexOf(label) === index)

const templateSignature = (template: Pick<Template, 'name' | 'channel' | 'trigger'>) =>
  `${template.name}::${template.channel}::${template.trigger}`

const mergeDefaultTemplates = (templates: Template[]) => {
  const existing = new Set(templates.map((template) => templateSignature(template)))
  const missingDefaults = defaultData.templates.filter(
    (template) => !existing.has(templateSignature(template)),
  )

  if (missingDefaults.length === 0) {
    return templates
  }

  return [...templates, ...structuredClone(missingDefaults)]
}

const loadTemplates = (): Template[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return structuredClone(defaultData.templates)
    }

    const parsed = JSON.parse(raw) as Partial<typeof defaultData>
    if (Array.isArray(parsed.templates) && parsed.templates.length > 0) {
      return mergeDefaultTemplates(parsed.templates as Template[])
    }
  } catch {
    return structuredClone(defaultData.templates)
  }

  return structuredClone(defaultData.templates)
}

const tokenize = (template: Template | null): string[] => {
  if (!template) {
    return []
  }

  if (template.tokens.length > 0) {
    return template.tokens
  }

  const content = `${template.subject}\n${template.message}`
  const matches = content.match(/{{[^}]+}}/g) ?? []
  return [...new Set(matches)]
}

const normalizeTokenLabel = (token: string) => {
  if (token === '{{levels}}') {
    return 'Levels'
  }

  if (token === '{{service_type}}') {
    return 'Service'
  }

  return token.replace(/[{}]/g, '').replace(/_/g, ' ')
}

const renderTemplate = (input: string, tokenValues: Record<string, string>) => {
  return Object.entries(tokenValues).reduce((result, [token, value]) => {
    const safeValue = value?.trim() ? value : token
    return result.split(token).join(safeValue)
  }, input)
}

const createEmptyTemplate = (category: string): Template => ({
  id: '',
  category,
  channel: 'SMS',
  trigger: '',
  name: '',
  subject: '',
  message: '',
  tokens: [],
  notes: '',
  status: 'Draft',
})

const parseGeminiDraft = (payload: string, fallback: DraftVersion): DraftVersion => {
  const normalized = payload.trim()

  try {
    const parsed = JSON.parse(normalized) as Partial<DraftVersion>
    return {
      subject: parsed.subject?.trim() ?? fallback.subject,
      body: parsed.body?.trim() ?? fallback.body,
      notes: parsed.notes?.trim() ?? '',
    }
  } catch {
    const body = normalized.replace(/^```json|```$/gim, '').trim()
    return {
      subject: fallback.subject,
      body: body || fallback.body,
      notes: 'Gemini returned a plain-text draft instead of JSON, so the original subject was kept.',
    }
  }
}

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('dvs-theme')
    if (saved === 'light' || saved === 'dark') return saved
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
  })
  const [view, setView] = useState<View>('library')
  const [templates, setTemplates] = useState<Template[]>(() => loadTemplates())
  const [selectedId, setSelectedId] = useState<string>('')
  const [favorites, setFavorites] = useState<string[]>([])
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [tokenValues, setTokenValues] = useState<Record<string, string>>(() => ({
    ...sampleTokenValues,
  }))
  const [previewMode, setPreviewMode] = useState<PreviewMode>('template')
  const [copiedState, setCopiedState] = useState<Record<string, boolean>>({})
  const [geminiPrompt, setGeminiPrompt] = useState(
    'Tighten the copy, keep the facts accurate, and make the tone warm, premium, and easy for a homeowner to scan.',
  )
  const [geminiDraft, setGeminiDraft] = useState<DraftVersion | null>(null)
  const [geminiLoading, setGeminiLoading] = useState(false)
  const [geminiError, setGeminiError] = useState('')
  const [geminiConfigured, setGeminiConfigured] = useState(false)
  const [geminiServerReachable, setGeminiServerReachable] = useState(true)
  const [adminMode, setAdminMode] = useState<'create' | 'edit'>('create')
  const [adminForm, setAdminForm] = useState<Template>(() => createEmptyTemplate(defaultData.templates[0]?.category ?? 'General'))
  const [previewBody, setPreviewBody] = useState('')
  const [previewSubject, setPreviewSubject] = useState('')
  const geminiCardRef = useRef<HTMLDivElement>(null)
  const admMsgRef = useRef<HTMLTextAreaElement>(null)
  const admSubjectRef = useRef<HTMLInputElement>(null)
  const [activeAdminField, setActiveAdminField] = useState<'subject' | 'message'>('message')

  const geminiEnabled = geminiServerReachable && geminiConfigured

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...defaultData,
        templates,
      }),
    )
  }, [templates])

  useEffect(() => {
    let active = true

    const checkGeminiHealth = async () => {
      try {
        const response = await fetch('/api/health')
        if (!response.ok) {
          throw new Error('Gemini health check failed.')
        }

        const payload = (await response.json()) as GeminiHealthResponse
        if (!active) {
          return
        }

        setGeminiServerReachable(Boolean(payload.ok))
        setGeminiConfigured(Boolean(payload.geminiConfigured))
      } catch {
        if (!active) {
          return
        }

        setGeminiServerReachable(false)
        setGeminiConfigured(false)
      }
    }

    void checkGeminiHealth()

    return () => {
      active = false
    }
  }, [])

  // Apply theme to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('dvs-theme', theme)
  }, [theme])

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))

  const categories = useMemo(() => {
    const unique = [...new Set(templates.map((template) => template.category))]
    return unique.sort((left, right) => left.localeCompare(right))
  }, [templates])

  const currentSelectedId = useMemo(() => {
    if (selectedId && templates.some((template) => template.id === selectedId)) {
      return selectedId
    }

    return templates[0]?.id ?? ''
  }, [selectedId, templates])

  const selectedTemplate = useMemo(
    () => templates.find((template) => template.id === currentSelectedId) ?? null,
    [currentSelectedId, templates],
  )

  const templateTokens = useMemo(() => tokenize(selectedTemplate), [selectedTemplate])

  const filteredTemplates = useMemo(() => {
    const query = search.trim().toLowerCase()

    return templates
      .filter((template) => {
        const matchesCategory = categoryFilter === 'all' || template.category === categoryFilter
        const matchesChannel = channelFilter === 'all' || template.channel === channelFilter
        const matchesStatus = statusFilter === 'all' || template.status === statusFilter
        const haystack = `${template.name} ${template.trigger} ${template.subject} ${template.message}`.toLowerCase()
        const matchesSearch = !query || haystack.includes(query)
        return matchesCategory && matchesChannel && matchesStatus && matchesSearch
      })
      .sort((left, right) => {
        const leftScore = favorites.includes(left.id) ? 1 : 0
        const rightScore = favorites.includes(right.id) ? 1 : 0
        if (leftScore !== rightScore) {
          return rightScore - leftScore
        }

        return left.name.localeCompare(right.name)
      })
  }, [categoryFilter, channelFilter, favorites, search, statusFilter, templates])

  const renderedDraft = useMemo<DraftVersion>(() => {
    if (!selectedTemplate) {
      return { subject: '', body: '', notes: '' }
    }

    return {
      subject: renderTemplate(selectedTemplate.subject, tokenValues),
      body: renderTemplate(selectedTemplate.message, tokenValues),
      notes: '',
    }
  }, [selectedTemplate, tokenValues])

  const activeDraft = previewMode === 'gemini' && geminiDraft ? geminiDraft : renderedDraft

  // Sync editable preview when template/tokens change
  useEffect(() => {
    setPreviewBody(renderedDraft.body)
    setPreviewSubject(renderedDraft.subject)
  }, [renderedDraft])

  // Sync editable preview when a new Gemini draft arrives
  useEffect(() => {
    if (geminiDraft) {
      setPreviewBody(geminiDraft.body)
      setPreviewSubject(geminiDraft.subject)
    }
  }, [geminiDraft])

  const scrollToGemini = () => {
    setView('library')
    window.setTimeout(() => {
      geminiCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }, 60)
  }

  const resetGemini = () => {
    setGeminiDraft(null)
    setGeminiError('')
    setPreviewMode('template')
    setPreviewBody(renderedDraft.body)
    setPreviewSubject(renderedDraft.subject)
  }

  const selectTemplate = (id: string) => {
    setSelectedId(id)
    setCopiedState({})
    resetGemini()
  }

  const toggleFavorite = (id: string) => {
    setFavorites((current) =>
      current.includes(id) ? current.filter((favoriteId) => favoriteId !== id) : [...current, id],
    )
  }

  const updateToken = (token: string, value: string) => {
    setTokenValues((current) => ({
      ...current,
      [token]: value,
    }))
    resetGemini()
  }

  const handlePreviewBodyChange = (val: string) => {
    setPreviewBody(val)
    if (previewMode === 'gemini' && geminiDraft) {
      setGeminiDraft((d) => (d ? { ...d, body: val } : d))
    }
  }

  const handlePreviewSubjectChange = (val: string) => {
    setPreviewSubject(val)
    if (previewMode === 'gemini' && geminiDraft) {
      setGeminiDraft((d) => (d ? { ...d, subject: val } : d))
    }
  }

  const markCopied = async (key: string, value: string) => {
    await navigator.clipboard.writeText(value)
    setCopiedState((current) => ({ ...current, [key]: true }))
    window.setTimeout(() => {
      setCopiedState((current) => ({ ...current, [key]: false }))
    }, 1600)
  }

  const generateWithGemini = async () => {
    if (!selectedTemplate || !geminiEnabled) {
      return
    }

    setGeminiLoading(true)
    setGeminiError('')

    try {
      const response = await fetch('/api/gemini/refine', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          channel: selectedTemplate.channel,
          templateName: selectedTemplate.name,
          renderedSubject: previewSubject,
          renderedBody: previewBody,
          instructions: geminiPrompt,
          selectedLevel: tokenValues['{{levels}}'],
          selectedService: tokenValues['{{service_type}}'],
        }),
      })

      const payload = (await response.json()) as GeminiDraftResponse
      if (!response.ok) {
        throw new Error(payload.error ?? 'Gemini request failed.')
      }

      const rawText = payload.draft ?? ''
      if (!rawText.trim()) {
        throw new Error('Gemini returned an empty draft.')
      }

      const nextDraft = parseGeminiDraft(rawText, renderedDraft)
      setGeminiDraft(nextDraft)
      setPreviewMode('gemini')
    } catch (error) {
      setGeminiError(error instanceof Error ? error.message : 'Gemini request failed.')
    } finally {
      setGeminiLoading(false)
    }
  }

  const launchEmailDraft = () => {
    const subject = encodeURIComponent(previewSubject)
    const body = encodeURIComponent(previewBody)
    window.location.href = `mailto:?subject=${subject}&body=${body}`
  }

  const insertToken = (token: string) => {
    const el: HTMLInputElement | HTMLTextAreaElement | null =
      activeAdminField === 'subject' ? admSubjectRef.current : admMsgRef.current
    if (!el) return
    const start = el.selectionStart ?? el.value.length
    const end = el.selectionEnd ?? el.value.length
    const next = el.value.slice(0, start) + token + el.value.slice(end)
    if (activeAdminField === 'subject') {
      setAdminForm((c) => ({ ...c, subject: next }))
    } else {
      setAdminForm((c) => ({ ...c, message: next }))
    }
    window.setTimeout(() => {
      el.focus()
      const pos = start + token.length
      el.setSelectionRange(pos, pos)
    }, 0)
  }

  const submitAdminForm = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const payload: Template = {
      ...adminForm,
      id: adminMode === 'edit' ? adminForm.id : crypto.randomUUID(),
      tokens: [...new Set((`${adminForm.subject}\n${adminForm.message}`.match(/{{[^}]+}}/g) ?? []))],
    }

    setTemplates((current) => {
      if (adminMode === 'edit') {
        return current.map((template) => (template.id === payload.id ? payload : template))
      }

      return [payload, ...current]
    })

    setAdminMode('create')
    setAdminForm(createEmptyTemplate(categories[0] ?? 'General'))
  }

  const editTemplate = (template: Template) => {
    setView('admin')
    setAdminMode('edit')
    setAdminForm(template)
  }

  const deleteTemplate = (id: string) => {
    if (!window.confirm('Delete this template? This cannot be undone.')) {
      return
    }

    setTemplates((current) => current.filter((template) => template.id !== id))
    if (adminForm.id === id) {
      setAdminMode('create')
      setAdminForm(createEmptyTemplate(categories[0] ?? 'General'))
    }
  }

  const totalTemplates = templates.length
  const emailTemplates = templates.filter((t) => t.channel === 'Email').length
  const activeTemplates = templates.filter((t) => t.status === 'Active').length
  const smsTemplates = templates.filter((t) => t.channel === 'SMS').length

  /* ─── STATUS BADGE helper ─── */
  const statusBadge = (status: string) => {
    const map: Record<string, string> = {
      Active: 'chip badge-active',
      Draft: 'chip badge-draft',
      Archived: 'chip badge-archived',
    }
    return map[status] ?? 'chip'
  }

  const channelBadge = (ch: 'SMS' | 'Email') =>
    ch === 'Email' ? 'chip badge-email' : 'chip badge-sms'

  return (
    <div
      className="relative flex min-h-screen"
      style={{ background: 'var(--bg-app)', color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}
    >
      {/* ── Ambient background glow ─────────────────────────────────── */}
      <div
        aria-hidden
        style={{
          position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0,
          background: 'radial-gradient(ellipse 900px 600px at 15% -5%, var(--brand-glow) 0%, transparent 65%)',
        }}
      />

      {/* ══════════════════════════════════════════════════════════════
          SIDEBAR
      ══════════════════════════════════════════════════════════════ */}
      <aside
        style={{
          width: 272,
          minWidth: 272,
          background: 'var(--bg-sidebar)',
          borderRight: '1.5px solid var(--border-default)',
          boxShadow: 'var(--shadow-sidebar)',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 10,
          position: 'sticky',
          top: 0,
          height: '100vh',
          overflowY: 'auto',
        }}
      >
        {/* Logo / Brand */}
        <div style={{ padding: '24px 20px 20px', borderBottom: '1.5px solid var(--divider)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{
                width: 36, height: 36, borderRadius: 10,
                background: 'var(--brand-glow)',
                border: '1.5px solid rgba(59,130,246,0.3)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'var(--brand-light)',
                flexShrink: 0,
              }}>
                <MessageSquare size={16} />
              </div>
              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                  West Valley
                </div>
                <div style={{ fontSize: '0.975rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2, marginTop: 1 }}>
                  Dispatch Studio
                </div>
              </div>
            </div>
            {/* Theme toggle */}
            <button
              className="theme-toggle"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            </button>
          </div>
        </div>

        {/* Stats row */}
        <div style={{ padding: '16px 20px', borderBottom: '1.5px solid var(--divider)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
            {[
              { label: 'Total', value: totalTemplates },
              { label: 'Active', value: activeTemplates },
              { label: 'Email', value: emailTemplates },
            ].map((stat) => (
              <div key={stat.label} style={{
                background: 'var(--bg-input)',
                border: '1.5px solid var(--border-default)',
                borderRadius: 10, padding: '10px 8px', textAlign: 'center',
              }}>
                <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>
                  {stat.value}
                </div>
                <div style={{ fontSize: '0.65rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: 4 }}>
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Navigation */}
        <nav style={{ padding: '12px 12px' }}>
          <div style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.1em', padding: '4px 8px 8px' }}>
            Navigation
          </div>
          <button
            type="button"
            onClick={() => setView('library')}
            className={`nav-item ${view === 'library' ? 'nav-item-active' : ''}`}
          >
            <LayoutGrid size={16} />
            <span>Template Library</span>
            {view === 'library' && <ChevronRight size={13} style={{ marginLeft: 'auto', opacity: 0.5 }} />}
          </button>
          <button
            type="button"
            onClick={() => setView('admin')}
            className={`nav-item ${view === 'admin' ? 'nav-item-gold-active' : ''}`}
            style={view === 'admin' ? { color: 'var(--gold-light)' } : {}}
          >
            <Settings size={16} />
            <span>Admin Editor</span>
            {view === 'admin' && <ChevronRight size={13} style={{ marginLeft: 'auto', opacity: 0.5 }} />}
          </button>
          <button
            type="button"
            onClick={scrollToGemini}
            className="nav-item"
          >
            <Sparkles size={16} style={{ color: 'var(--gold)' }} />
            <span style={{ color: 'var(--gold-light)' }}>Gemini Compose</span>
            <ChevronRight size={13} style={{ marginLeft: 'auto', opacity: 0.5 }} />
          </button>
        </nav>

        {/* Gemini Status */}
        <div style={{ margin: '0 12px', borderRadius: 12, border: '1.5px solid var(--border-default)', background: 'var(--bg-input)', padding: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={14} style={{ color: geminiEnabled ? 'var(--success)' : 'var(--gold)' }} />
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>Gemini AI</span>
            </div>
            <span className={`chip ${geminiEnabled ? 'badge-active' : 'badge-draft'}`}>
              {geminiEnabled ? 'Ready' : geminiServerReachable ? 'Setup' : 'Offline'}
            </span>
          </div>
          <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 8, lineHeight: 1.5 }}>
            {geminiEnabled ? 'Backend connected. AI drafting enabled.' : geminiServerReachable ? 'Add GEMINI_API_KEY to .env' : 'Run npm run dev to start backend.'}
          </p>
        </div>

        {/* Quick Reference */}
        <div style={{ margin: '12px 12px 20px', borderRadius: 12, border: '1.5px solid var(--border-default)', background: 'var(--bg-input)', padding: '14px', marginTop: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 12 }}>
            <Calendar size={13} style={{ color: 'var(--gold-light)' }} />
            <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.09em', color: 'var(--text-muted)' }}>Quick Reference</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {defaultData.businessInfo.slice(0, 4).map((item) => (
              <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{item.label}</span>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-primary)', fontWeight: 600, textAlign: 'right', maxWidth: 120 }}>{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* ══════════════════════════════════════════════════════════════
          MAIN CONTENT
      ══════════════════════════════════════════════════════════════ */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, position: 'relative', zIndex: 1 }}>

        {/* Top bar */}
        <header style={{
          height: 60,
          borderBottom: '1.5px solid var(--divider)',
          background: 'var(--bg-sidebar)',
          display: 'flex',
          alignItems: 'center',
          padding: '0 28px',
          gap: 12,
          flexShrink: 0,
          position: 'sticky',
          top: 0,
          zIndex: 9,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {view === 'library' ? <LayoutGrid size={15} style={{ color: 'var(--brand-light)' }} /> : <Settings size={15} style={{ color: 'var(--gold-light)' }} />}
            <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              {view === 'library' ? 'Template Library' : 'Admin Editor'}
            </span>
          </div>
          <span style={{ color: 'var(--border-hover)', fontSize: '0.8rem', margin: '0 2px' }}>/</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {view === 'library' ? 'Browse, filter, and personalize message templates' : 'Create, edit, and manage templates'}
          </span>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
            <span className="chip">
              <Zap size={10} style={{ color: 'var(--gold)' }} />
              {filteredTemplates.length} result{filteredTemplates.length !== 1 ? 's' : ''}
            </span>
          </div>
        </header>

        {/* Page content */}
        <main style={{ flex: 1, overflowY: 'auto', padding: '28px 28px 40px' }}>

          {view === 'library' ? (
            /* ═══════════════════ LIBRARY VIEW ═══════════════════ */
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(340px, 1fr) minmax(380px, 1.1fr)', gap: 24, alignItems: 'start' }}>

              {/* LEFT — Filter + Template List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

                {/* Filter card */}
                <div className="card animate-fade-in-up" style={{ padding: '20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                    <h2 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                      Filter Templates
                    </h2>
                    <span className="chip">{filteredTemplates.length} showing</span>
                  </div>

                  {/* Search */}
                  <div style={{ position: 'relative', marginBottom: 14 }}>
                    <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)', pointerEvents: 'none' }} />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search by name, trigger, or message…"
                      style={{ paddingLeft: 34 }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                    <div>
                      <label htmlFor="cat-filter">Category</label>
                      <select id="cat-filter" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                        <option value="all">All</option>
                        {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="ch-filter">Channel</label>
                      <select id="ch-filter" value={channelFilter} onChange={(e) => setChannelFilter(e.target.value as ChannelFilter)}>
                        <option value="all">All</option>
                        <option value="SMS">SMS</option>
                        <option value="Email">Email</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="st-filter">Status</label>
                      <select id="st-filter" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}>
                        <option value="all">All</option>
                        <option value="Active">Active</option>
                        <option value="Draft">Draft</option>
                        <option value="Archived">Archived</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Template list */}
                <div className="card animate-fade-in-up" style={{ padding: '20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                    <h2 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                      Results
                    </h2>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Favorites pinned at top</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {filteredTemplates.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
                        <AlignLeft size={32} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
                        <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>No templates match</div>
                        <div style={{ fontSize: '0.8rem', marginTop: 4 }}>Adjust the filters above to expand the list.</div>
                      </div>
                    ) : (
                      filteredTemplates.map((tpl, i) => (
                        <article
                          key={tpl.id}
                          onClick={() => selectTemplate(tpl.id)}
                          className={`card animate-fade-in-up ${currentSelectedId === tpl.id ? 'card-selected' : ''}`}
                          style={{
                            padding: '14px 16px',
                            cursor: 'pointer',
                            animationDelay: `${i * 0.035}s`,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                                <span className={channelBadge(tpl.channel)}>{tpl.channel}</span>
                                <span className={statusBadge(tpl.status)}>{tpl.status}</span>
                                <span className="chip" style={{ borderColor: 'transparent', background: 'transparent', color: 'var(--text-dim)', padding: '4px 0' }}>
                                  {tpl.category}
                                </span>
                              </div>
                              <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
                                {tpl.name}
                              </h4>
                              <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.5,
                                overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' as const }}>
                                {tpl.trigger}
                              </p>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8, flexShrink: 0 }}>
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); toggleFavorite(tpl.id) }}
                                aria-label={`Favorite ${tpl.name}`}
                                style={{
                                  background: 'none', border: 'none', padding: 4, cursor: 'pointer',
                                  color: favorites.includes(tpl.id) ? 'var(--gold)' : 'var(--text-dim)',
                                  transition: 'color 0.2s',
                                }}
                              >
                                <Star size={15} fill={favorites.includes(tpl.id) ? 'currentColor' : 'none'} />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); editTemplate(tpl) }}
                                className={btnSecondary}
                                style={{ padding: '5px 10px', fontSize: '0.75rem' }}
                              >
                                <Edit size={12} /> Edit
                              </button>
                            </div>
                          </div>

                          {/* Message preview strip */}
                          <div style={{
                            marginTop: 10,
                            padding: '10px 12px',
                            background: 'var(--bg-input)',
                            borderRadius: 8,
                            fontSize: '0.77rem',
                            color: 'var(--text-secondary)',
                            lineHeight: 1.55,
                            overflow: 'hidden',
                            display: '-webkit-box',
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: 'vertical' as const,
                          }}>
                            {tpl.subject ? `${tpl.subject} — ` : ''}{tpl.message}
                          </div>
                        </article>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* RIGHT — Personalizer + Preview + Gemini */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20, position: 'sticky', top: 88 }}>

                {/* Personalizer */}
                <div className="card animate-fade-in-up" style={{ padding: '20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                    <h2 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                      Personalizer
                    </h2>
                    <span className="chip">Live preview</span>
                  </div>

                  {/* Context pills */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16 }}>
                    <div style={{ background: 'var(--bg-input)', border: '1.5px solid var(--border-default)', borderRadius: 10, padding: '10px 12px' }}>
                      <div style={{ fontSize: '0.65rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.09em', color: 'var(--text-dim)', marginBottom: 4 }}>Template</div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.3,
                        overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' as const }}>
                        {selectedTemplate?.name ?? <span style={{ color: 'var(--text-dim)' }}>None selected</span>}
                      </div>
                    </div>
                    <div style={{ background: 'var(--bg-input)', border: '1.5px solid var(--border-default)', borderRadius: 10, padding: '10px 12px' }}>
                      <div style={{ fontSize: '0.65rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.09em', color: 'var(--text-dim)', marginBottom: 4 }}>Service</div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.3,
                        overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' as const }}>
                        {tokenValues['{{service_type}}']}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div>
                      <label htmlFor="sel-template">Selected Template</label>
                      <select id="sel-template" value={currentSelectedId} onChange={(e) => selectTemplate(e.target.value)}>
                        {templates.slice().sort((a, b) => a.name.localeCompare(b.name)).map((t) => (
                          <option key={t.id} value={t.id}>{t.name} ({t.channel})</option>
                        ))}
                      </select>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 10 }}>
                      <div>
                        <label htmlFor="sel-levels">Levels</label>
                        <select id="sel-levels" value={tokenValues['{{levels}}']} onChange={(e) => updateToken('{{levels}}', e.target.value)}>
                          {levelOptions.map((l) => <option key={l} value={l}>{l}</option>)}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="sel-service">Service</label>
                        <select id="sel-service" value={tokenValues['{{service_type}}']} onChange={(e) => updateToken('{{service_type}}', e.target.value)}>
                          {serviceOptions.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </div>
                    </div>

                    {/* Custom token inputs */}
                    {templateTokens.filter((tok) => !['{{levels}}', '{{service_type}}'].includes(tok)).length > 0 && (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        {templateTokens
                          .filter((tok) => !['{{levels}}', '{{service_type}}'].includes(tok))
                          .map((tok) => (
                            <div key={tok}>
                              <label htmlFor={tok}>{normalizeTokenLabel(tok)}</label>
                              <input
                                id={tok}
                                type="text"
                                value={tokenValues[tok] ?? ''}
                                onChange={(e) => updateToken(tok, e.target.value)}
                                placeholder={normalizeTokenLabel(tok)}
                              />
                            </div>
                          ))}
                      </div>
                    )}

                    {templateTokens.length === 0 && (
                      <div style={{ background: 'var(--success-bg)', border: '1.5px solid transparent', borderRadius: 10, padding: '10px 13px', fontSize: '0.8rem', color: 'var(--success)' }}>
                        No tokens — preview is ready as-is.
                      </div>
                    )}
                  </div>
                </div>

                {/* Preview */}
                <div className="card animate-fade-in-up" style={{ padding: '20px', animationDelay: '0.06s' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                    <h2 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                      Preview
                    </h2>
                    {/* Tab switcher */}
                    <div style={{ display: 'flex', background: 'var(--bg-input)', border: '1.5px solid var(--border-default)', borderRadius: 10, padding: 3, gap: 2 }}>
                      {(['template', 'gemini'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => mode === 'gemini' && geminiDraft ? setPreviewMode('gemini') : mode === 'template' ? setPreviewMode('template') : undefined}
                          style={{
                            padding: '5px 12px',
                            borderRadius: 7,
                            border: 'none',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            textTransform: 'capitalize',
                            letterSpacing: '0.04em',
                            cursor: mode === 'gemini' && !geminiDraft ? 'not-allowed' : 'pointer',
                            opacity: mode === 'gemini' && !geminiDraft ? 0.4 : 1,
                            background: previewMode === mode
                              ? mode === 'gemini' ? 'var(--gold)' : 'var(--brand)'
                              : 'transparent',
                            color: previewMode === mode ? '#fff' : 'var(--text-muted)',
                            transition: 'all 0.18s',
                          }}
                        >
                          {mode === 'gemini' ? <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Sparkles size={11} /> Gemini</span> : 'Template'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Subject line — editable */}
                  {selectedTemplate?.channel === 'Email' && (
                    <div style={{ marginBottom: 12 }}>
                      <label htmlFor="preview-subject">
                        Subject <span style={{ color: 'var(--brand-light)', fontWeight: 400, textTransform: 'none', letterSpacing: 0, fontSize: '0.65rem' }}>· editable</span>
                      </label>
                      <input
                        id="preview-subject"
                        type="text"
                        value={previewSubject}
                        onChange={(e) => handlePreviewSubjectChange(e.target.value)}
                        placeholder="(no subject)"
                        style={{ fontWeight: 600 }}
                      />
                    </div>
                  )}

                  {/* Body — editable */}
                  <div>
                    <label htmlFor="preview-body">
                      Body <span style={{ color: 'var(--brand-light)', fontWeight: 400, textTransform: 'none', letterSpacing: 0, fontSize: '0.65rem' }}>· editable</span>
                    </label>
                    <textarea
                      id="preview-body"
                      className="preview-pane"
                      value={previewBody}
                      onChange={(e) => handlePreviewBodyChange(e.target.value)}
                      placeholder="Choose a template to preview the message."
                      style={{ minHeight: 200, resize: 'vertical', width: '100%', fontFamily: 'var(--font-sans)', marginBottom: 0 }}
                    />
                  </div>

                  {/* Gemini notes banner */}
                  {activeDraft.notes && (
                    <div style={{
                      marginTop: 10,
                      background: 'var(--gold-glow)',
                      border: '1.5px solid rgba(245,158,11,0.2)',
                      borderRadius: 10,
                      padding: '10px 13px',
                      fontSize: '0.8rem',
                      color: 'var(--gold-text)',
                    }}>
                      {activeDraft.notes}
                    </div>
                  )}

                  {/* Actions */}
                  <div style={{ marginTop: 14, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <button type="button" onClick={() => markCopied('body', previewBody)} className={btnPrimary}>
                      {copiedState.body ? <Check size={14} /> : <Copy size={14} />}
                      {copiedState.body ? 'Copied!' : 'Copy body'}
                    </button>
                    {selectedTemplate?.channel === 'Email' && (
                      <>
                        <button type="button" onClick={() => markCopied('subject', previewSubject)} className={btnSecondary}>
                          {copiedState.subject ? <Check size={14} /> : <Copy size={14} />} Copy subject
                        </button>
                        <button type="button" onClick={launchEmailDraft} className={btnSecondary}>
                          <Mail size={14} /> Open in email
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Gemini Compose */}
                <div ref={geminiCardRef} className="card animate-fade-in-up" style={{ padding: '20px', animationDelay: '0.1s' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Sparkles size={15} style={{ color: 'var(--gold)' }} />
                      <h2 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                        Gemini Compose
                      </h2>
                    </div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <a
                        href="https://gemini.google.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className={btnSecondary}
                        style={{ padding: '5px 10px', fontSize: '0.75rem', textDecoration: 'none' }}
                      >
                        <Zap size={12} /> Open Gemini
                      </a>
                      <span className={`chip ${geminiEnabled ? 'badge-active' : 'badge-draft'}`}>
                        {geminiEnabled ? 'Connected' : geminiServerReachable ? 'Add key' : 'Offline'}
                      </span>
                    </div>
                  </div>

                  <div style={{ marginBottom: 12 }}>
                    <label htmlFor="gem-prompt">Instructions for Gemini</label>
                    <textarea
                      id="gem-prompt"
                      value={geminiPrompt}
                      onChange={(e) => setGeminiPrompt(e.target.value)}
                      placeholder="Tell Gemini how to improve this draft."
                      rows={3}
                      style={{ minHeight: 80 }}
                    />
                  </div>

                  {!geminiEnabled && (
                    <div style={{ background: 'var(--warning-bg)', border: '1.5px solid transparent', borderRadius: 10, padding: '10px 13px', fontSize: '0.8rem', color: 'var(--warning)', marginBottom: 12 }}>
                      {geminiServerReachable ? 'Add GEMINI_API_KEY to .env and restart. ' : 'Start the app with npm run dev to enable the backend. '}
                    </div>
                  )}

                  {geminiError && (
                    <div style={{ background: 'var(--danger-bg)', border: '1.5px solid transparent', borderRadius: 10, padding: '10px 13px', fontSize: '0.8rem', color: 'var(--danger)', marginBottom: 12 }}>
                      {geminiError}
                    </div>
                  )}

                  {geminiDraft && (
                    <div style={{ fontSize: '0.76rem', color: 'var(--gold-text)', marginBottom: 10, background: 'var(--gold-glow)', borderRadius: 8, padding: '8px 12px', border: '1px solid rgba(245,158,11,0.15)', lineHeight: 1.5 }}>
                      <Sparkles size={11} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }} />
                      Gemini will refine from the current preview. Edit the body above to guide the next pass.
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={generateWithGemini}
                      disabled={!geminiEnabled || geminiLoading || !selectedTemplate}
                      className={btnPrimary}
                      style={{ background: 'var(--gold)', boxShadow: '0 4px 16px -4px var(--gold-glow)' }}
                    >
                      <Sparkles size={14} />
                      {geminiLoading ? 'Generating…' : geminiDraft ? 'Refine Again' : 'Generate Gemini Draft'}
                    </button>
                    {geminiDraft && (
                      <button type="button" onClick={resetGemini} className={btnSecondary}>
                        Reset AI draft
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* ═══════════════════ ADMIN VIEW ═══════════════════ */
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(340px, 1fr) minmax(420px, 1.2fr)', gap: 24, alignItems: 'start' }}>

              {/* Form */}
              <div className="card animate-fade-in-up" style={{ padding: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                  <div>
                    <div style={{ fontSize: '0.65rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-dim)', marginBottom: 4 }}>
                      {adminMode === 'edit' ? 'Editing' : 'Creating'}
                    </div>
                    <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {adminMode === 'edit' ? adminForm.name || 'Edit Template' : 'New Template'}
                    </h2>
                  </div>
                  {adminMode === 'edit' && (
                    <button
                      type="button"
                      onClick={() => { setAdminMode('create'); setAdminForm(createEmptyTemplate(categories[0] ?? 'General')) }}
                      className={btnSecondary}
                    >
                      <Plus size={14} /> New
                    </button>
                  )}
                </div>

                <form onSubmit={submitAdminForm} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <label htmlFor="adm-name">Template name *</label>
                      <input id="adm-name" type="text" value={adminForm.name}
                        onChange={(e) => setAdminForm((c) => ({ ...c, name: e.target.value }))}
                        placeholder="Review Request – Email" required />
                    </div>
                    <div>
                      <label htmlFor="adm-cat">Category</label>
                      <select id="adm-cat" value={adminForm.category}
                        onChange={(e) => setAdminForm((c) => ({ ...c, category: e.target.value }))}>
                        {categories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="adm-trigger">Trigger</label>
                      <input id="adm-trigger" type="text" value={adminForm.trigger}
                        onChange={(e) => setAdminForm((c) => ({ ...c, trigger: e.target.value }))}
                        placeholder="When to send this" />
                    </div>
                    <div>
                      <label htmlFor="adm-channel">Channel</label>
                      <select id="adm-channel" value={adminForm.channel}
                        onChange={(e) => setAdminForm((c) => ({ ...c, channel: e.target.value as Template['channel'] }))}>
                        <option value="SMS">SMS</option>
                        <option value="Email">Email</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="adm-status">Status</label>
                      <select id="adm-status" value={adminForm.status}
                        onChange={(e) => setAdminForm((c) => ({ ...c, status: e.target.value as Template['status'] }))}>
                        <option value="Active">Active</option>
                        <option value="Draft">Draft</option>
                        <option value="Archived">Archived</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="adm-subject">Subject <span style={{ color: 'var(--text-dim)', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(email only)</span></label>
                    <input
                      ref={admSubjectRef}
                      id="adm-subject"
                      type="text"
                      value={adminForm.subject}
                      onFocus={() => setActiveAdminField('subject')}
                      onChange={(e) => setAdminForm((c) => ({ ...c, subject: e.target.value }))}
                      placeholder="Email subject line" />
                  </div>

                  {/* Token quick-insert palette */}
                  <div style={{ background: 'var(--bg-input)', border: '1.5px solid var(--border-default)', borderRadius: 12, padding: '14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                      <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-dim)' }}>
                        Insert Variable
                      </div>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        inserting into{' '}
                        <span style={{ fontWeight: 700, color: activeAdminField === 'subject' ? 'var(--brand-light)' : 'var(--text-primary)' }}>
                          {activeAdminField === 'subject' ? 'Subject' : 'Message'}
                        </span>
                        {' '}— click inside the field to switch
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {defaultData.tokens.map((t) => (
                        <button
                          key={t.token}
                          type="button"
                          title={`${t.meaning}${t.example ? ` · e.g. "${t.example}"` : ''}${t.notes ? ` · ${t.notes}` : ''}`}
                          onClick={() => insertToken(t.token)}
                          className={btnSecondary}
                          style={{ padding: '4px 10px', fontSize: '0.72rem', fontFamily: 'monospace', letterSpacing: 0, fontWeight: 700 }}
                        >
                          {t.token}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="adm-msg">Message *</label>
                    <textarea
                      ref={admMsgRef}
                      id="adm-msg"
                      value={adminForm.message}
                      onFocus={() => setActiveAdminField('message')}
                      onChange={(e) => setAdminForm((c) => ({ ...c, message: e.target.value }))}
                      placeholder="Use tokens like {{first_name}} or {{service_type}}."
                      rows={7}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="adm-notes">Internal notes</label>
                    <textarea id="adm-notes" value={adminForm.notes}
                      onChange={(e) => setAdminForm((c) => ({ ...c, notes: e.target.value }))}
                      rows={2} placeholder="Notes visible only to your team" />
                  </div>

                  {/* Detected tokens */}
                  {(() => {
                    const detected = [...new Set((`${adminForm.subject}\n${adminForm.message}`.match(/{{[^}]+}}/g) ?? []))] as string[]
                    return detected.length > 0 ? (
                      <div style={{ background: 'var(--bg-input)', borderRadius: 10, padding: '12px 14px', border: '1.5px solid var(--border-default)' }}>
                        <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-dim)', marginBottom: 8 }}>
                          Detected tokens
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {detected.map((tok) => (
                            <span key={tok} className="chip" style={{ fontFamily: 'monospace', fontSize: '0.72rem', fontWeight: 600 }}>{tok}</span>
                          ))}
                        </div>
                      </div>
                    ) : null
                  })()}

                  <div style={{ display: 'flex', gap: 8, paddingTop: 4 }}>
                    <button type="submit" className={btnPrimary}>
                      <Check size={14} /> {adminMode === 'edit' ? 'Save changes' : 'Create template'}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setAdminMode('create'); setAdminForm(createEmptyTemplate(categories[0] ?? 'General')) }}
                      className={btnSecondary}
                    >
                      Reset form
                    </button>
                  </div>
                </form>
              </div>

              {/* Table */}
              <div className="card animate-fade-in-up" style={{ padding: '24px', animationDelay: '0.06s' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                  <h2 style={{ margin: 0, fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    All Templates
                  </h2>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <span className="chip badge-email"><Mail size={10} /> {emailTemplates}</span>
                    <span className="chip badge-sms"><MessageSquare size={10} /> {smsTemplates}</span>
                  </div>
                </div>
                <div style={{ overflowX: 'auto', borderRadius: 12, border: '1.5px solid var(--border-default)', overflow: 'hidden' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Channel</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {templates.map((tpl) => (
                        <tr key={tpl.id}>
                          <td>
                            <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.85rem' }}>{tpl.name}</div>
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: 2, lineHeight: 1.4 }}>
                              {tpl.category}{tpl.trigger ? ` · ${tpl.trigger}` : ''}
                            </div>
                          </td>
                          <td><span className={channelBadge(tpl.channel)}>{tpl.channel}</span></td>
                          <td><span className={statusBadge(tpl.status)}>{tpl.status}</span></td>
                          <td>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button type="button" onClick={() => editTemplate(tpl)} className={btnSecondary} style={{ padding: '5px 10px', fontSize: '0.75rem' }}>
                                <Edit size={12} /> Edit
                              </button>
                              <button type="button" onClick={() => deleteTemplate(tpl.id)} className={btnDanger} style={{ padding: '5px 10px', fontSize: '0.75rem' }}>
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
