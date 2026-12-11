"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { SiteHeader } from "@/components/site-header";

export interface SerializedPost {
  slug: string;
  title: string;
  dateLabel: string;
  contentHtml: string;
}

interface BlogShellProps {
  posts: SerializedPost[];
  initialSlug?: string | null;
}

export function BlogShell({ posts, initialSlug = null }: BlogShellProps) {
  const pathname = usePathname();
  const [activeSlug, setActiveSlug] = useState<string | null>(initialSlug);
  const [isRailExpanded, setIsRailExpanded] = useState(false);
  const [enteredFromHome, setEnteredFromHome] = useState(false);
  const [isExitingHome, setIsExitingHome] = useState(false);

  const suppressHoverUntilRef = useRef(0);
  const requireReenterRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);
  const activeSlugRef = useRef<string | null>(initialSlug);
  activeSlugRef.current = activeSlug;

  const clearHomeExitTimer = useCallback(() => {
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
  }, []);

  const startHomeExitAnimation = useCallback(() => {
    clearHomeExitTimer();
    const canAnimate =
      window.matchMedia("(min-width: 768px)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!canAnimate) {
      setIsExitingHome(false);
      return;
    }
    setIsExitingHome(true);
    // Safety fallback in case animationend doesn't fire (e.g., viewport resize mid-flight).
    exitTimerRef.current = window.setTimeout(() => {
      setIsExitingHome(false);
      exitTimerRef.current = null;
    }, 1050);
  }, [clearHomeExitTimer]);

  useEffect(() => clearHomeExitTimer, [clearHomeExitTimer]);

  const activePost = useMemo(
    () => (activeSlug ? posts.find((p) => p.slug === activeSlug) ?? null : null),
    [activeSlug, posts],
  );

  const isArticleOpen = activePost !== null;
  const showTitles = !isArticleOpen || isRailExpanded;

  // Keep state synced with browser Back/Forward navigation.
  useEffect(() => {
    const match = pathname.match(/^\/blog\/([^/]+)$/);
    const nextSlug = match ? decodeURIComponent(match[1]) : null;
    if (activeSlugRef.current !== nextSlug) {
      const fromHome = activeSlugRef.current === null && nextSlug !== null;
      setEnteredFromHome(fromHome);
      setIsRailExpanded(false);
      if (fromHome) {
        suppressHoverUntilRef.current = performance.now() + 980;
        startHomeExitAnimation();
      } else {
        clearHomeExitTimer();
        setIsExitingHome(false);
      }
      setActiveSlug(nextSlug);
    }
    const matchedPost = nextSlug
      ? posts.find((p) => p.slug === nextSlug)
      : null;
    document.title = matchedPost
      ? `${matchedPost.title} — rogerthat.dev`
      : "rogerthat.dev";
  }, [pathname, posts, startHomeExitAnimation, clearHomeExitTimer]);

  // Allow Escape key to collapse an expanded rail.
  useEffect(() => {
    if (!isRailExpanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsRailExpanded(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isRailExpanded]);

  const selectPost = useCallback(
    (slug: string) => {
      const target = posts.find((p) => p.slug === slug);
      if (!target) return;

      const fromHome = activeSlug === null;
      suppressHoverUntilRef.current = performance.now() + (fromHome ? 980 : 450);
      requireReenterRef.current = true;
      setIsRailExpanded(false);

      if (slug === activeSlug) return;

      setEnteredFromHome(fromHome);
      if (fromHome) {
        startHomeExitAnimation();
      } else {
        clearHomeExitTimer();
        setIsExitingHome(false);
      }
      setActiveSlug(slug);

      const nextUrl = `/blog/${slug}`;
      if (window.location.pathname !== nextUrl) {
        window.history.pushState(null, "", nextUrl);
      }
      document.title = `${target.title} — rogerthat.dev`;
      window.scrollTo({ top: 0, behavior: "instant" });
    },
    [activeSlug, posts, startHomeExitAnimation, clearHomeExitTimer],
  );

  const resetToHome = useCallback(() => {
    clearHomeExitTimer();
    setIsExitingHome(false);
    suppressHoverUntilRef.current = performance.now() + 500;
    requireReenterRef.current = false;
    setIsRailExpanded(false);

    if (activeSlug === null) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setEnteredFromHome(false);
    setActiveSlug(null);

    if (window.location.pathname !== "/") {
      window.history.pushState(null, "", "/");
    }
    document.title = "rogerthat.dev";
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [activeSlug, clearHomeExitTimer]);

  const tryExpandRail = useCallback(() => {
    if (!isArticleOpen) return;
    if (performance.now() < suppressHoverUntilRef.current) return;
    if (requireReenterRef.current) return;
    setIsRailExpanded(true);
  }, [isArticleOpen]);

  const handleItemEnter = useCallback(
    (slug: string) => {
      if (!isArticleOpen) return;
      if (performance.now() < suppressHoverUntilRef.current) return;
      if (requireReenterRef.current && slug === activeSlug) return;
      requireReenterRef.current = false;
      setIsRailExpanded(true);
    },
    [activeSlug, isArticleOpen],
  );

  const handleRailLeave = useCallback(() => {
    requireReenterRef.current = false;
    setIsRailExpanded(false);
  }, []);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <SiteHeader onReset={resetToHome} />

      {/* Sliding post list -> collapsed dates left pane -> hover-expanded navigation */}
      <aside
        aria-label="Posts"
        onMouseLeave={handleRailLeave}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget && e.animationName === "railExitHome") {
            clearHomeExitTimer();
            setIsExitingHome(false);
          }
        }}
        className={`fixed bottom-0 top-16 z-30 overflow-x-hidden overflow-y-auto ${
          isExitingHome
            ? "animate-rail-exit-home transition-none"
            : "transition-[left,width,background-color,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        } ${
          !isArticleOpen
            ? "left-0 w-full border-r border-transparent bg-transparent shadow-none md:left-[calc(50%-22rem)] md:w-[44rem]"
            : isRailExpanded
              ? "left-0 w-[min(44rem,calc(100vw-1rem))] border-r border-slate-200 bg-white/95 shadow-[16px_0_40px_-16px_rgba(15,23,42,0.14)] backdrop-blur-md"
              : "pointer-events-none left-0 w-0 border-r border-transparent bg-white shadow-none md:pointer-events-auto md:w-[8.75rem] md:border-slate-200"
        }`}
      >
        <nav className="w-full px-6 py-12 md:w-[44rem]">
          {posts.length === 0 ? (
            <p className="text-sm text-slate-500">No published posts yet.</p>
          ) : (
            <ul
              onMouseEnter={tryExpandRail}
              onMouseLeave={handleRailLeave}
              onFocus={(e) => {
                if (isArticleOpen && e.target.matches(":focus-visible")) {
                  setIsRailExpanded(true);
                }
              }}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setIsRailExpanded(false);
                }
              }}
              className="divide-y divide-slate-200"
            >
              {posts.map((post) => {
                const isActive = post.slug === activeSlug;
                return (
                  <li
                    key={post.slug}
                    onMouseEnter={() => handleItemEnter(post.slug)}
                  >
                    <a
                      href={`/blog/${post.slug}`}
                      title={post.title}
                      aria-current={isActive ? "page" : undefined}
                      onClick={(e) => {
                        if (
                          e.metaKey ||
                          e.ctrlKey ||
                          e.shiftKey ||
                          e.altKey ||
                          e.button !== 0
                        ) {
                          return;
                        }
                        e.preventDefault();
                        selectPost(post.slug);
                      }}
                      className="group relative flex flex-col gap-1 py-3.5 focus:outline-none md:flex-row md:items-baseline md:gap-5"
                    >
                      <span
                        aria-hidden
                        className={`absolute -left-6 top-1/2 hidden h-4 w-0.5 -translate-y-1/2 rounded-r bg-slate-900 transition-opacity duration-300 md:block ${
                          isArticleOpen && isActive
                            ? "opacity-100"
                            : "opacity-0"
                        }`}
                      />
                      <time
                        className={`w-[5.25rem] shrink-0 font-mono text-xs tabular-nums transition-colors duration-200 ${
                          isArticleOpen && isActive
                            ? "font-semibold text-slate-900"
                            : isArticleOpen
                              ? "text-slate-400 group-hover:text-slate-900"
                              : "text-slate-500 group-hover:text-slate-900"
                        }`}
                      >
                        {post.dateLabel}
                      </time>
                      <span
                        aria-hidden={!showTitles}
                        className={`min-w-0 flex-1 text-[15px] leading-snug transition-[opacity,transform,color] ease-[cubic-bezier(0.22,1,0.36,1)] md:truncate ${
                          showTitles
                            ? "translate-x-0 opacity-100 delay-75 duration-300"
                            : isExitingHome
                              ? "pointer-events-none -translate-x-3 opacity-0 delay-[380ms] duration-200"
                              : "pointer-events-none -translate-x-3 opacity-0 duration-200"
                        } ${
                          isArticleOpen && isActive
                            ? "font-semibold text-slate-900"
                            : "font-medium text-slate-900 group-hover:underline underline-offset-4"
                        }`}
                      >
                        {post.title}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </nav>
      </aside>

      {/* Main article reading stage */}
      {activePost && (
        <main className="pt-16 md:pl-[8.75rem]">
          {/* Compact horizontal date bar on small screens where side pane is hidden */}
          <div className="border-b border-slate-200 px-6 py-3 md:hidden">
            <div className="flex items-center gap-4 overflow-x-auto font-mono text-xs">
              {posts.map((post) => {
                const isActive = post.slug === activePost.slug;
                return (
                  <button
                    key={post.slug}
                    type="button"
                    onClick={() => selectPost(post.slug)}
                    className={`shrink-0 tabular-nums transition-colors ${
                      isActive
                        ? "font-semibold text-slate-900 underline underline-offset-4"
                        : "text-slate-400 hover:text-slate-900"
                    }`}
                  >
                    {post.dateLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            key={activePost.slug}
            style={{ animationDelay: enteredFromHome ? "540ms" : "0ms" }}
            className="animate-article-enter mx-auto w-full max-w-2xl px-6 py-12"
          >
            <time className="font-mono text-xs tabular-nums text-slate-500">
              {activePost.dateLabel}
            </time>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              {activePost.title}
            </h1>

            <article
              className="prose prose-slate mt-10 max-w-none border-t border-slate-200 pt-10 prose-headings:font-bold prose-headings:text-slate-900 prose-a:text-slate-900"
              dangerouslySetInnerHTML={{ __html: activePost.contentHtml }}
            />

            <div className="mt-12 border-t border-slate-200 pt-6">
              <button
                type="button"
                onClick={resetToHome}
                className="inline-flex items-center gap-2 font-mono text-xs text-slate-500 hover:text-slate-900"
              >
                <span aria-hidden>←</span> all posts
              </button>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
