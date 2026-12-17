// Site-wide archival colophon footer rendered as a Server Component.
import React from 'react';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-line bg-bg safe-px pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] pt-5 view-enter">
      <div className="mx-auto max-w-[1240px] flex flex-col sm:flex-row items-center justify-between gap-2 text-[12px] leading-4 text-ink-muted text-center sm:text-left">
        <span className="font-mono tracking-[0.01em]">
          SOCS 005 — Rizal Course Reviewer · {year}
        </span>
        <span>Made by JR</span>
      </div>
    </footer>
  );
}
