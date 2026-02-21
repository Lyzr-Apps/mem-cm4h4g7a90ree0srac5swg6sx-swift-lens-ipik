'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import { callAIAgent, AIAgentResponse } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { FaBriefcase, FaCode, FaUsers, FaGlobe, FaUserTie, FaLightbulb, FaHistory, FaArrowRight, FaCheck, FaTimes, FaStar, FaChevronDown, FaChevronUp, FaBookOpen } from 'react-icons/fa'
import { IoSend } from 'react-icons/io5'
import { HiAcademicCap, HiSparkles } from 'react-icons/hi2'
import { generateUUID } from '@/lib/utils'

// ─── TYPES ──────────────────────────────────────────────────────────────────────

interface Scenario {
  id: string
  title: string
  description: string
  difficulty: string
  duration: string
}

interface GrammarCorrection {
  original: string
  corrected: string
  explanation: string
}

interface GrammarCheck {
  has_errors: boolean
  corrections: GrammarCorrection[]
  summary: string
}

interface ProfessionalPolish {
  original_phrase: string
  improved_phrase: string
  explanation: string
}

interface VocabularyScore {
  score: number
  max_score: number
  rationale: string
}

interface Feedback {
  grammar_check: GrammarCheck
  professional_polish: ProfessionalPolish
  vocabulary_score: VocabularyScore
}

interface TargetPhrase {
  text: string
  used: boolean
}

interface TargetPhrases {
  phrase_1: TargetPhrase
  phrase_2: TargetPhrase
  phrase_3: TargetPhrase
}

interface CoachResponse {
  persona_name: string
  persona_title: string
  dialogue: string
  hint_available: boolean
  hint_text: string
}

interface SessionMeta {
  exchange_count: number
  is_session_start: boolean
  is_session_end: boolean
}

interface SceneSetting {
  context: string
  persona_introduction: string
}

interface KeyCorrection {
  original: string
  corrected: string
  category: string
}

interface SessionSummary {
  average_vocabulary_score: number
  total_exchanges: number
  grammar_corrections_count: number
  target_phrases_used: number
  target_phrases_total: number
  key_corrections: KeyCorrection[]
  areas_for_improvement: string[]
  strengths: string[]
  overall_assessment: string
}

interface AgentData {
  feedback?: Feedback
  target_phrases?: TargetPhrases
  coach_response?: CoachResponse
  session_meta?: SessionMeta
  scene_setting?: SceneSetting
  session_summary?: SessionSummary
}

interface ChatMessage {
  id: string
  role: 'user' | 'coach'
  text: string
  data?: AgentData
  timestamp: string
}

interface SessionRecord {
  id: string
  date: string
  scenarioTitle: string
  domain: string
  avgVocabScore: number
  totalExchanges: number
  phrasesUsed: number
}

// ─── CONSTANTS ──────────────────────────────────────────────────────────────────

const AGENT_ID = '69993f31938bc0103dbe0b61'

const DOMAINS: { name: string; icon: React.ReactNode }[] = [
  { name: 'Sales & Client-facing', icon: <FaBriefcase className="w-4 h-4" /> },
  { name: 'Technical', icon: <FaCode className="w-4 h-4" /> },
  { name: 'Leadership', icon: <FaUsers className="w-4 h-4" /> },
  { name: 'Cross-cultural', icon: <FaGlobe className="w-4 h-4" /> },
]

const SCENARIOS: Record<string, Scenario[]> = {
  'Sales & Client-facing': [
    { id: 'salary-neg', title: 'Salary Negotiation', description: 'Practice negotiating compensation packages with a hiring manager in a professional setting.', difficulty: 'Advanced', duration: '15-20 min' },
    { id: 'product-pitch', title: 'Product Pitch', description: 'Present and sell a product to a skeptical potential client during a meeting.', difficulty: 'Intermediate', duration: '10-15 min' },
    { id: 'client-objection', title: 'Client Objection Handling', description: 'Navigate and resolve client concerns about pricing, timelines, or deliverables.', difficulty: 'Advanced', duration: '15-20 min' },
    { id: 'contract-discussion', title: 'Contract Discussion', description: 'Review and negotiate contract terms with a vendor or partner organization.', difficulty: 'Intermediate', duration: '10-15 min' },
  ],
  'Technical': [
    { id: 'sprint-review', title: 'Sprint Review Briefing', description: 'Present sprint progress and technical decisions to stakeholders and product owners.', difficulty: 'Intermediate', duration: '10-15 min' },
    { id: 'tech-proposal', title: 'Technical Proposal', description: 'Pitch a technical solution or architecture change to senior engineering leadership.', difficulty: 'Advanced', duration: '15-20 min' },
    { id: 'code-review', title: 'Code Review Discussion', description: 'Discuss code quality, design patterns, and improvements with a senior developer.', difficulty: 'Beginner', duration: '10-15 min' },
    { id: 'arch-decision', title: 'Architecture Decision', description: 'Present and defend an architecture decision to a technical review board.', difficulty: 'Advanced', duration: '15-20 min' },
  ],
  'Leadership': [
    { id: 'performance-review', title: 'Team Performance Review', description: 'Conduct a balanced performance review with a direct report, covering achievements and growth areas.', difficulty: 'Advanced', duration: '15-20 min' },
    { id: 'conflict-resolution', title: 'Conflict Resolution', description: 'Mediate a disagreement between team members with differing perspectives.', difficulty: 'Advanced', duration: '15-20 min' },
    { id: 'strategy-pres', title: 'Strategy Presentation', description: 'Present a quarterly strategy update to executive leadership and board members.', difficulty: 'Intermediate', duration: '10-15 min' },
    { id: 'stakeholder-update', title: 'Stakeholder Update', description: 'Deliver a project status update to key stakeholders with mixed technical backgrounds.', difficulty: 'Beginner', duration: '10-15 min' },
  ],
  'Cross-cultural': [
    { id: 'kickoff-meeting', title: 'Cross-cultural Kickoff Meeting', description: 'Lead a project kickoff with team members from diverse cultural backgrounds.', difficulty: 'Intermediate', duration: '10-15 min' },
    { id: 'intl-client', title: 'International Client Call', description: 'Navigate a business call with an international client considering cultural communication norms.', difficulty: 'Advanced', duration: '15-20 min' },
    { id: 'diverse-standup', title: 'Diverse Team Standup', description: 'Facilitate a daily standup with a globally distributed team across time zones.', difficulty: 'Beginner', duration: '10-15 min' },
    { id: 'global-sync', title: 'Global Project Sync', description: 'Coordinate project milestones and dependencies across international offices.', difficulty: 'Intermediate', duration: '10-15 min' },
  ],
}

