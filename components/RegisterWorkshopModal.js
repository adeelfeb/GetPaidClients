'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { clearWorkshopDraft, loadWorkshopDraft, saveWorkshopDraft } from '../lib/workshopDraft'

const TOTAL_STEPS = 11

const DQ_REDIRECTS = {
  adsBudget: {
    'No i dont have the financials': '/dq-investment',
  },
  upfrontInvestment: {
    'No, I dont have the funds to invest in My Business.': '/dq-adbudget',
  },
}

const WORKSHOP_HREF = '/workshop'

function navigateHard(href) {
  if (typeof window === 'undefined') return
  window.location.assign(href)
}

const STEPS = [
  {
    id: 'situation',
    type: 'choice',
    question: 'What best describes your current situation?',
    hint: 'Choose one option to continue.',
    options: ['Working professional', 'Freelancer', 'Student', 'Business owner'],
  },
  {
    id: 'hoursPerWeek',
    type: 'choice',
    question: 'How many hours per week can you realistically dedicate to building this agency?',
    hint: 'Choose one option to continue.',
    options: ['Less than 5 hours', '5–10 hours', '10+ hours'],
  },
  {
    id: 'adsBudget',
    type: 'choice',
    question:
      'Can you invest Rs 1500 per day on Ads & Software to get International Clients, and invest in the tools?',
    hint: 'Choose one option to continue.',
    options: [
      'Yes i can invest 1500Rs for getting clients.',
      'No i dont have the financials',
    ],
  },
  {
    id: 'currentRevenue',
    type: 'choice',
    question: 'What is your Current Monthly Revenue?',
    hint: 'Choose one option to continue.',
    options: ['Less 500 USD', '$500 to 1000$', '$1000 to $3000'],
  },
  {
    id: 'desiredRevenue',
    type: 'choice',
    question: 'What is your Desired Monthly Revenue?',
    hint: 'Choose one option to continue.',
    options: ['$2000-$3000 Per Month', '$5000/Mo Per Month', '$10,000+ Per Month'],
  },
  {
    id: 'upfrontInvestment',
    type: 'choice',
    question:
      'If you get a clear, step-by-step roadmap, are you financially ready to invest ₹20,000–₹30,000 Upfront into setting up your own Business',
    hint: 'Choose one option to continue.',
    options: [
      'Yes, I have the ability to Invest in My Business for Growth',
      "No, I dont have the funds to invest in My Business.",
    ],
  },
  {
    id: 'background',
    type: 'textarea',
    question: 'Please Tell us about you in a few lines about what you do and what your background is?',
    hint: 'This answer is required to continue.',
    placeholder: 'Share a few lines about your work and background…',
  },
  {
    id: 'interestReason',
    type: 'textarea',
    question:
      'Please tell us Why are you interested in start a marketing agency in the International markets',
    hint: 'This answer is required to continue.',
    placeholder: 'Tell us why this matters to you…',
  },
  {
    id: 'name',
    type: 'text',
    question: 'Please Enter Your name',
    hint: 'Your full name is required.',
    placeholder: 'Your full name',
    autoComplete: 'name',
  },
  {
    id: 'phone',
    type: 'tel',
    question: 'Please enter your Whatsapp Number.',
    hint: 'Include country code if possible.',
    placeholder: '+91 98765 43210',
    autoComplete: 'tel',
  },
  {
    id: 'email',
    type: 'email',
    question: 'Please enter your email address',
    hint: 'We will send workshop details here.',
    placeholder: 'you@example.com',
    autoComplete: 'email',
  },
]

const EMPTY_ANSWERS = Object.fromEntries(STEPS.map((step) => [step.id, '']))

function padStep(n) {
  return String(n).padStart(2, '0')
}

