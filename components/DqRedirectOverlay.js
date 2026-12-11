'use client'

export default function DqRedirectOverlay({
  open,
  title = 'Taking you back',
  detail = 'Reopening your workshop application…',
  tone = 'light',
}) {
  if (!open) return null

  const isDark = tone === 'dark'

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center px-6 ${
        isDark ? 'bg-[#0b1524]/92' : 'bg-[#0b1524]/78'
      } backdrop-blur-md`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div
        className={`w-full max-w-sm rounded-3xl border-2 px-6 py-8 text-center shadow-2xl ${
          isDark
            ? 'border-yellow-400/35 bg-[#0f2d4a] text-white'
            : 'border-black/10 bg-white text-[#0f2d4a]'
        }`}
      >
        <div
          className={`mx-auto h-12 w-12 animate-spin rounded-full border-[3px] ${
            isDark ? 'border-white/20 border-t-yellow-400' : 'border-[#1e4976]/20 border-t-yellow-500'
          }`}
        />
        <p className="mt-5 text-lg font-bold">{title}</p>
        <p className={`mt-2 text-sm leading-relaxed ${isDark ? 'text-white/75' : 'text-[#1e4976]/85'}`}>
          {detail}
        </p>
        <div
          className={`relative mx-auto mt-5 h-1 w-40 overflow-hidden rounded-full ${
            isDark ? 'bg-white/15' : 'bg-[#1e4976]/15'
          }`}
        >
          <span className="gpc-dq-sweep absolute inset-y-0 left-0 w-2/5 rounded-full bg-gradient-to-r from-yellow-400 via-yellow-200 to-sky-400" />
        </div>
      </div>
      <style jsx global>{`
        @keyframes gpc-dq-sweep {
          0% {
            transform: translateX(-130%);
          }
          100% {
            transform: translateX(330%);
          }
        }
        .gpc-dq-sweep {
          animation: gpc-dq-sweep 1.05s ease-in-out infinite;
        }
      `}</style>
    </div>
  )
}