const SAMPLE_MESSAGES: ChatMessage[] = [
  {
    id: 'sample-1',
    role: 'coach',
    text: '',
    timestamp: '2026-02-21T10:00:00Z',
    data: {
      feedback: {
        grammar_check: { has_errors: false, corrections: [], summary: 'This is the beginning of the session. No user input to evaluate yet.' },
        professional_polish: { original_phrase: 'N/A', improved_phrase: 'N/A', explanation: 'Session has just started.' },
        vocabulary_score: { score: 0, max_score: 10, rationale: 'No user input yet to score.' },
      },
      target_phrases: {
        phrase_1: { text: 'leverage our competitive advantage', used: false },
        phrase_2: { text: 'mutually beneficial arrangement', used: false },
        phrase_3: { text: 'align expectations with deliverables', used: false },
      },
      coach_response: {
        persona_name: 'Richard Hargrove',
        persona_title: 'VP of Procurement, Sterling Industries',
        dialogue: 'Good morning. I appreciate you taking the time to discuss this contract renewal. We have been reviewing your proposal, and I must say, there are a few points we would like to address before moving forward.',
        hint_available: true,
        hint_text: 'Try opening with a confident acknowledgment and express your readiness to discuss specifics.',
      },
      session_meta: { exchange_count: 1, is_session_start: true, is_session_end: false },
      scene_setting: {
        context: 'You are a sales account manager at a B2B software company. You are meeting with the VP of Procurement at Sterling Industries to renegotiate a contract renewal. Your goal is to maintain the partnership while securing favorable terms.',
        persona_introduction: 'Richard Hargrove is a seasoned procurement executive who values data-driven discussions and clear ROI demonstrations. He is direct but fair.',
      },
    },
  },
  {
    id: 'sample-2',
    role: 'user',
    text: 'Thank you, Richard. I\'m glad we can discuss this face-to-face. I believe our partnership has delivered significant value over the past year, and I\'m confident we can find a mutually beneficial arrangement for the renewal.',
    timestamp: '2026-02-21T10:02:00Z',
  },
  {
    id: 'sample-3',
    role: 'coach',
    text: '',
    timestamp: '2026-02-21T10:02:30Z',
    data: {
      feedback: {
        grammar_check: { has_errors: false, corrections: [], summary: 'Excellent grammar usage. No errors detected in this exchange.' },
        professional_polish: { original_phrase: 'I\'m glad we can discuss this face-to-face', improved_phrase: 'I welcome the opportunity to discuss this in person', explanation: 'A slightly more formal register elevates the tone for a high-stakes negotiation with a VP-level counterpart.' },
        vocabulary_score: { score: 8, max_score: 10, rationale: 'Strong use of professional vocabulary including "mutually beneficial arrangement" (target phrase). Natural flow with appropriate register for the context.' },
      },
      target_phrases: {
        phrase_1: { text: 'leverage our competitive advantage', used: false },
        phrase_2: { text: 'mutually beneficial arrangement', used: true },
        phrase_3: { text: 'align expectations with deliverables', used: false },
      },
      coach_response: {
        persona_name: 'Richard Hargrove',
        persona_title: 'VP of Procurement, Sterling Industries',
        dialogue: 'I appreciate the sentiment. However, our analysis shows that the current pricing is about 15% above market rate for comparable solutions. What can you offer in terms of adjusted pricing or additional value?',
        hint_available: true,
        hint_text: 'Consider using "leverage our competitive advantage" to highlight unique value propositions that justify your pricing.',
      },
      session_meta: { exchange_count: 2, is_session_start: false, is_session_end: false },
      scene_setting: { context: '', persona_introduction: '' },
    },
  },
]

const SAMPLE_SUMMARY: SessionSummary = {
  average_vocabulary_score: 7.5,
  total_exchanges: 6,
  grammar_corrections_count: 2,
  target_phrases_used: 2,
  target_phrases_total: 3,
  key_corrections: [
    { original: 'We can make a deal that works', corrected: 'We can structure an agreement that satisfies both parties', category: 'Professional Register' },
    { original: 'I think the price is fair', corrected: 'The pricing reflects the value delivered', category: 'Assertive Communication' },
  ],
  areas_for_improvement: [
    'Use more data-driven language when defending pricing decisions',
    'Practice incorporating all target phrases naturally into conversation',
    'Work on hedging language for diplomatic disagreements',
  ],
  strengths: [
    'Strong opening with confident tone',
    'Natural use of "mutually beneficial arrangement"',
    'Good active listening demonstrated through paraphrasing',
    'Professional register maintained throughout the session',
  ],
  overall_assessment: 'A solid performance demonstrating strong professional communication skills. Your negotiation approach was balanced and respectful. Focus on integrating more C1-level vocabulary and using data to support your positions. With continued practice, you will be able to handle high-stakes negotiations with even greater confidence and precision.',
}

// ─── UTILITY FUNCTIONS ──────────────────────────────────────────────────────────

function parseAgentResponse(result: AIAgentResponse): AgentData | null {
  if (!result.success) return null
  let data = result?.response?.result as unknown
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data)
    } catch {
      const str = data as string
      const jsonMatch = str.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        try {
          data = JSON.parse(jsonMatch[0])
        } catch {
          return null
        }
      } else {
        return null
      }
    }
  }
  return (data as AgentData) ?? null
}

