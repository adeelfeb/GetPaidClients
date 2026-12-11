export default function Loading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0f2d4a] px-6 text-white">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="h-11 w-11 animate-spin rounded-full border-[3px] border-white/20 border-t-yellow-400" />
        <p className="text-lg font-semibold">Loading details…</p>
        <p className="max-w-sm text-sm text-white/75">
          Preparing the setup investment breakdown for you.
        </p>
      </div>
    </main>
  )
}
