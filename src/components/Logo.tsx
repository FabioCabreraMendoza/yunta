export function LogoMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="#1C00FF" />
      <path d="M12 22c6 0 10 4 20 4s14-4 20-4" fill="none" stroke="#00FFC8" strokeWidth="6" strokeLinecap="round" />
      <circle cx="22" cy="40" r="8" fill="#fff" />
      <circle cx="42" cy="40" r="8" fill="#BAB2FF" />
    </svg>
  )
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark />
      <span className={`text-xl font-extrabold tracking-tight ${light ? 'text-white' : 'text-ink'}`}>yunta</span>
    </span>
  )
}