function getDifficultyColor(difficulty: string): string {
  switch (difficulty) {
    case 'Beginner': return 'bg-green-100 text-green-800 border-green-300'
    case 'Intermediate': return 'bg-yellow-100 text-yellow-800 border-yellow-300'
    case 'Advanced': return 'bg-red-100 text-red-800 border-red-300'
    default: return 'bg-muted text-muted-foreground'
  }
}

function getScoreColor(score: number): string {
  if (score >= 9) return 'text-emerald-600'
  if (score >= 7) return 'text-green-600'
  if (score >= 4) return 'text-yellow-600'
  return 'text-red-600'
}

function getScoreBgColor(score: number): string {
  if (score >= 9) return 'bg-emerald-50 border-emerald-200'
  if (score >= 7) return 'bg-green-50 border-green-200'
  if (score >= 4) return 'bg-yellow-50 border-yellow-200'
  return 'bg-red-50 border-red-200'
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm leading-relaxed">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm leading-relaxed">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

// ─── ERROR BOUNDARY ─────────────────────────────────────────────────────────────

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-none text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── INLINE COMPONENTS ──────────────────────────────────────────────────────────

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1.5 py-2 px-1">
      <span className="w-2 h-2 bg-muted-foreground/60 rounded-full animate-bounce" />
      <span className="w-2 h-2 bg-muted-foreground/60 rounded-full animate-bounce" style={{ animationDelay: '0.15s' }} />
      <span className="w-2 h-2 bg-muted-foreground/60 rounded-full animate-bounce" style={{ animationDelay: '0.3s' }} />
    </div>
  )
}

