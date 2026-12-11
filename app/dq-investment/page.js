'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import DqRedirectOverlay from '../../components/DqRedirectOverlay'

const RESUME_HREF = '/?resume=register'

const SETUP_STEPS = [
  {
    title: 'Client acquisition system',
    body: 'The outreach, ads and booking path that turns cold traffic into conversations with international buyers.',
  },
  {
    title: 'Offer pages and conversion flow',
    body: 'The messaging, landing pages and follow-up needed to sell your AI software / service offer.',
  },
  {
    title: 'Delivery tools and software stack',
    body: 'The CRM, automation and product stack used to fulfill work without hiring a large team.',
  },
  {
    title: 'Retention and recurring revenue',
    body: 'The system that upgrades one-off clients into retainers and predictable monthly income.',
  },
]

export default function DqInvestmentPage() {
  const router = useRouter()
  const [redirecting, setRedirecting] = useState(false)
  const redirectingRef = useRef(false)
  const fallbackTimerRef = useRef(null)

  useEffect(
    () => () => {
      if (fallbackTimerRef.current) window.clearTimeout(fallbackTimerRef.current)
    },
    [],
  )

  useEffect(() => {
    try {
      router.prefetch('/')
    } catch {
      /* ignore */
    }
    const link = document.createElement('link')
    link.rel = 'prefetch'
    link.href = RESUME_HREF
    link.as = 'document'
    document.head.appendChild(link)
    return () => link.remove()
  }, [router])

  const goBackToForm = () => {
    if (redirectingRef.current) return
    redirectingRef.current = true
    setRedirecting(true)
    try {
      sessionStorage.setItem('gpc-workshop-resume-pending', '1')
    } catch {
      /* ignore */
    }
    try {
      router.push(RESUME_HREF)
    } catch {
      window.location.assign(RESUME_HREF)
      return
    }
    // Only hard-fallback if soft navigation clearly stalled.
    fallbackTimerRef.current = window.setTimeout(() => {
      if (document.visibilityState === 'visible' && redirectingRef.current) {
        window.location.assign(RESUME_HREF)
      }
    }, 4000)
  }

  return (
    <main className="min-h-screen bg-[#e8f1f8] text-slate-900">
      <DqRedirectOverlay
        open={redirecting}
        title="Taking you back"
        detail="Reopening your workshop application so you can update your answer…"
        tone="dark"
      />
      <div className="grid min-h-screen lg:grid-cols-2">
        <section className="relative overflow-hidden bg-[#0f2d4a] px-6 py-10 text-white sm:px-10 sm:py-14 lg:px-12 lg:py-16">
          <div
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{
              backgroundImage:
                'linear-gradient(rgba(250,204,21,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(250,204,21,0.08) 1px, transparent 1px)',
              backgroundSize: '32px 32px',
            }}
            aria-hidden
          />
          <div
            className="pointer-events-none absolute -right-16 top-10 h-72 w-72 rounded-full border border-yellow-400/20"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute -right-4 top-28 h-48 w-48 rounded-full border border-sky-300/15"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 85% 15%, rgba(250,204,21,0.2), transparent 40%), radial-gradient(circle at 15% 90%, rgba(56,189,248,0.14), transparent 45%)',
            }}
            aria-hidden
          />

          <div className="relative flex h-full flex-col">
            <Link href="/" className="mb-10 inline-block w-fit" aria-label="GetPaid Clients home">
              <Image
                src="/getpaid-logo.svg"
                alt="GetPaid Clients"
                width={200}
                height={44}
                className="h-9 w-auto brightness-0 invert sm:h-10"
                priority
              />
            </Link>

            <p className="inline-flex w-fit items-center gap-2 rounded-full border border-yellow-400/30 bg-yellow-400/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-yellow-300">
              <span className="h-2 w-2 rounded-full bg-yellow-400 shadow-[0_0_10px_rgba(250,204,21,0.85)]" />
              One workshop requirement is missing
            </p>

            <h1 className="mt-8 max-w-xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.4rem]">
              Building this agency requires a{' '}
              <span className="text-yellow-400">₹20,000–₹30,000</span> upfront investment.
            </h1>

            <p className="mt-6 max-w-lg text-base leading-relaxed text-white/80 sm:text-lg">
              The entire system is built as one connected client journey. If the setup budget is not
              available, we cannot help you install the model properly.
            </p>

            <div className="mt-10 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/15 bg-white/5 px-4 py-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/55">
                  One-time business setup
                </p>
                <p className="mt-1 text-xl font-bold text-yellow-400">₹20,000–₹30,000</p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/5 px-4 py-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/55">
                  Ongoing ads &amp; tools
                </p>
                <p className="mt-1 text-xl font-bold text-yellow-400">₹1,500/day minimum</p>
              </div>
            </div>

            <p className="mt-auto pt-12 text-sm leading-relaxed text-white/65">
              If ₹20,000–₹30,000 is not comfortable right now, that is okay. It is better to wait and build
              the funds than start with an incomplete system or put yourself under financial pressure.
            </p>
          </div>
        </section>

        <section className="relative flex flex-col bg-[#e8f1f8] px-6 py-10 sm:px-10 sm:py-14 lg:px-12 lg:py-16">
          <div
            className="pointer-events-none absolute inset-0 opacity-50"
            style={{
              background:
                'radial-gradient(ellipse 55% 40% at 100% 0%, rgba(250,204,21,0.18), transparent 55%)',
            }}
            aria-hidden
          />

          <div className="relative flex flex-1 flex-col">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#1e4976]/75">
              Why the setup is required
            </p>
            <h2 className="mt-3 max-w-xl text-3xl font-bold leading-tight text-[#0f2d4a] sm:text-4xl">
              It works when the full system works together.
            </h2>

            <ol className="mt-10 space-y-0">
              {SETUP_STEPS.map((item, index) => (
                <li
                  key={item.title}
                  className="border-t border-[#1e4976]/15 py-5 first:border-t-0 first:pt-0"
                >
                  <div className="flex gap-4">
                    <span className="shrink-0 text-sm font-bold text-yellow-500">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <h3 className="text-lg font-bold text-[#0f2d4a]">{item.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-[#1e4976]/85 sm:text-base">
                        {item.body}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-auto space-y-4 pt-10">
              <p className="text-sm text-[#1e4976]/85">
                Selected the wrong answer? Return to the form and update it to continue.
              </p>
              <button
                type="button"
                onClick={goBackToForm}
                disabled={redirecting}
                className="inline-flex w-full items-center justify-center rounded-full border-2 border-black bg-yellow-400 px-7 py-3.5 text-sm font-bold uppercase tracking-wide text-slate-900 shadow-md transition hover:bg-yellow-300 disabled:cursor-wait disabled:opacity-70 sm:w-auto"
              >
                {redirecting ? 'Redirecting…' : 'I can invest — go back'}
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
