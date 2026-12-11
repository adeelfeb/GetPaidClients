export default function Loading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#e8f1f8] px-6 text-[#0f2d4a]">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="h-11 w-11 animate-spin rounded-full border-[3px] border-[#1e4976]/20 border-t-yellow-400" />
        <p className="text-lg font-semibold">Loading details…</p>
        <p className="max-w-sm text-sm text-[#1e4976]/80">
          Preparing the ads &amp; software budget breakdown for you.
        </p>
      </div>
    </main>
  )
}
