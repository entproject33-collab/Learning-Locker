export function Logo({ className }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className ?? ""}`}>
      <svg
        viewBox="0 0 40 40"
        className="size-9 shrink-0"
        aria-hidden="true"
        focusable="false"
      >
        <rect width="40" height="40" rx="11" fill="currentColor" />
        <rect
          x="10.25"
          y="8.25"
          width="19.5"
          height="23.5"
          rx="3"
          fill="none"
          stroke="var(--color-paper)"
          strokeWidth="2.2"
        />
        <path
          d="M15.5 14.25h8.5M15.5 18.25h5.5"
          stroke="var(--color-paper)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="25.6" cy="25" r="1.9" fill="var(--color-highlight)" />
      </svg>
      <span className="text-[17px] font-extrabold tracking-[-0.035em]">
        Learning Locker
      </span>
    </span>
  );
}
