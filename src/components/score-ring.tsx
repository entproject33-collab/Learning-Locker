"use client";

import { useEffect, useState } from "react";

export function ScoreRing({ correct, total }: { correct: number; total: number }) {
  const [progress, setProgress] = useState(0);
  const percent = total > 0 ? Math.round((correct / total) * 100) : 0;
  const radius = 62;
  const circumference = 2 * Math.PI * radius;

  useEffect(() => {
    const timer = window.setTimeout(() => setProgress(percent), 180);
    return () => window.clearTimeout(timer);
  }, [percent]);

  return (
    <div className="relative flex size-40 items-center justify-center sm:size-44">
      <svg viewBox="0 0 160 160" className="size-full -rotate-90" aria-hidden="true">
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke="var(--color-line)"
          strokeWidth="10"
        />
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke="var(--color-cobalt)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - (progress / 100) * circumference}
          className="transition-[stroke-dashoffset] duration-1000 ease-out"
        />
      </svg>
      <div className="absolute text-center">
        <p className="font-serif text-5xl leading-none">
          {correct}
          <span className="text-2xl text-muted">/{total}</span>
        </p>
        <p className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-muted">
          {percent}% correct
        </p>
      </div>
    </div>
  );
}
