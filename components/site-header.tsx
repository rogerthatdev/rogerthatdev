"use client";

import Link from "next/link";

const ROLE_WORDS = [
  "relations",
  "experience",
  "education",
  "success",
  "relations",
] as const;

const SOCIAL_LINKS = {
  github: "https://github.com/rogerthatdev",
  linkedin: "https://www.linkedin.com/in/rogermartinez/",
} as const;

export function SiteHeader({ onReset }: { onReset?: () => void }) {
  return (
    <header className="fixed inset-x-0 top-0 z-40 h-16 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-full w-full max-w-[44rem] items-center justify-between gap-4 px-6">
        <Link
          href="/"
          onClick={(e) => {
            if (!onReset) return;
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
              return;
            }
            e.preventDefault();
            onReset();
          }}
          className="flex shrink-0 items-center gap-2 focus:outline-none"
        >
          <span className="font-mono text-lg font-semibold text-slate-900">
            R/M
          </span>
          <span className="font-mono text-sm text-slate-900">
            rogerthat.dev
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-3.5">
          <div className="hidden items-center font-mono text-[11px] text-slate-500 min-[480px]:flex sm:text-xs">
            <span className="sr-only">
              developer relations, experience, education, and success
            </span>
            <span aria-hidden className="inline-flex items-center">
              <span className="h-5 leading-5">developer&nbsp;</span>
              <span className="inline-block h-5 w-[10ch] overflow-hidden text-left">
                <span className="animate-role-swipe flex flex-col text-slate-700">
                  {ROLE_WORDS.map((word, index) => (
                    <span key={`${word}-${index}`} className="h-5 leading-5">
                      {word}
                    </span>
                  ))}
                </span>
              </span>
            </span>
          </div>

          <span
            aria-hidden
            className="hidden h-3.5 w-px bg-slate-200 min-[480px]:block"
          />

          <div className="flex items-center gap-3">
            <a
              href={SOCIAL_LINKS.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub"
              title="GitHub"
              className="text-slate-400 transition-colors hover:text-slate-900"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
                className="h-[15px] w-[15px]"
              >
                <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
              </svg>
            </a>
            <a
              href={SOCIAL_LINKS.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
              title="LinkedIn"
              className="text-slate-400 transition-colors hover:text-slate-900"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
                className="h-[15px] w-[15px]"
              >
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
