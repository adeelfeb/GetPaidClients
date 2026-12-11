'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import DqRedirectOverlay from '../../components/DqRedirectOverlay'

const RESUME_HREF = '/?resume=register'

function formatInr(value) {
  return `₹${Math.round(value).toLocaleString('en-IN')}`
}

export default function DqAdBudgetPage() {
  const router = useRouter()
  const [redirecting, setRedirecting] = useState(false)
  const redirectingRef = useRef(false)
  const fallbackTimerRef = useRef(null)
  const [dailyBudget, setDailyBudget] = useState(1500)
  const [costPerClient, setCostPerClient] = useState(1000)
  const [starterOffer, setStarterOffer] = useState(1999)
  const [upgradeRate, setUpgradeRate] = useState(10)
  const [retainerPrice, setRetainerPrice] = useState(50000)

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

  const math = useMemo(() => {
    const monthlyAdSpend = dailyBudget * 30
    const clients = costPerClient > 0 ? Math.floor(monthlyAdSpend / costPerClient) : 0
    const starterRevenue = clients * starterOffer
    const retainers = Math.floor((clients * upgradeRate) / 100)
    const retainerRevenue = retainers * retainerPrice
    const gross = starterRevenue + retainerRevenue
    const afterAds = gross - monthlyAdSpend
    return { monthlyAdSpend, clients, starterRevenue, retainers, retainerRevenue, gross, afterAds }
  }, [dailyBudget, costPerClient, starterOffer, upgradeRate, retainerPrice])

  const goBackToForm = () => {
    if (redirectingRef.current) return
    redirectingRef.current = true
    setRedirecting(true)
    try {
      sessionStorage.setItem('gpc-workshop-resume-pending', '1')
    } catch {
      /* ignore */
    }
    // Soft nav first (faster). Fallback to hard assign if it stalls.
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
      />
      <div
        className="pointer-events-none fixed inset-0 opacity-70"
        style={{
          background:
            'radial-gradient(ellipse 60% 45% at 90% 0%, rgba(250,204,21,0.22), transparent 55%), radial-gradient(ellipse 50% 40% at 0% 100%, rgba(30,73,118,0.18), transparent 50%)',
        }}
        aria-hidden
      />
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(30,73,118,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(30,73,118,0.06) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
        aria-hidden
      />

      <div className="relative mx-auto max-w-6xl px-4 pb-32 pt-8 sm:px-6 sm:pt-12 lg:px-8">
        <div className="mb-8 flex items-center justify-between gap-4">
          <Link href="/" className="inline-block" aria-label="GetPaid Clients home">
            <Image
              src="/getpaid-logo.svg"
              alt="GetPaid Clients"
              width={200}
              height={44}
              className="h-9 w-auto sm:h-10"
              priority
            />
          </Link>
        </div>

        <p className="mb-4 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#1e4976]">
          <span className="h-2 w-2 rounded-full bg-yellow-400 shadow-[0_0_10px_rgba(250,204,21,0.8)]" />
          One workshop requirement is missing
        </p>

        <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
          <h1 className="text-4xl font-bold leading-[1.05] tracking-tight text-[#0f2d4a] sm:text-5xl md:text-6xl lg:text-[4.25rem]">
            This path needs at least{' '}
            <span className="text-yellow-500">₹1,500/day</span> in ads &amp; software.
          </h1>
          <div>
            <p className="text-base leading-relaxed text-[#1e4976]/90 sm:text-lg">
              This is the working budget used to reach international clients and run the acquisition systems
              taught in the workshop. Without it, there is not enough traffic or data for the model to work
              properly.
            </p>
            <p className="mt-5 text-xs font-bold uppercase tracking-[0.14em] text-[#1e4976]/70">
              Minimum monthly ads &amp; tools budget
            </p>
            <p className="mt-1 text-3xl font-bold text-[#0f2d4a] sm:text-4xl">{formatInr(dailyBudget * 30)}</p>
          </div>
        </div>

        <section className="mt-12 grid gap-6 lg:grid-cols-2" aria-label="Ads budget calculator">
          <div className="space-y-4 rounded-3xl border-2 border-[#1e4976]/15 bg-white/80 p-5 shadow-sm sm:p-6">
            <SliderRow
              label="Daily ads & software budget"
              value={dailyBudget}
              min={500}
              max={5000}
              step={100}
              onChange={setDailyBudget}
              display={formatInr(dailyBudget)}
            />
            <SliderRow
              label="Ad cost for one paying client"
              value={costPerClient}
              min={300}
              max={3000}
              step={50}
              onChange={setCostPerClient}
              display={formatInr(costPerClient)}
            />
            <SliderRow
              label="Starter offer / first project price"
              value={starterOffer}
              min={999}
              max={9999}
              step={100}
              onChange={setStarterOffer}
              display={formatInr(starterOffer)}
            />
            <SliderRow
              label="Clients who move to retainer"
              value={upgradeRate}
              min={5}
              max={30}
              step={1}
              onChange={setUpgradeRate}
              display={`${upgradeRate}%`}
            />
            <SliderRow
              label="Retainer / premium offer price"
              value={retainerPrice}
              min={10000}
              max={150000}
              step={1000}
              onChange={setRetainerPrice}
              display={formatInr(retainerPrice)}
            />
          </div>

          <div className="relative overflow-hidden rounded-3xl border-2 border-black bg-[#0f2d4a] p-6 text-white shadow-xl sm:p-8">
            <div
              className="pointer-events-none absolute inset-0 opacity-40"
              style={{
                background:
                  'radial-gradient(circle at 80% 10%, rgba(250,204,21,0.25), transparent 40%), radial-gradient(circle at 10% 90%, rgba(56,189,248,0.18), transparent 42%)',
              }}
              aria-hidden
            />
            <div className="relative">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/60">
                Possible monthly revenue
              </p>
              <p className="mt-2 text-4xl font-bold text-yellow-400 sm:text-5xl">{formatInr(math.gross)}</p>
              <p className="mt-3 text-sm text-white/75">
                A simple example of what the numbers may look like when you invest in getting international
                clients.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
                <Stat label="Monthly ad spend" value={formatInr(math.monthlyAdSpend)} />
                <Stat label="Paying clients" value={String(math.clients)} />
                <Stat label="Retainer clients" value={String(math.retainers)} />
                <Stat label="Starter revenue" value={formatInr(math.starterRevenue)} />
                <Stat label="Retainer revenue" value={formatInr(math.retainerRevenue)} />
                <Stat label="Revenue after ads" value={formatInr(math.afterAds)} />
              </div>

              <p className="mt-6 text-xs leading-relaxed text-white/55">
                This is a projection, not a guarantee. It only subtracts ad spend—not taxes, refunds, team
                costs or delivery costs. Actual results depend on your offer, audience and conversion rate.
              </p>
            </div>
          </div>
        </section>

        <div className="mt-10 max-w-2xl">
          <p className="text-lg font-semibold text-[#0f2d4a]">
            Ready to commit at least ₹1,500/day?
          </p>
          <p className="mt-1 text-[#1e4976]/85">
            Go back and update your answer to continue the workshop application.
          </p>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0b1524]/92 px-4 py-4 backdrop-blur-xl sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-white/75">
            Selected the wrong answer? Return to the form and update it to continue.
          </p>
          <button
            type="button"
            onClick={goBackToForm}
            disabled={redirecting}
            className="inline-flex items-center justify-center rounded-full border-2 border-black bg-yellow-400 px-7 py-3 text-sm font-bold uppercase tracking-wide text-slate-900 shadow-md transition hover:bg-yellow-300 disabled:cursor-wait disabled:opacity-70"
          >
            {redirecting ? 'Redirecting…' : 'I can invest — go back'}
          </button>
        </div>
      </div>
    </main>
  )
}

function SliderRow({ label, value, min, max, step, onChange, display }) {
  return (
    <label className="block">
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-[#1e4976]">{label}</span>
        <span className="text-sm font-bold text-[#0f2d4a]">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="gpc-dq-range w-full"
      />
      <style jsx>{`
        .gpc-dq-range {
          appearance: none;
          height: 4px;
          border-radius: 999px;
          background: rgba(15, 45, 74, 0.18);
          outline: none;
        }
        .gpc-dq-range::-webkit-slider-thumb {
          appearance: none;
          width: 18px;
          height: 18px;
          border-radius: 999px;
          background: #0f2d4a;
          border: 2px solid #facc15;
          cursor: pointer;
          box-shadow: 0 0 0 3px rgba(250, 204, 21, 0.2);
        }
        .gpc-dq-range::-moz-range-thumb {
          width: 18px;
          height: 18px;
          border-radius: 999px;
          background: #0f2d4a;
          border: 2px solid #facc15;
          cursor: pointer;
        }
      `}</style>
    </label>
  )
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-white/15 bg-white/5 px-3 py-2.5">
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/50">{label}</p>
      <p className="mt-0.5 font-semibold text-white">{value}</p>
    </div>
  )
}
