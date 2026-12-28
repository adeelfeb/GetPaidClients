import { useEffect } from 'react'
import Head from 'next/head'
import Script from 'next/script'
import Footer from '../components/designndev/Footer'
import { sendConversion } from '../utils/tracking'

const CALENDLY_URL = 'https://calendly.com/yspmediafunnel/15min'
const BOOKING_LABEL = process.env.NEXT_PUBLIC_GOOGLE_ADS_BOOKING_LABEL
const BOOKING_GUARD_KEY = 'gpc_calendly_booking_tracked'

export default function BookCallPage() {
  useEffect(() => {
    const handleMessage = (event) => {
      if (event.origin !== 'https://calendly.com') return
      if (event.data?.event !== 'calendly.event_scheduled') return

      try {
        if (window.sessionStorage?.getItem(BOOKING_GUARD_KEY) === '1') return
        window.sessionStorage?.setItem(BOOKING_GUARD_KEY, '1')
      } catch {
        /* sessionStorage unavailable: still report once per page view */
      }

      window.dataLayer = window.dataLayer || []
      window.dataLayer.push({ event: 'calendly_booking' })

      if (BOOKING_LABEL) {
        sendConversion(BOOKING_LABEL, { value: 1.0, currency: 'INR' })
      }
      if (typeof window.fbq === 'function') {
        window.fbq('track', 'Lead')
      }
    }

    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [])

  return (
    <>
      <Head>
        <title>Book a Call | GetPaid Clients</title>
        <meta
          name="description"
          content="Book a 15-minute call with the GetPaid Clients team to discuss your client acquisition system."
        />
        <meta property="og:title" content="Book a Call | GetPaid Clients" />
        <meta property="og:type" content="website" />
      </Head>
      <div className="min-h-screen bg-gradient-to-b from-zinc-700 via-zinc-900 to-black flex flex-col">
        <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <h1 className="text-2xl sm:text-3xl font-bold text-white text-center mb-8 tracking-tight">
            Book Your 15-Minute Call
          </h1>
          <div
            className="calendly-inline-widget rounded-lg overflow-hidden bg-white"
            data-url={CALENDLY_URL}
            style={{ minWidth: '320px', height: '700px' }}
          />
        </main>
        <Footer />
      </div>
      <Script
        src="https://assets.calendly.com/assets/external/widget.js"
        strategy="afterInteractive"
      />
    </>
  )
}