function isAnswerValid(step, value) {
  const trimmed = String(value || '').trim()
  if (!trimmed) return false
  if (step.type === 'choice') return step.options.includes(trimmed)
  if (step.type === 'email') return /.+@.+\..+/.test(trimmed)
  if (step.type === 'tel') return trimmed.length >= 7 && trimmed.length <= 20 && /^[\d+\-\s()]+$/.test(trimmed)
  if (step.id === 'name') return trimmed.length >= 2 && trimmed.length <= 80
  if (step.type === 'textarea') return trimmed.length >= 10
  return trimmed.length >= 2
}

export default function RegisterWorkshopModal({ isOpen, onClose, onSubmit, resumeFromDraft = false }) {
  const router = useRouter()
  const [stepIndex, setStepIndex] = useState(0)
  const [answers, setAnswers] = useState(EMPTY_ANSWERS)
  const [openedAt, setOpenedAt] = useState(() => Date.now())
  const [website, setWebsite] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [loadingState, setLoadingState] = useState(null)
  const [submitError, setSubmitError] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [entering, setEntering] = useState(true)
  const advanceTimerRef = useRef(null)
  const inputRef = useRef(null)
  const resumeHandledRef = useRef(false)
  const navigatingRef = useRef(false)

  const step = STEPS[stepIndex]
  const progress = ((stepIndex + 1) / TOTAL_STEPS) * 100
  const currentValue = answers[step.id] || ''
  const canContinue = useMemo(() => isAnswerValid(step, currentValue), [step, currentValue])
  const isBusy = isSubmitting || Boolean(loadingState)

  const resetForm = useCallback(() => {
    setStepIndex(0)
    setAnswers(EMPTY_ANSWERS)
    setWebsite('')
    setSubmitError('')
    setFieldError('')
    setLoadingState(null)
    setOpenedAt(Date.now())
    setEntering(true)
    navigatingRef.current = false
  }, [])

  const restoreFromDraft = useCallback(() => {
    const draft = loadWorkshopDraft()
    if (!draft || typeof draft.stepIndex !== 'number') {
      resetForm()
      return false
    }
    const nextAnswers = { ...EMPTY_ANSWERS, ...(draft.answers || {}) }
    const safeIndex = Math.min(Math.max(0, draft.stepIndex), TOTAL_STEPS - 1)
    setStepIndex(safeIndex)
    setAnswers(nextAnswers)
    setWebsite('')
    setSubmitError('')
    setFieldError('')
    setOpenedAt(Number.isFinite(Number(draft.openedAt)) ? Number(draft.openedAt) : Date.now())
    setEntering(true)
    return true
  }, [resetForm])

  useEffect(() => {
    if (!isOpen) {
      resumeHandledRef.current = false
      return undefined
    }

    if (resumeFromDraft && !resumeHandledRef.current) {
      resumeHandledRef.current = true
      restoreFromDraft()
    } else if (!resumeFromDraft && !resumeHandledRef.current) {
      resumeHandledRef.current = true
      resetForm()
    }

    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
      if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current)
    }
  }, [isOpen, resumeFromDraft, resetForm, restoreFromDraft])

  useEffect(() => {
    if (!isOpen) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape' && onClose && !isBusy) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [isOpen, onClose, isBusy])

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return undefined
    // Prefetch only the likely next destinations for the current step.
    const targets = new Set()
    if (step.id === 'adsBudget' || stepIndex >= 2) {
      targets.add('/dq-investment')
      targets.add('/dq-adbudget')
    }
    if (step.id === 'upfrontInvestment' || stepIndex >= 5) {
      targets.add('/dq-adbudget')
      targets.add('/dq-investment')
    }
    if (stepIndex >= TOTAL_STEPS - 3) targets.add(WORKSHOP_HREF)
    targets.forEach((href) => {
      try {
        router.prefetch(href)
      } catch {
        /* ignore */
      }
    })
    return undefined
  }, [isOpen, router, step.id, stepIndex])

  useEffect(() => {
    if (!isOpen || loadingState) return
    setEntering(true)
    const t = window.setTimeout(() => setEntering(false), 220)
    if (step.type !== 'choice') {
      window.setTimeout(() => inputRef.current?.focus?.(), 80)
    }
    return () => window.clearTimeout(t)
  }, [stepIndex, isOpen, step.type, loadingState])

  const goNext = useCallback(async () => {
    if (navigatingRef.current || isBusy) return
    setFieldError('')
    setSubmitError('')
    if (!isAnswerValid(step, answers[step.id])) {
      setFieldError('This question is mandatory. Please answer to continue.')
      return
    }

    if (stepIndex < TOTAL_STEPS - 1) {
      setStepIndex((i) => i + 1)
      return
    }

    navigatingRef.current = true
    setIsSubmitting(true)
    setLoadingState({
      title: 'Submitting your application',
      detail: 'Saving your answers and opening the workshop…',
    })
    try {
      await onSubmit({
        name: answers.name.trim(),
        email: answers.email.trim(),
        phone: answers.phone.trim(),
        website: website.trim(),
        openedAt,
        answers: {
          situation: answers.situation,
          hoursPerWeek: answers.hoursPerWeek,
          adsBudget: answers.adsBudget,
          currentRevenue: answers.currentRevenue,
          desiredRevenue: answers.desiredRevenue,
          upfrontInvestment: answers.upfrontInvestment,
          background: answers.background.trim(),
          interestReason: answers.interestReason.trim(),
        },
      })
      clearWorkshopDraft()
      setLoadingState({
        title: 'Almost there',
        detail: 'Redirecting you to the workshop now…',
      })
      navigateHard(WORKSHOP_HREF)
    } catch (error) {
      navigatingRef.current = false
      setLoadingState(null)
      setSubmitError(error.message || 'Something went wrong. Please try again.')
      setIsSubmitting(false)
    }
  }, [answers, isBusy, onSubmit, openedAt, step, stepIndex, website])

  const selectOption = (option) => {
    if (isBusy || navigatingRef.current) return
    const fromStep = stepIndex
    const dqPath = DQ_REDIRECTS[step.id]?.[option]
    setFieldError('')

    if (dqPath) {
      if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current)
      navigatingRef.current = true
      setAnswers((prev) => ({ ...prev, [step.id]: option }))
      const draftAnswers = { ...answers, [step.id]: '' }
      saveWorkshopDraft({
        stepIndex: fromStep,
        answers: draftAnswers,
        openedAt,
      })
      setLoadingState({
        title: 'One moment',
        detail: 'Loading the next page with important details…',
      })
      window.setTimeout(() => {
        navigateHard(dqPath)
      }, 180)
      return
    }

    setAnswers((prev) => ({ ...prev, [step.id]: option }))
    if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current)
    advanceTimerRef.current = window.setTimeout(() => {
      setStepIndex((i) => (i === fromStep ? Math.min(i + 1, TOTAL_STEPS - 1) : i))
    }, 220)
  }

  const onTextContinue = (e) => {
    e.preventDefault()
    goNext()
  }

  if (!isOpen) return null

  return (
    <div
      className="gpc-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gpc-register-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose && !isBusy) onClose()
      }}
    >
      <div className={`gpc-modal-box${loadingState ? ' is-loading' : ''}`}>
        <span className="gpc-glow-ring" aria-hidden="true">
          <span className="gpc-glow-spin" />
        </span>
        <button
          type="button"
          className="gpc-modal-close"
          onClick={onClose}
          aria-label="Close form"
          disabled={isBusy}
        >
          ×
        </button>

        {loadingState ? (
          <div className="gpc-loading-panel" role="status" aria-live="polite">
            <div className="gpc-loading-spinner" aria-hidden="true" />
            <p className="gpc-loading-title">{loadingState.title}</p>
            <p className="gpc-loading-detail">{loadingState.detail}</p>
            <div className="gpc-loading-bar" aria-hidden="true">
              <span />
            </div>
          </div>
        ) : null}

        <div className="gpc-modal-header">
          <h3 id="gpc-register-title">Register for the Workshop</h3>
          <p>A quick application to see if this workshop is the right fit for you.</p>
        </div>

        <div className="gpc-form-progress" aria-label="Application progress">
          <div className="gpc-form-progress-track">
            <div className="gpc-form-progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <span className="gpc-form-progress-text">
            {stepIndex + 1} / {TOTAL_STEPS}
          </span>
        </div>

        <form className="gpc-native-form" name="workshop-registration" onSubmit={onTextContinue} noValidate>
          <input
            type="text"
            name="website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            className="gpc-honeypot"
            aria-hidden="true"
          />

          <div className={`gpc-form-stage${entering ? ' is-entering' : ''}`} key={step.id}>
            <p className="gpc-question-number">Question {padStep(stepIndex + 1)}</p>
            <h4 className="gpc-question-title">{step.question}</h4>
            <p className="gpc-question-hint">{step.hint}</p>

            {step.type === 'choice' ? (
              <div className="gpc-options" role="radiogroup" aria-label={step.question}>
                {step.options.map((option, idx) => {
                  const selected = currentValue === option
                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className={`gpc-option${selected ? ' is-selected' : ''}`}
                      onClick={() => selectOption(option)}
                      disabled={isBusy}
                    >
                      <span className="gpc-option-index">{idx + 1}</span>
                      <span className="gpc-option-label">{option}</span>
                      <span className="gpc-option-arrow" aria-hidden="true">
                        →
                      </span>
                    </button>
                  )
                })}
              </div>
            ) : (
              <div className="gpc-text-block">
                {step.type === 'textarea' ? (
                  <textarea
                    ref={inputRef}
                    name={step.id}
                    value={currentValue}
                    onChange={(e) => {
                      setAnswers((prev) => ({ ...prev, [step.id]: e.target.value }))
                      setFieldError('')
                    }}
                    required
                    rows={5}
                    disabled={isBusy}
                    placeholder={step.placeholder}
                    className="gpc-input gpc-textarea"
                  />
                ) : (
                  <input
                    ref={inputRef}
                    type={step.type}
                    name={step.id}
                    value={currentValue}
                    onChange={(e) => {
                      setAnswers((prev) => ({ ...prev, [step.id]: e.target.value }))
                      setFieldError('')
                    }}
                    required
                    disabled={isBusy}
                    placeholder={step.placeholder}
                    autoComplete={step.autoComplete}
                    className="gpc-input"
                  />
                )}

                <button
                  type="submit"
                  className="gpc-continue"
                  disabled={isBusy || !canContinue}
                >
                  {isBusy
                    ? 'Please wait…'
                    : stepIndex === TOTAL_STEPS - 1
                      ? 'Submit Application'
                      : 'Continue →'}
                </button>
              </div>
            )}

            {fieldError ? <p className="gpc-error">{fieldError}</p> : null}
            {submitError ? <p className="gpc-error">{submitError}</p> : null}
          </div>
        </form>
      </div>

      <style jsx>{`
        .gpc-modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 99999;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1rem;
          background: rgba(3, 12, 24, 0.88);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          animation: gpcFadeIn 0.22s ease-out;
        }

        .gpc-modal-box {
          position: relative;
          width: min(780px, 100%);
          max-height: min(90vh, 720px);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          border-radius: 28px;
          background:
            radial-gradient(circle at 82% 0%, rgba(250, 204, 21, 0.14), transparent 34%),
            radial-gradient(circle at 8% 100%, rgba(56, 189, 248, 0.1), transparent 36%),
            #0b1524;
          border: 1px solid rgba(250, 204, 21, 0.22);
          box-shadow:
            0 44px 120px rgba(0, 0, 0, 0.72),
            0 10px 0 rgba(30, 73, 118, 0.55),
            0 0 0 1px rgba(250, 204, 21, 0.1),
            inset 0 1px 0 rgba(255, 255, 255, 0.14),
            inset 0 -18px 36px rgba(0, 0, 0, 0.28),
            0 0 42px rgba(250, 204, 21, 0.18);
          animation:
            gpcSlideUp 0.32s cubic-bezier(0.4, 0, 0.2, 1),
            gpcAmbientGlow 3.6s ease-in-out infinite;
        }

        .gpc-glow-ring {
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 2px;
          pointer-events: none;
          z-index: 1;
          overflow: hidden;
          -webkit-mask:
            linear-gradient(#000 0 0) content-box,
            linear-gradient(#000 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          filter: drop-shadow(0 0 5px rgba(250, 204, 21, 0.45))
            drop-shadow(0 0 12px rgba(250, 204, 21, 0.28));
        }

        .gpc-glow-spin {
          position: absolute;
          top: 50%;
          left: 50%;
          width: 160%;
          aspect-ratio: 1;
          transform: translate(-50%, -50%);
          background: conic-gradient(
            from 0deg,
            transparent 0deg,
            transparent 250deg,
            rgba(56, 189, 248, 0.15) 275deg,
            rgba(250, 204, 21, 0.55) 300deg,
            #fff8d1 318deg,
            #facc15 330deg,
            rgba(56, 189, 248, 0.7) 342deg,
            transparent 360deg
          );
          animation: gpcBorderTravel 4.2s linear infinite;
        }

        .gpc-modal-box::after {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: inherit;
          pointer-events: none;
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.12),
            inset 0 0 25px rgba(250, 204, 21, 0.06);
          z-index: 1;
        }

        .gpc-modal-box.is-loading .gpc-native-form,
        .gpc-modal-box.is-loading .gpc-modal-header,
        .gpc-modal-box.is-loading .gpc-form-progress {
          opacity: 0.18;
          pointer-events: none;
          filter: blur(1px);
        }

        .gpc-loading-panel {
          position: absolute;
          inset: 0;
          z-index: 5;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 0.75rem;
          padding: 2rem 1.5rem;
          text-align: center;
          background: rgba(8, 18, 32, 0.72);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
        }

        .gpc-loading-spinner {
          width: 46px;
          height: 46px;
          border-radius: 999px;
          border: 3px solid rgba(250, 204, 21, 0.2);
          border-top-color: #facc15;
          animation: gpcSpinLoader 0.75s linear infinite;
        }

        .gpc-loading-title {
          margin: 0.35rem 0 0;
          color: #fff;
          font-size: 1.15rem;
          font-weight: 700;
        }

        .gpc-loading-detail {
          margin: 0;
          max-width: 18rem;
          color: rgba(226, 232, 240, 0.75);
          font-size: 0.92rem;
          line-height: 1.45;
        }

        .gpc-loading-bar {
          margin-top: 0.55rem;
          width: min(220px, 70%);
          height: 4px;
          overflow: hidden;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.12);
        }

        .gpc-loading-bar span {
          display: block;
          width: 40%;
          height: 100%;
          border-radius: inherit;
          background: linear-gradient(90deg, #facc15, #fde68a, #38bdf8);
          animation: gpcLoadingSweep 1.1s ease-in-out infinite;
        }

        .gpc-modal-close {
          position: absolute;
          top: 1rem;
          right: 1rem;
          z-index: 6;
          width: 42px;
          height: 42px;
          border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.12);
          background: rgba(255, 255, 255, 0.05);
          color: rgba(255, 255, 255, 0.85);
          font-size: 1.5rem;
          line-height: 1;
          cursor: pointer;
          transition: background 0.2s ease, transform 0.15s ease;
        }

        .gpc-modal-close:hover:not(:disabled) {
          background: rgba(250, 204, 21, 0.15);
          transform: scale(1.04);
        }

        .gpc-modal-close:disabled {
          opacity: 0.35;
          cursor: not-allowed;
        }

        .gpc-modal-header {
          position: relative;
          z-index: 2;
          padding: 1.75rem 1.75rem 0.75rem;
          padding-right: 4rem;
        }

        .gpc-modal-header h3 {
          margin: 0;
          color: #fff;
          font-size: clamp(1.35rem, 2.4vw, 1.75rem);
          font-weight: 700;
          letter-spacing: -0.02em;
        }

        .gpc-modal-header p {
          margin: 0.45rem 0 0;
          color: rgba(226, 232, 240, 0.72);
          font-size: 0.95rem;
          line-height: 1.45;
        }

        .gpc-form-progress {
          position: relative;
          z-index: 2;
          display: flex;
          align-items: center;
          gap: 0.85rem;
          padding: 0.85rem 1.75rem 0.35rem;
        }

        .gpc-form-progress-track {
          flex: 1;
          height: 4px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.1);
          overflow: hidden;
        }

        .gpc-form-progress-fill {
          height: 100%;
          border-radius: inherit;
          background: linear-gradient(90deg, #facc15, #fde68a);
          box-shadow: 0 0 12px rgba(250, 204, 21, 0.55);
          transition: width 0.28s ease;
        }

        .gpc-form-progress-text {
          color: rgba(226, 232, 240, 0.65);
          font-size: 0.8rem;
          font-variant-numeric: tabular-nums;
          min-width: 3.2rem;
          text-align: right;
        }

        .gpc-native-form {
          position: relative;
          z-index: 2;
          flex: 1;
          min-height: 0;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        .gpc-honeypot {
          position: absolute;
          left: -9999px;
          opacity: 0;
          height: 0;
          width: 0;
          pointer-events: none;
        }

        .gpc-form-stage {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          padding: 0.85rem 1.75rem 1.75rem;
          scrollbar-width: thin;
          scrollbar-color: rgba(250, 204, 21, 0.35) transparent;
        }

        .gpc-form-stage.is-entering {
          animation: gpcStageIn 0.24s ease;
        }

        .gpc-question-number {
          margin: 0;
          color: #facc15;
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
        }

        .gpc-question-title {
          margin: 0.55rem 0 0;
          color: #fff;
          font-size: clamp(1.15rem, 2.2vw, 1.45rem);
          font-weight: 700;
          line-height: 1.3;
          letter-spacing: -0.015em;
        }

        .gpc-question-hint {
          margin: 0.45rem 0 1.1rem;
          color: rgba(226, 232, 240, 0.62);
          font-size: 0.9rem;
        }

        .gpc-options {
          display: flex;
          flex-direction: column;
          gap: 0.65rem;
        }

        .gpc-option {
          position: relative;
          display: flex;
          align-items: center;
          gap: 0.85rem;
          width: 100%;
          text-align: left;
          padding: 0.85rem 3.25rem 0.85rem 0.95rem;
          border-radius: 14px;
          border: 1px solid rgba(255, 255, 255, 0.12);
          background: rgba(255, 255, 255, 0.035);
          color: #fff;
          cursor: pointer;
          transition:
            border-color 0.18s ease,
            background 0.18s ease,
            transform 0.15s ease,
            box-shadow 0.18s ease;
        }

        .gpc-option:hover {
          border-color: rgba(250, 204, 21, 0.45);
          background: rgba(250, 204, 21, 0.08);
          transform: translateY(-1px);
        }

        .gpc-option.is-selected {
          border-color: rgba(250, 204, 21, 0.7);
          background: rgba(250, 204, 21, 0.12);
          box-shadow: 0 0 0 1px rgba(250, 204, 21, 0.2), 0 0 24px rgba(250, 204, 21, 0.12);
        }

        .gpc-option-index {
          flex-shrink: 0;
          width: 28px;
          height: 28px;
          border-radius: 999px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 0.8rem;
          font-weight: 600;
          color: rgba(226, 232, 240, 0.75);
          border: 1px solid rgba(255, 255, 255, 0.14);
          background: rgba(255, 255, 255, 0.04);
        }

        .gpc-option.is-selected .gpc-option-index {
          color: #0f172a;
          background: #facc15;
          border-color: #facc15;
        }

        .gpc-option-label {
          flex: 1;
          font-size: 0.98rem;
          line-height: 1.35;
          font-weight: 500;
        }

        .gpc-option-arrow {
          position: absolute;
          right: 1rem;
          color: rgba(226, 232, 240, 0.45);
          font-size: 1.05rem;
        }

        .gpc-option.is-selected .gpc-option-arrow {
          color: #facc15;
        }

        .gpc-text-block {
          display: flex;
          flex-direction: column;
          gap: 0.9rem;
        }

        .gpc-input {
          width: 100%;
          border-radius: 14px;
          border: 1px solid rgba(255, 255, 255, 0.14);
          background: rgba(255, 255, 255, 0.045);
          color: #fff;
          padding: 0.95rem 1rem;
          font-size: 1rem;
          outline: none;
          transition: border-color 0.18s ease, box-shadow 0.18s ease;
        }

        .gpc-input::placeholder {
          color: rgba(226, 232, 240, 0.4);
        }

        .gpc-input:focus {
          border-color: rgba(250, 204, 21, 0.65);
          box-shadow: 0 0 0 3px rgba(250, 204, 21, 0.15);
        }

        .gpc-textarea {
          resize: vertical;
          min-height: 120px;
          line-height: 1.5;
        }

        .gpc-continue {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          padding: 0.95rem 1.25rem;
          border-radius: 14px;
          border: 2px solid #000;
          background: #facc15;
          color: #0f172a;
          font-size: 1.05rem;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.18s ease, transform 0.15s ease, opacity 0.18s ease;
        }

        .gpc-continue:hover:not(:disabled) {
          background: #fde047;
          transform: translateY(-1px);
        }

        .gpc-continue:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }

        .gpc-error {
          margin: 0.85rem 0 0;
          padding: 0.75rem 0.9rem;
          border-radius: 12px;
          border: 1px solid rgba(248, 113, 113, 0.35);
          background: rgba(127, 29, 29, 0.35);
          color: #fecaca;
          font-size: 0.9rem;
        }

        @keyframes gpcFadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes gpcSlideUp {
          from {
            opacity: 0;
            transform: translateY(18px) scale(0.97);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes gpcStageIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes gpcBorderTravel {
          to {
            transform: translate(-50%, -50%) rotate(360deg);
          }
        }

        @keyframes gpcSpinLoader {
          to {
            transform: rotate(360deg);
          }
        }

        @keyframes gpcLoadingSweep {
          0% {
            transform: translateX(-120%);
          }
          100% {
            transform: translateX(320%);
          }
        }

        @keyframes gpcAmbientGlow {
          0%,
          100% {
            box-shadow:
              0 44px 120px rgba(0, 0, 0, 0.72),
              0 10px 0 rgba(30, 73, 118, 0.55),
              0 0 0 1px rgba(250, 204, 21, 0.1),
              inset 0 1px 0 rgba(255, 255, 255, 0.14),
              inset 0 -18px 36px rgba(0, 0, 0, 0.28),
              0 0 36px rgba(250, 204, 21, 0.14);
          }
          50% {
            box-shadow:
              0 44px 120px rgba(0, 0, 0, 0.72),
              0 10px 0 rgba(30, 73, 118, 0.55),
              0 0 0 1px rgba(250, 204, 21, 0.18),
              inset 0 1px 0 rgba(255, 255, 255, 0.14),
              inset 0 -18px 36px rgba(0, 0, 0, 0.28),
              0 0 58px rgba(250, 204, 21, 0.3);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .gpc-glow-spin {
            animation: none !important;
          }

          .gpc-modal-box {
            animation: gpcSlideUp 0.32s cubic-bezier(0.4, 0, 0.2, 1) !important;
          }
        }

        @media (max-width: 640px) {
          .gpc-modal-overlay {
            padding: 0.5rem;
            align-items: flex-end;
          }

          .gpc-modal-box {
            max-height: 94vh;
            border-radius: 22px 22px 16px 16px;
          }

          .gpc-modal-header,
          .gpc-form-progress,
          .gpc-form-stage {
            padding-left: 1.15rem;
            padding-right: 1.15rem;
          }

          .gpc-modal-header {
            padding-top: 1.35rem;
          }

          .gpc-option-label {
            font-size: 0.92rem;
          }
        }
      `}</style>
    </div>
  )
}
