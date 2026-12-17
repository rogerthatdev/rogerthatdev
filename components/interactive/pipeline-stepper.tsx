"use client";

import {
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

export interface PipelineStep {
  /** Optional stable identifier for the step. */
  id?: string;
  /** Short label displayed under the node on the diagram (e.g. "feature-a", "staging"). */
  label: string;
  /** Optional 1-2 character marker inside the circle (defaults to 1-based step number). */
  marker?: string;
  /** Optional fuller heading for the detail strip (defaults to `label`). */
  title?: string;
  /** Optional quiet monospace tag shown beside the heading (e.g. "pre-prod"). */
  context?: string;
  /** Concise note shown below the diagram when this step is selected. */
  description: ReactNode;
}

export interface PipelineStepperProps {
  /** Ordered stages of the pipeline. */
  steps: PipelineStep[];
  /** 1-based stage selected initially (default: `1`). */
  defaultStep?: number;
  /** Automatically advance and loop through steps until paused or clicked (default: `false`). */
  autoLoop?: boolean;
  /** Milliseconds per step while `autoLoop` is active (default: `3500`). */
  intervalMs?: number;
  /** Accessible label for the diagram figure. */
  ariaLabel?: string;
}

export function PipelineStepper({
  steps,
  defaultStep = 1,
  autoLoop = false,
  intervalMs = 3500,
  ariaLabel = "Interactive pipeline diagram",
}: PipelineStepperProps) {
  const instanceId = useId();
  const figureRef = useRef<HTMLElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const initialIndex = Math.min(
    Math.max(0, defaultStep - 1),
    Math.max(0, steps.length - 1),
  );

  const [activeIndex, setActiveIndex] = useState<number>(initialIndex);
  const [isPlaying, setIsPlaying] = useState<boolean>(autoLoop);
  const [isInView, setIsInView] = useState<boolean>(false);

  // Sync play state with prop changes and respect OS reduced-motion preference.
  useEffect(() => {
    if (!autoLoop) {
      setIsPlaying(false);
      return;
    }
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    setIsPlaying(!prefersReducedMotion);
  }, [autoLoop]);

  // Only tick auto-loop while the diagram is visible in the viewport.
  useEffect(() => {
    if (!autoLoop) return;
    const element = figureRef.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      setIsInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      { threshold: 0.25 },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [autoLoop]);

  // Auto-advance timer; stops cleanly whenever the reader selects a step or pauses.
  useEffect(() => {
    if (!isPlaying || steps.length <= 1 || !isInView) {
      return;
    }

    const timer = window.setInterval(
      () => {
        if (document.visibilityState === "hidden") return;
        setActiveIndex((prev) => (prev + 1) % steps.length);
      },
      Math.max(800, intervalMs),
    );

    return () => window.clearInterval(timer);
  }, [intervalMs, isInView, isPlaying, steps.length]);

  const selectStepManually = useCallback(
    (nextIndex: number, focusTab = false) => {
      const bounded = Math.min(Math.max(0, nextIndex), steps.length - 1);
      setIsPlaying(false);
      setActiveIndex(bounded);
      if (focusTab) {
        tabRefs.current[bounded]?.focus();
      }
    },
    [steps.length],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
      switch (event.key) {
        case "ArrowRight":
        case "ArrowDown": {
          event.preventDefault();
          selectStepManually((index + 1) % steps.length, true);
          break;
        }
        case "ArrowLeft":
        case "ArrowUp": {
          event.preventDefault();
          selectStepManually((index - 1 + steps.length) % steps.length, true);
          break;
        }
        case "Home": {
          event.preventDefault();
          selectStepManually(0, true);
          break;
        }
        case "End": {
          event.preventDefault();
          selectStepManually(steps.length - 1, true);
          break;
        }
      }
    },
    [selectStepManually, steps.length],
  );

  if (steps.length === 0) {
    return null;
  }

  const safeIndex = Math.min(activeIndex, steps.length - 1);
  const panelId = `${instanceId}-panel`;
  const activeTabId = `${instanceId}-tab-${safeIndex}`;
  const progressPct =
    steps.length > 1 ? (safeIndex / (steps.length - 1)) * 100 : 0;
  const trackInset = `${100 / (steps.length * 2)}%`;

  return (
    <figure
      ref={figureRef}
      aria-label={ariaLabel}
      className="not-prose my-8 rounded-lg border border-slate-200 bg-white"
    >
      {/* Minimal node-and-line diagram */}
      <div className="overflow-x-auto px-3 pb-4 pt-5 sm:px-5">
        <div
          role="tablist"
          aria-label={ariaLabel}
          style={{
            gridTemplateColumns: `repeat(${steps.length}, minmax(4.25rem, 1fr))`,
          }}
          className="relative grid"
        >
          {steps.length > 1 && (
            <div
              aria-hidden="true"
              style={{ left: trackInset, right: trackInset }}
              className="pointer-events-none absolute top-3 h-px bg-slate-200"
            >
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full bg-slate-900 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
              />
            </div>
          )}

          {steps.map((step, index) => {
            const isSelected = index === safeIndex;
            const isReached = index < safeIndex;
            const tabId = `${instanceId}-tab-${index}`;

            return (
              <button
                key={step.id ?? index}
                id={tabId}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={panelId}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => selectStepManually(index)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                className="group relative flex flex-col items-center px-1 focus:outline-none"
              >
                <span
                  className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full border font-mono text-[11px] tabular-nums transition-colors duration-200 group-focus-visible:ring-2 group-focus-visible:ring-slate-900 group-focus-visible:ring-offset-2 ${
                    isSelected
                      ? "border-slate-900 bg-slate-900 font-medium text-white"
                      : isReached
                        ? "border-slate-900 bg-white text-slate-900"
                        : "border-slate-300 bg-white text-slate-400 group-hover:border-slate-500 group-hover:text-slate-700"
                  }`}
                >
                  {step.marker ?? index + 1}
                </span>

                <span
                  className={`mt-2 text-center font-mono text-[11px] leading-tight transition-colors duration-200 ${
                    isSelected
                      ? "font-medium text-slate-900"
                      : isReached
                        ? "text-slate-600 group-hover:text-slate-900"
                        : "text-slate-400 group-hover:text-slate-700"
                  }`}
                >
                  {step.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Stacked detail caption (reserves tallest step height so auto-loop never shifts page layout) */}
      <div className="flex items-start justify-between gap-4 border-t border-slate-100 px-4 py-3.5 sm:px-5">
        <div
          id={panelId}
          role="tabpanel"
          aria-labelledby={activeTabId}
          aria-live={isPlaying ? "off" : "polite"}
          className="grid min-w-0 flex-1 grid-cols-1"
        >
          {steps.map((step, index) => {
            const isSelected = index === safeIndex;
            return (
              <div
                key={step.id ?? index}
                aria-hidden={!isSelected}
                className={`col-start-1 row-start-1 transition-opacity duration-200 motion-reduce:transition-none ${
                  isSelected
                    ? "opacity-100"
                    : "pointer-events-none invisible select-none opacity-0"
                }`}
              >
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="font-mono text-xs font-medium text-slate-900">
                    {step.title ?? step.label}
                  </span>
                  {step.context && (
                    <span className="font-mono text-[11px] text-slate-400">
                      · {step.context}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-0.5 font-mono text-xs">
          {autoLoop && steps.length > 1 && (
            <button
              type="button"
              aria-label={isPlaying ? "Pause auto-loop" : "Resume auto-loop"}
              title={isPlaying ? "Pause" : "Auto-loop"}
              onClick={() => setIsPlaying((prev) => !prev)}
              className="flex h-6 w-6 items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              {isPlaying ? (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 12 12"
                  className="h-2.5 w-2.5 fill-current"
                >
                  <rect x="2.25" y="2" width="2.25" height="8" rx="0.5" />
                  <rect x="7.5" y="2" width="2.25" height="8" rx="0.5" />
                </svg>
              ) : (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 12 12"
                  className="h-2.5 w-2.5 fill-current"
                >
                  <path d="M3 2.1a.5.5 0 0 1 .76-.43l6 3.9a.5.5 0 0 1 0 .84l-6 3.9A.5.5 0 0 1 3 9.9V2.1Z" />
                </svg>
              )}
            </button>
          )}
          <button
            type="button"
            aria-label="Previous step"
            disabled={safeIndex === 0}
            onClick={() => selectStepManually(Math.max(0, safeIndex - 1))}
            className="flex h-6 w-6 items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-25"
          >
            ←
          </button>
          <button
            type="button"
            aria-label="Next step"
            disabled={safeIndex === steps.length - 1}
            onClick={() =>
              selectStepManually(Math.min(steps.length - 1, safeIndex + 1))
            }
            className="flex h-6 w-6 items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-25"
          >
            →
          </button>
        </div>
      </div>
    </figure>
  );
}