function FeedbackOverlay({ data, isSessionStart }: { data: AgentData; isSessionStart: boolean }) {
  const [showCorrections, setShowCorrections] = useState(false)
  const feedback = data?.feedback
  const grammarCheck = feedback?.grammar_check
  const polish = feedback?.professional_polish
  const vocabScore = feedback?.vocabulary_score
  const corrections = Array.isArray(grammarCheck?.corrections) ? grammarCheck.corrections : []
  const hasErrors = grammarCheck?.has_errors ?? false
  const score = vocabScore?.score ?? 0
  const maxScore = vocabScore?.max_score ?? 10

  if (isSessionStart && score === 0) return null

  return (
    <div className="border border-border bg-muted/40 p-4 mb-2">
      <div className="flex items-center gap-2 mb-3">
        <HiSparkles className="w-4 h-4 text-muted-foreground" />
        <span className="text-xs font-semibold tracking-tight uppercase text-muted-foreground">Correction Overlay</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Grammar Check */}
        <div className="border border-border bg-card p-3">
          <div className="flex items-center gap-2 mb-2">
            {hasErrors ? <FaTimes className="w-3 h-3 text-red-500" /> : <FaCheck className="w-3 h-3 text-green-600" />}
            <span className="text-xs font-semibold tracking-tight uppercase">Grammar</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">{grammarCheck?.summary ?? 'No grammar issues found.'}</p>
          {corrections.length > 0 && (
            <div className="mt-2">
              <button onClick={() => setShowCorrections(!showCorrections)} className="flex items-center gap-1 text-xs font-medium hover:underline">
                {corrections.length} correction{corrections.length > 1 ? 's' : ''}
                {showCorrections ? <FaChevronUp className="w-2 h-2" /> : <FaChevronDown className="w-2 h-2" />}
              </button>
              {showCorrections && (
                <div className="mt-2 space-y-2">
                  {corrections.map((c, i) => (
                    <div key={i} className="text-xs border-l-2 border-red-300 pl-2">
                      <p><span className="line-through text-red-600">{c?.original ?? ''}</span></p>
                      <p><span className="text-green-700 font-medium">{c?.corrected ?? ''}</span></p>
                      <p className="text-muted-foreground mt-0.5">{c?.explanation ?? ''}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Professional Polish */}
        <div className="border border-border bg-card p-3">
          <div className="flex items-center gap-2 mb-2">
            <HiAcademicCap className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="text-xs font-semibold tracking-tight uppercase">Polish</span>
          </div>
          {polish?.original_phrase && polish.original_phrase !== 'N/A' ? (
            <div className="space-y-1.5">
              <p className="text-xs text-muted-foreground italic">{polish.original_phrase}</p>
              <div className="flex items-center gap-1.5">
                <FaArrowRight className="w-2.5 h-2.5 text-muted-foreground flex-shrink-0" />
                <p className="text-xs font-medium text-foreground">{polish?.improved_phrase ?? ''}</p>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{polish?.explanation ?? ''}</p>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">No polish suggestions for this exchange.</p>
          )}
        </div>

        {/* Vocabulary Score */}
        <div className={`border p-3 ${getScoreBgColor(score)}`}>
          <div className="flex items-center gap-2 mb-2">
            <FaStar className="w-3 h-3 text-muted-foreground" />
            <span className="text-xs font-semibold tracking-tight uppercase">Vocabulary</span>
          </div>
          <div className="flex items-baseline gap-1 mb-1.5">
            <span className={`text-2xl font-bold tracking-tight ${getScoreColor(score)}`}>{score}</span>
            <span className="text-xs text-muted-foreground">/{maxScore}</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">{vocabScore?.rationale ?? ''}</p>
        </div>
      </div>
    </div>
  )
}

function SceneSettingBlock({ sceneSetting }: { sceneSetting: SceneSetting }) {
  const context = sceneSetting?.context ?? ''
  const intro = sceneSetting?.persona_introduction ?? ''
  if (!context && !intro) return null
  return (
    <div className="border border-border bg-card p-4 mb-3">
      <div className="flex items-center gap-2 mb-3">
        <FaBookOpen className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm font-semibold tracking-tight uppercase text-muted-foreground">Scene Setting</span>
      </div>
      {context && (
        <div className="mb-3">
          <p className="text-xs font-semibold uppercase tracking-tight text-muted-foreground mb-1">Context</p>
          <p className="text-sm leading-relaxed">{context}</p>
        </div>
      )}
      {intro && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-tight text-muted-foreground mb-1">Persona</p>
          <p className="text-sm leading-relaxed">{intro}</p>
        </div>
      )}
    </div>
  )
}

function TargetPhrasesBar({ phrases }: { phrases: TargetPhrases | null }) {
  if (!phrases) return null
  const items = [
    { key: 'phrase_1', data: phrases?.phrase_1 },
    { key: 'phrase_2', data: phrases?.phrase_2 },
    { key: 'phrase_3', data: phrases?.phrase_3 },
  ]
  return (
    <div className="border-b border-border bg-card px-4 py-3 flex-shrink-0">
      <div className="flex items-center gap-2 mb-2">
        <HiSparkles className="w-3.5 h-3.5 text-muted-foreground" />
        <span className="text-xs font-semibold tracking-tight uppercase text-muted-foreground">Target Phrases</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => {
          const phrase = item.data
          if (!phrase) return null
          const isUsed = phrase?.used ?? false
          return (
            <Badge key={item.key} variant={isUsed ? 'default' : 'outline'} className={`rounded-none text-xs font-normal tracking-tight ${isUsed ? 'bg-green-700 text-white border-green-700' : 'border-border text-muted-foreground'}`}>
              {isUsed && <FaCheck className="w-2.5 h-2.5 mr-1.5" />}
              {phrase?.text ?? ''}
            </Badge>
          )
        })}
      </div>
    </div>
  )
}

function CoachMessage({ message }: { message: ChatMessage }) {
  const data = message?.data
  const isStart = data?.session_meta?.is_session_start ?? false
  const coachName = data?.coach_response?.persona_name ?? 'Coach'
  const coachTitle = data?.coach_response?.persona_title ?? ''
  const dialogue = data?.coach_response?.dialogue ?? message?.text ?? ''

  return (
    <div className="mb-5">
      {isStart && data?.scene_setting && (
        <SceneSettingBlock sceneSetting={data.scene_setting} />
      )}
      {data?.feedback && (
        <FeedbackOverlay data={data} isSessionStart={isStart} />
      )}
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 border border-border bg-muted flex items-center justify-center flex-shrink-0">
          <FaUserTie className="w-4 h-4 text-foreground" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-sm font-bold tracking-tight">{coachName}</span>
            {coachTitle && <span className="text-xs text-muted-foreground truncate">{coachTitle}</span>}
          </div>
          <div className="text-sm leading-relaxed">{renderMarkdown(dialogue)}</div>
        </div>
      </div>
    </div>
  )
}

function UserMessage({ message }: { message: ChatMessage }) {
  return (
    <div className="mb-5 flex justify-end">
      <div className="max-w-[80%]">
        <div className="flex justify-end mb-1">
          <span className="text-xs text-muted-foreground">You</span>
        </div>
        <div className="bg-primary text-primary-foreground p-3 text-sm leading-relaxed">
          {message?.text ?? ''}
        </div>
      </div>
    </div>
  )
}

function MetricCard({ label, value, sub, className }: { label: string; value: string | number; sub?: string; className?: string }) {
  return (
    <div className={`border border-border bg-card p-5 ${className ?? ''}`}>
      <p className="text-xs font-semibold uppercase tracking-tight text-muted-foreground mb-2">{label}</p>
      <p className="text-3xl font-bold tracking-tight">{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </div>
  )
}

function SessionSummaryView({ summary, scenario, personaName, onPracticeAgain, onNewScenario }: {
  summary: SessionSummary
  scenario: Scenario | null
  personaName: string
  onPracticeAgain: () => void
  onNewScenario: () => void
}) {
  const [showCorrections, setShowCorrections] = useState(true)
  const keyCorrections = Array.isArray(summary?.key_corrections) ? summary.key_corrections : []
  const areasForImprovement = Array.isArray(summary?.areas_for_improvement) ? summary.areas_for_improvement : []
  const strengths = Array.isArray(summary?.strengths) ? summary.strengths : []
  const avgScore = summary?.average_vocabulary_score ?? 0

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-tight text-muted-foreground mb-2">Session Complete</p>
          <h1 className="font-serif text-3xl font-bold tracking-tight mb-2">{scenario?.title ?? 'Session'}</h1>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span>with {personaName}</span>
            <Separator orientation="vertical" className="h-4" />
            <span>{summary?.total_exchanges ?? 0} exchanges</span>
          </div>
        </div>

        <Separator className="mb-8" />

        {/* Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <MetricCard label="Avg. Vocabulary" value={avgScore} sub="out of 10" className={getScoreBgColor(avgScore)} />
          <MetricCard label="Grammar Fixes" value={summary?.grammar_corrections_count ?? 0} sub="corrections made" />
          <MetricCard label="Phrases Used" value={`${summary?.target_phrases_used ?? 0}/${summary?.target_phrases_total ?? 3}`} sub="target phrases" />
        </div>

        {/* Key Corrections */}
        {keyCorrections.length > 0 && (
          <div className="border border-border bg-card mb-5">
            <button onClick={() => setShowCorrections(!showCorrections)} className="w-full flex items-center justify-between p-4 text-left hover:bg-muted/30 transition-colors">
              <div className="flex items-center gap-2">
                <FaTimes className="w-3.5 h-3.5 text-red-500" />
                <span className="text-sm font-semibold tracking-tight">Key Corrections ({keyCorrections.length})</span>
              </div>
              {showCorrections ? <FaChevronUp className="w-3 h-3 text-muted-foreground" /> : <FaChevronDown className="w-3 h-3 text-muted-foreground" />}
            </button>
            {showCorrections && (
              <div className="border-t border-border p-4 space-y-3">
                {keyCorrections.map((c, i) => (
                  <div key={i} className="flex items-start gap-3 text-sm">
                    <div className="flex-1 min-w-0">
                      <p><span className="line-through text-red-600">{c?.original ?? ''}</span></p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <FaArrowRight className="w-2.5 h-2.5 text-muted-foreground flex-shrink-0" />
                        <span className="text-green-700 font-medium">{c?.corrected ?? ''}</span>
                      </div>
                    </div>
                    <Badge variant="outline" className="rounded-none text-xs flex-shrink-0">{c?.category ?? ''}</Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Strengths */}
        {strengths.length > 0 && (
          <div className="border border-border bg-card p-4 mb-5">
            <div className="flex items-center gap-2 mb-3">
              <FaCheck className="w-3.5 h-3.5 text-green-600" />
              <span className="text-sm font-semibold tracking-tight">Strengths</span>
            </div>
            <ul className="space-y-2">
              {strengths.map((s, i) => (
                <li key={i} className="text-sm leading-relaxed flex items-start gap-2">
                  <span className="text-green-600 mt-1 flex-shrink-0"><FaCheck className="w-2.5 h-2.5" /></span>
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Areas for Improvement */}
        {areasForImprovement.length > 0 && (
          <div className="border border-border bg-card p-4 mb-5">
            <div className="flex items-center gap-2 mb-3">
              <FaArrowRight className="w-3.5 h-3.5 text-yellow-600" />
              <span className="text-sm font-semibold tracking-tight">Areas for Improvement</span>
            </div>
            <ul className="space-y-2">
              {areasForImprovement.map((a, i) => (
                <li key={i} className="text-sm leading-relaxed flex items-start gap-2">
                  <span className="text-yellow-600 mt-1 flex-shrink-0"><FaArrowRight className="w-2.5 h-2.5" /></span>
                  <span>{a}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Overall Assessment */}
        {summary?.overall_assessment && (
          <div className="border border-border bg-card p-4 mb-8">
            <div className="flex items-center gap-2 mb-3">
              <HiAcademicCap className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-semibold tracking-tight">Overall Assessment</span>
            </div>
            <div className="text-sm leading-relaxed">{renderMarkdown(summary.overall_assessment)}</div>
          </div>
        )}

        {/* Agent Info */}
        <div className="border border-border bg-muted/30 p-3 mb-6">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 flex-shrink-0" />
            <span className="tracking-tight">Powered by Roleplay Coach Agent</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Button onClick={onPracticeAgain} className="flex-1 rounded-none h-11 font-semibold tracking-tight">
            Practice Again
          </Button>
          <Button onClick={onNewScenario} variant="outline" className="flex-1 rounded-none h-11 font-semibold tracking-tight">
            New Scenario
          </Button>
        </div>
      </div>
    </div>
  )
}

// ─── MAIN PAGE ──────────────────────────────────────────────────────────────────

export default function Page() {
  // Navigation
  const [currentView, setCurrentView] = useState<'selection' | 'session' | 'summary'>('selection')

  // Selection state
  const [selectedDomain, setSelectedDomain] = useState<string>('Sales & Client-facing')
  const [selectedScenario, setSelectedScenario] = useState<Scenario | null>(null)

  // Session state
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [targetPhrases, setTargetPhrases] = useState<TargetPhrases | null>(null)
  const [sessionId, setSessionId] = useState<string>('')
  const [isLoading, setIsLoading] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const [showHint, setShowHint] = useState(false)
  const [currentHintText, setCurrentHintText] = useState('')
  const [personaName, setPersonaName] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Summary state
  const [sessionSummaryData, setSessionSummaryData] = useState<SessionSummary | null>(null)

  // History
  const [sessionHistory, setSessionHistory] = useState<SessionRecord[]>([])

  // Sample data
  const [showSampleData, setShowSampleData] = useState(false)

  // Refs
  const chatEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const vocabScoresRef = useRef<number[]>([])

  // Auto-scroll
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isLoading])

  // Focus input after loading
  useEffect(() => {
    if (!isLoading && currentView === 'session' && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isLoading, currentView])

  const addToHistory = useCallback((summary: SessionSummary, scenarioRef: Scenario | null, domainRef: string) => {
    const record: SessionRecord = {
      id: generateUUID(),
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      scenarioTitle: scenarioRef?.title ?? 'Unknown',
      domain: domainRef,
      avgVocabScore: summary?.average_vocabulary_score ?? 0,
      totalExchanges: summary?.total_exchanges ?? 0,
      phrasesUsed: summary?.target_phrases_used ?? 0,
    }
    setSessionHistory(prev => [record, ...prev])
  }, [])

  const startSession = useCallback(async () => {
    if (!selectedScenario) return
    const newSessionId = generateUUID()
    setSessionId(newSessionId)
    setMessages([])
    setTargetPhrases(null)
    setShowHint(false)
    setCurrentHintText('')
    setErrorMessage('')
    vocabScoresRef.current = []
    setCurrentView('session')
    setIsLoading(true)
    setActiveAgentId(AGENT_ID)

    try {
      const result = await callAIAgent(
        `START SESSION: Domain: ${selectedDomain}, Scenario: ${selectedScenario.title}, Difficulty: ${selectedScenario.difficulty}`,
        AGENT_ID,
        { session_id: newSessionId }
      )
      setActiveAgentId(null)

      const data = parseAgentResponse(result)
      if (data) {
        if (data.target_phrases) setTargetPhrases(data.target_phrases)
        if (data.coach_response?.persona_name) setPersonaName(data.coach_response.persona_name)
        if (data.coach_response?.hint_available && data.coach_response?.hint_text) {
          setCurrentHintText(data.coach_response.hint_text)
        }
        const score = data?.feedback?.vocabulary_score?.score
        if (typeof score === 'number' && score > 0) vocabScoresRef.current.push(score)

        const coachMsg: ChatMessage = {
          id: generateUUID(),
          role: 'coach',
          text: data.coach_response?.dialogue ?? '',
          data,
          timestamp: new Date().toISOString(),
        }
        setMessages([coachMsg])
      } else {
        setErrorMessage('Failed to start session. The agent did not return a valid response. Please try again.')
      }
    } catch {
      setActiveAgentId(null)
      setErrorMessage('Network error. Please check your connection and try again.')
    }
    setIsLoading(false)
  }, [selectedScenario, selectedDomain])

  const sendMessage = useCallback(async () => {
    if (!inputValue.trim() || isLoading) return
    const userText = inputValue.trim()
    setInputValue('')
    setShowHint(false)
    setErrorMessage('')

    const userMsg: ChatMessage = {
      id: generateUUID(),
      role: 'user',
      text: userText,
      timestamp: new Date().toISOString(),
    }
    setMessages(prev => [...prev, userMsg])
    setIsLoading(true)
    setActiveAgentId(AGENT_ID)

    try {
      const result = await callAIAgent(userText, AGENT_ID, { session_id: sessionId })
      setActiveAgentId(null)
      const data = parseAgentResponse(result)

      if (data) {
        if (data.target_phrases) setTargetPhrases(data.target_phrases)
        if (data.coach_response?.hint_available && data.coach_response?.hint_text) {
          setCurrentHintText(data.coach_response.hint_text)
        } else {
          setCurrentHintText('')
        }
        const score = data?.feedback?.vocabulary_score?.score
        if (typeof score === 'number' && score > 0) vocabScoresRef.current.push(score)

        if (data.session_meta?.is_session_end && data.session_summary) {
          setSessionSummaryData(data.session_summary)
          addToHistory(data.session_summary, selectedScenario, selectedDomain)
          setCurrentView('summary')
        } else {
          const coachMsg: ChatMessage = {
            id: generateUUID(),
            role: 'coach',
            text: data.coach_response?.dialogue ?? '',
            data,
            timestamp: new Date().toISOString(),
          }
          setMessages(prev => [...prev, coachMsg])
        }
      } else {
        setErrorMessage('Failed to get a response. Please try sending your message again.')
      }
    } catch {
      setActiveAgentId(null)
      setErrorMessage('Network error. Please try again.')
    }
    setIsLoading(false)
  }, [inputValue, isLoading, sessionId, addToHistory, selectedScenario, selectedDomain])

  const endSession = useCallback(async () => {
    if (isLoading) return
    setIsLoading(true)
    setErrorMessage('')
    setActiveAgentId(AGENT_ID)

    try {
      const result = await callAIAgent('END SESSION: Please provide the session summary.', AGENT_ID, { session_id: sessionId })
      setActiveAgentId(null)
      const data = parseAgentResponse(result)

      if (data?.session_summary) {
        setSessionSummaryData(data.session_summary)
        addToHistory(data.session_summary, selectedScenario, selectedDomain)
        setCurrentView('summary')
      } else {
        const avgScore = vocabScoresRef.current.length > 0 ? vocabScoresRef.current.reduce((a, b) => a + b, 0) / vocabScoresRef.current.length : 0
        const phrasesUsed = [targetPhrases?.phrase_1?.used, targetPhrases?.phrase_2?.used, targetPhrases?.phrase_3?.used].filter(Boolean).length
        const fallbackSummary: SessionSummary = {
          average_vocabulary_score: Math.round(avgScore * 10) / 10,
          total_exchanges: Math.floor(messages.length / 2),
          grammar_corrections_count: 0,
          target_phrases_used: phrasesUsed,
          target_phrases_total: 3,
          key_corrections: [],
          areas_for_improvement: ['Continue practicing to receive detailed feedback.'],
          strengths: ['You completed the session!'],
          overall_assessment: 'Session ended. Keep practicing to improve your professional English skills.',
        }
        setSessionSummaryData(fallbackSummary)
        addToHistory(fallbackSummary, selectedScenario, selectedDomain)
        setCurrentView('summary')
      }
    } catch {
      setActiveAgentId(null)
      setErrorMessage('Failed to end session properly.')
      const avgScore = vocabScoresRef.current.length > 0 ? vocabScoresRef.current.reduce((a, b) => a + b, 0) / vocabScoresRef.current.length : 0
      const phrasesUsed = [targetPhrases?.phrase_1?.used, targetPhrases?.phrase_2?.used, targetPhrases?.phrase_3?.used].filter(Boolean).length
      const fallbackSummary: SessionSummary = {
        average_vocabulary_score: Math.round(avgScore * 10) / 10,
        total_exchanges: Math.floor(messages.length / 2),
        grammar_corrections_count: 0,
        target_phrases_used: phrasesUsed,
        target_phrases_total: 3,
        key_corrections: [],
        areas_for_improvement: [],
        strengths: [],
        overall_assessment: 'Session ended unexpectedly. Your progress has still been recorded.',
      }
      setSessionSummaryData(fallbackSummary)
      addToHistory(fallbackSummary, selectedScenario, selectedDomain)
      setCurrentView('summary')
    }
    setIsLoading(false)
  }, [isLoading, sessionId, messages, targetPhrases, addToHistory, selectedScenario, selectedDomain])

  const handlePracticeAgain = useCallback(() => {
    setSessionSummaryData(null)
    startSession()
  }, [startSession])

  const handleNewScenario = useCallback(() => {
    setSessionSummaryData(null)
    setSelectedScenario(null)
    setMessages([])
    setTargetPhrases(null)
    setPersonaName('')
    setCurrentView('selection')
  }, [])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }, [sendMessage])

  // Derived data
  const currentScenarios = SCENARIOS[selectedDomain] ?? []
  const displayMessages = showSampleData && messages.length === 0 ? SAMPLE_MESSAGES : messages
  const displayPhrases = showSampleData && !targetPhrases ? (SAMPLE_MESSAGES[0]?.data?.target_phrases ?? null) : targetPhrases

  // ─── RENDER: SUMMARY VIEW ────────────────────────────────────────────────────

  if (currentView === 'summary' && sessionSummaryData) {
    const displaySummary = showSampleData ? SAMPLE_SUMMARY : sessionSummaryData
    return (
      <ErrorBoundary>
        <SessionSummaryView
          summary={displaySummary}
          scenario={selectedScenario}
          personaName={personaName || 'Coach'}
          onPracticeAgain={handlePracticeAgain}
          onNewScenario={handleNewScenario}
        />
      </ErrorBoundary>
    )
  }

  // ─── RENDER: SESSION VIEW ────────────────────────────────────────────────────

  if (currentView === 'session') {
    return (
      <ErrorBoundary>
        <div className="h-screen bg-background flex flex-col overflow-hidden">
          {/* Top Bar */}
          <div className="border-b border-border bg-card px-4 py-3 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <h1 className="font-serif text-lg font-bold tracking-tight truncate">{selectedScenario?.title ?? 'Session'}</h1>
              <Badge variant="outline" className={`rounded-none text-xs flex-shrink-0 ${getDifficultyColor(selectedScenario?.difficulty ?? '')}`}>
                {selectedScenario?.difficulty ?? ''}
              </Badge>
            </div>
            <div className="flex items-center gap-3 flex-shrink-0">
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground hidden sm:inline">Sample Data</span>
                <Switch checked={showSampleData} onCheckedChange={setShowSampleData} />
              </div>
              <Button variant="outline" onClick={endSession} disabled={isLoading} className="rounded-none text-xs h-8 font-semibold tracking-tight">
                End Session
              </Button>
            </div>
          </div>

          {/* Target Phrases */}
          <TargetPhrasesBar phrases={displayPhrases} />

          {/* Chat Area */}
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-3xl mx-auto px-4 py-6">
              {displayMessages.map((msg) => (
                msg.role === 'coach'
                  ? <CoachMessage key={msg.id} message={msg} />
                  : <UserMessage key={msg.id} message={msg} />
              ))}

              {isLoading && (
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-9 h-9 border border-border bg-muted flex items-center justify-center flex-shrink-0">
                    <FaUserTie className="w-4 h-4 text-foreground" />
                  </div>
                  <div>
                    <span className="text-sm font-bold tracking-tight">{personaName || 'Coach'}</span>
                    <TypingIndicator />
                  </div>
                </div>
              )}

              {errorMessage && (
                <div className="border border-red-300 bg-red-50 p-3 mb-4 text-sm text-red-700">
                  {errorMessage}
                </div>
              )}

              <div ref={chatEndRef} />
            </div>
          </div>

          {/* Hint */}
          {(currentHintText || (showSampleData && messages.length === 0)) && (
            <div className="border-t border-border bg-card px-4 py-2 flex-shrink-0">
              {showHint ? (
                <div className="max-w-3xl mx-auto flex items-start gap-2">
                  <FaLightbulb className="w-3.5 h-3.5 text-yellow-500 mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-muted-foreground leading-relaxed">{currentHintText || (showSampleData ? SAMPLE_MESSAGES[0]?.data?.coach_response?.hint_text ?? '' : '')}</p>
                  </div>
                  <button onClick={() => setShowHint(false)} className="text-xs text-muted-foreground hover:text-foreground flex-shrink-0">dismiss</button>
                </div>
              ) : (
                <div className="max-w-3xl mx-auto">
                  <button onClick={() => setShowHint(true)} className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
                    <FaLightbulb className="w-3 h-3 text-yellow-500 animate-pulse" />
                    <span>Hint available</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Input */}
          <div className="border-t border-border bg-card px-4 py-3 flex-shrink-0">
            <div className="max-w-3xl mx-auto flex items-center gap-2">
              <Input
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your response..."
                disabled={isLoading}
                className="flex-1 rounded-none h-10 text-sm tracking-tight border-border"
              />
              <Button onClick={sendMessage} disabled={isLoading || !inputValue.trim()} className="rounded-none h-10 w-10 p-0 flex-shrink-0">
                <IoSend className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Agent Status */}
          <div className="border-t border-border bg-muted/30 px-4 py-1.5 flex-shrink-0">
            <div className="max-w-3xl mx-auto flex items-center justify-between text-xs text-muted-foreground">
              <span className="tracking-tight">Roleplay Coach Agent</span>
              <div className="flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${activeAgentId ? 'bg-yellow-500 animate-pulse' : 'bg-green-500'}`} />
                <span>{activeAgentId ? 'Processing...' : 'Ready'}</span>
              </div>
            </div>
          </div>
        </div>
      </ErrorBoundary>
    )
  }

  // ─── RENDER: SELECTION VIEW ──────────────────────────────────────────────────

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background flex">
        {/* Sidebar */}
        <aside className="w-72 border-r border-border bg-card flex-col flex-shrink-0 hidden md:flex">
          {/* Branding */}
          <div className="p-5 border-b border-border">
            <h1 className="font-serif text-2xl font-bold tracking-tight">FluentPro</h1>
            <p className="text-xs text-muted-foreground tracking-tight mt-0.5">AI English Language Coach</p>
          </div>

          {/* Domain Categories */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-3">
              <p className="text-xs font-semibold uppercase tracking-tight text-muted-foreground px-2 mb-2">Domains</p>
              <nav className="space-y-0.5">
                {DOMAINS.map((domain) => (
                  <button
                    key={domain.name}
                    onClick={() => { setSelectedDomain(domain.name); setSelectedScenario(null) }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm tracking-tight text-left transition-colors ${selectedDomain === domain.name ? 'bg-primary text-primary-foreground font-semibold' : 'text-foreground hover:bg-muted'}`}
                  >
                    {domain.icon}
                    <span>{domain.name}</span>
                  </button>
                ))}
              </nav>
            </div>

            <Separator className="my-1" />

            {/* Session History */}
            <div className="p-3">
              <div className="flex items-center gap-2 px-2 mb-2">
                <FaHistory className="w-3 h-3 text-muted-foreground" />
                <p className="text-xs font-semibold uppercase tracking-tight text-muted-foreground">History</p>
              </div>
              {showSampleData && sessionHistory.length === 0 ? (
                <div className="space-y-1">
                  {[
                    { title: 'Salary Negotiation', score: 7.5, date: 'Feb 18, 2026' },
                    { title: 'Sprint Review', score: 8.2, date: 'Feb 15, 2026' },
                    { title: 'Conflict Resolution', score: 6.8, date: 'Feb 12, 2026' },
                  ].map((item, i) => (
                    <div key={i} className="px-3 py-2 text-xs border border-border bg-card hover:bg-muted/50 transition-colors cursor-default">
                      <p className="font-medium tracking-tight">{item.title}</p>
                      <div className="flex items-center justify-between mt-1 text-muted-foreground">
                        <span>{item.date}</span>
                        <span className={`font-semibold ${getScoreColor(item.score)}`}>{item.score}/10</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : sessionHistory.length > 0 ? (
                <div className="space-y-1">
                  {sessionHistory.map((record) => (
                    <div key={record.id} className="px-3 py-2 text-xs border border-border bg-card hover:bg-muted/50 transition-colors cursor-default">
                      <p className="font-medium tracking-tight">{record.scenarioTitle}</p>
                      <div className="flex items-center justify-between mt-1 text-muted-foreground">
                        <span>{record.date}</span>
                        <span className={`font-semibold ${getScoreColor(record.avgVocabScore)}`}>{record.avgVocabScore}/10</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="px-3 text-xs text-muted-foreground leading-relaxed">No sessions yet -- start your first roleplay!</p>
              )}
            </div>
          </div>

          {/* Agent Info */}
          <div className="border-t border-border p-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 flex-shrink-0" />
              <span className="tracking-tight">Roleplay Coach Agent</span>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">
          {/* Header */}
          <div className="border-b border-border bg-card px-6 py-6 md:px-10">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-2 md:hidden">
                  <h1 className="font-serif text-2xl font-bold tracking-tight">FluentPro</h1>
                </div>
                <h2 className="font-serif text-xl md:text-2xl font-bold tracking-tight">{selectedDomain}</h2>
                <p className="text-sm text-muted-foreground tracking-tight mt-1">Select a scenario to begin your coaching session</p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0 pt-1">
                <span className="text-xs text-muted-foreground hidden sm:inline">Sample Data</span>
                <Switch checked={showSampleData} onCheckedChange={setShowSampleData} />
              </div>
            </div>

            {/* Mobile Domain Selector */}
            <div className="flex gap-2 mt-4 overflow-x-auto md:hidden pb-1">
              {DOMAINS.map((domain) => (
                <button
                  key={domain.name}
                  onClick={() => { setSelectedDomain(domain.name); setSelectedScenario(null) }}
                  className={`flex items-center gap-2 px-3 py-1.5 text-xs tracking-tight whitespace-nowrap border ${selectedDomain === domain.name ? 'bg-primary text-primary-foreground border-primary font-semibold' : 'border-border text-foreground hover:bg-muted'}`}
                >
                  {domain.icon}
                  <span>{domain.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Scenario Grid */}
          <div className="px-6 py-6 md:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {currentScenarios.map((scenario) => {
                const isSelected = selectedScenario?.id === scenario.id
                return (
                  <Card
                    key={scenario.id}
                    className={`rounded-none cursor-pointer transition-all ${isSelected ? 'border-2 border-foreground' : 'border border-border hover:border-foreground/40'}`}
                    onClick={() => setSelectedScenario(scenario)}
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-base font-bold tracking-tight leading-tight">{scenario.title}</CardTitle>
                        <Badge variant="outline" className={`rounded-none text-xs flex-shrink-0 ${getDifficultyColor(scenario.difficulty)}`}>
                          {scenario.difficulty}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="pb-3">
                      <p className="text-sm text-muted-foreground leading-relaxed">{scenario.description}</p>
                    </CardContent>
                    <CardFooter className="pt-0 pb-3 flex items-center justify-between">
                      <span className="text-xs text-muted-foreground tracking-tight">{scenario.duration}</span>
                      {isSelected && (
                        <div className="flex items-center gap-1 text-xs font-semibold">
                          <FaCheck className="w-3 h-3" />
                          <span>Selected</span>
                        </div>
                      )}
                    </CardFooter>
                  </Card>
                )
              })}
            </div>

            {/* Start Button */}
            {selectedScenario && (
              <div className="mt-6 flex justify-center">
                <Button onClick={startSession} className="rounded-none h-12 px-10 font-bold tracking-tight text-sm">
                  <span>Start Session</span>
                  <FaArrowRight className="w-3.5 h-3.5 ml-2" />
                </Button>
              </div>
            )}

            {/* Empty State */}
            {!selectedScenario && (
              <div className="mt-12 text-center">
                <HiAcademicCap className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />
                <p className="text-sm text-muted-foreground tracking-tight">Select a scenario above to begin practicing your professional English</p>
              </div>
            )}

            {/* Mobile History */}
            <div className="mt-10 md:hidden">
              <Separator className="mb-6" />
              <div className="flex items-center gap-2 mb-3">
                <FaHistory className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-sm font-semibold tracking-tight">Session History</span>
              </div>
              {showSampleData && sessionHistory.length === 0 ? (
                <div className="space-y-2">
                  {[
                    { title: 'Salary Negotiation', score: 7.5, date: 'Feb 18, 2026' },
                    { title: 'Sprint Review', score: 8.2, date: 'Feb 15, 2026' },
                  ].map((item, i) => (
                    <div key={i} className="px-3 py-2 text-xs border border-border bg-card">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{item.title}</span>
                        <span className={`font-semibold ${getScoreColor(item.score)}`}>{item.score}/10</span>
                      </div>
                      <p className="text-muted-foreground mt-0.5">{item.date}</p>
                    </div>
                  ))}
                </div>
              ) : sessionHistory.length > 0 ? (
                <div className="space-y-2">
                  {sessionHistory.map((record) => (
                    <div key={record.id} className="px-3 py-2 text-xs border border-border bg-card">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{record.scenarioTitle}</span>
                        <span className={`font-semibold ${getScoreColor(record.avgVocabScore)}`}>{record.avgVocabScore}/10</span>
                      </div>
                      <p className="text-muted-foreground mt-0.5">{record.date}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">No sessions yet -- start your first roleplay!</p>
              )}
            </div>

            {/* Agent Info - Bottom */}
            <div className="mt-10">
              <Separator className="mb-4" />
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 flex-shrink-0" />
                <span className="tracking-tight">Powered by Roleplay Coach Agent</span>
                <span className="text-muted-foreground/50">|</span>
                <span className="tracking-tight">Agent ID: {AGENT_ID.slice(0, 8)}...</span>
              </div>
            </div>
          </div>
        </main>
      </div>
    </ErrorBoundary>
  )
}
