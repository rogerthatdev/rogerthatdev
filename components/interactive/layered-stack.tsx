"use client";

import {
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";

export interface StackItemLink {
  label: string;
  href: string;
}

export interface StackItemMetaLink {
  /** Optional unlinked prefix (e.g. `"post:"`). */
  prefix?: string;
  /** Label text (linked if `href` is provided). */
  label: string;
  /** Optional internal (`/blog/...`) or external URL. */
  href?: string;
}

export interface StackLayerItem {
  /** Primary service, tool, or component name (e.g. "AlloyDB"). */
  name: string;
  /** Optional primary reference or documentation link shown next to `name`. */
  link?: StackItemLink;
  /** Optional right-aligned note or related link (e.g. `"post: soon"` or `{ prefix: "post:", label: "...", href: "/blog/..." }`). */
  meta?: string | StackItemMetaLink;
}

export interface StackLayer {
  /** Optional stable identifier for matching `defaultLayer` or React keys. */
  id?: string;
  /** Layer name displayed on the stack slab and detail heading. */
  name: string;
  /** Optional short badge on the slab (defaults to bottom-up `01`..`0N` numbering). */
  badge?: string;
  /** Concise summary of the layer's role in the stack. */
  description?: ReactNode;
  /** Services or components within this layer. */
  items?: StackLayerItem[];
}

export interface LayeredStackProps {
  /** Stack layers ordered from top of the stack (index `0`) down to the base/foundation (last index). */
  layers: StackLayer[];
  /**
   * Initial selected layer: pass a layer `id`/`name` string (e.g. `"data"`) or a 1-based layer
   * number counted from the base (`1` = bottom foundation layer, `layers.length` = top layer).
   * Defaults to the top layer.
   */
  defaultLayer?: number | string;
  /** Automatically cycle bottom-up through the stack until paused or clicked (default: `false`). */
  autoLoop?: boolean;
  /** Milliseconds per layer while `autoLoop` is active (default: `3500`). */
  intervalMs?: number;
  /** Accessible label for the stack figure. */
  ariaLabel?: string;
}

function resolveInitialIndex(
  layers: StackLayer[],
  defaultLayer?: number | string,
): number {
  if (layers.length === 0) return 0;
  if (typeof defaultLayer === "string") {
    const needle = defaultLayer.trim().toLowerCase();
    const found = layers.findIndex(
      (l) =>
        l.id?.toLowerCase() === needle || l.name.trim().toLowerCase() === needle,
    );
    return found >= 0 ? found : 0;
  }
  if (typeof defaultLayer === "number" && Number.isFinite(defaultLayer)) {
    const clampedFromBase = Math.min(
      Math.max(1, Math.round(defaultLayer)),
      layers.length,
    );
    return layers.length - clampedFromBase;
  }
  return 0;
}

function SmartAnchor({
  href,
  className,
  showExternalArrow = false,
  children,
}: {
  href: string;
  className: string;
  showExternalArrow?: boolean;
  children: ReactNode;
}) {
  const isInternal = href.startsWith("/") || href.startsWith("#");
  if (isInternal) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      {children}
      {showExternalArrow ? " ↗" : null}
    </a>
  );
}

function renderItemMeta(meta: StackLayerItem["meta"]) {
  if (!meta) return null;

  if (typeof meta === "string") {
    return (
      <span className="font-mono text-xs text-slate-400">{meta}</span>
    );
  }

  return (
    <span className="font-mono text-xs text-slate-900">
      {meta.prefix && <span className="text-slate-500">{meta.prefix} </span>}
      {meta.href ? (
        <SmartAnchor
          href={meta.href}
          className="underline decoration-slate-300 underline-offset-4 transition-colors hover:decoration-slate-900"
        >
          {meta.label}
        </SmartAnchor>
      ) : (
        <span className="text-slate-400">{meta.label}</span>
      )}
    </span>
  );
}

export function LayeredStack({
  layers,
  defaultLayer,
  autoLoop = false,
  intervalMs = 3500,
  ariaLabel = "Interactive layered stack diagram",
}: LayeredStackProps) {
  const instanceId = useId();
  const figureRef = useRef<HTMLElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const initialIndex = useMemo(
    () => resolveInitialIndex(layers, defaultLayer),
    [defaultLayer, layers],
  );

  const [activeIndex, setActiveIndex] = useState<number>(initialIndex);
  const [isPlaying, setIsPlaying] = useState<boolean>(autoLoop);
  const [isInView, setIsInView] = useState<boolean>(false);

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

  // Step bottom-up (from foundation index N-1 up toward top index 0) when auto-looping.
  useEffect(() => {
    if (!isPlaying || layers.length <= 1 || !isInView) {
      return;
    }

    const timer = window.setInterval(
      () => {
        if (document.visibilityState === "hidden") return;
        setActiveIndex((prev) => (prev - 1 + layers.length) % layers.length);
      },
      Math.max(800, intervalMs),
    );

    return () => window.clearInterval(timer);
  }, [intervalMs, isInView, isPlaying, layers.length]);

  const selectLayerManually = useCallback(
    (nextIndex: number, focusTab = false) => {
      const bounded = Math.min(Math.max(0, nextIndex), layers.length - 1);
      setIsPlaying(false);
      setActiveIndex(bounded);
      if (focusTab) {
        tabRefs.current[bounded]?.focus();
      }
    },
    [layers.length],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
      switch (event.key) {
        case "ArrowUp":
        case "ArrowLeft": {
          event.preventDefault();
          selectLayerManually(
            (index - 1 + layers.length) % layers.length,
            true,
          );
          break;
        }
        case "ArrowDown":
        case "ArrowRight": {
          event.preventDefault();
          selectLayerManually((index + 1) % layers.length, true);
          break;
        }
        case "Home": {
          event.preventDefault();
          selectLayerManually(0, true);
          break;
        }
        case "End": {
          event.preventDefault();
          selectLayerManually(layers.length - 1, true);
          break;
        }
      }
    },
    [layers.length, selectLayerManually],
  );

  if (layers.length === 0) {
    return null;
  }

  const safeIndex = Math.min(activeIndex, layers.length - 1);
  const panelId = `${instanceId}-panel`;
  const activeTabId = `${instanceId}-tab-${safeIndex}`;

  return (
    <figure
      ref={figureRef}
      aria-label={ariaLabel}
      className="not-prose my-8 overflow-hidden rounded-lg border border-slate-200 bg-white"
    >
      <div className="grid grid-cols-1 sm:grid-cols-[13.5rem_1fr]">
        {/* Left: 5-slab visual stack */}
        <div
          role="tablist"
          aria-orientation="vertical"
          aria-label={ariaLabel}
          className="flex flex-col gap-1.5 border-b border-slate-200 p-3 sm:border-b-0 sm:border-r"
        >
          {layers.map((layer, idx) => {
            const isSelected = idx === safeIndex;
            const badge =
              layer.badge ?? String(layers.length - idx).padStart(2, "0");
            const tabId = `${instanceId}-tab-${idx}`;

            return (
              <button
                key={layer.id ?? idx}
                id={tabId}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={panelId}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => selectLayerManually(idx)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1 ${
                  isSelected
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-500 hover:border-slate-900 hover:text-slate-900"
                }`}
              >
                <span className="truncate font-mono text-xs font-medium">
                  {layer.name}
                </span>
                <span className="font-mono text-xs tabular-nums opacity-70">
                  {badge}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right: quiet detail pane (CSS Grid stacking reserves tallest layer height) */}
        <div className="flex min-w-0 flex-col justify-between p-4">
          <div
            id={panelId}
            role="tabpanel"
            aria-labelledby={activeTabId}
            aria-live={isPlaying ? "off" : "polite"}
            className="grid min-w-0 grid-cols-1"
          >
            {layers.map((layer, idx) => {
              const isSelected = idx === safeIndex;
              const badge =
                layer.badge ?? String(layers.length - idx).padStart(2, "0");

              return (
                <div
                  key={layer.id ?? idx}
                  aria-hidden={!isSelected}
                  className={`col-start-1 row-start-1 min-w-0 transition-opacity duration-150 motion-reduce:transition-none ${
                    isSelected
                      ? "opacity-100"
                      : "pointer-events-none invisible select-none opacity-0"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-xs text-slate-400">
                          {badge}
                        </span>
                        <span className="font-mono text-xs font-semibold text-slate-900">
                          {layer.name}
                        </span>
                      </div>
                      {layer.description && (
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {layer.description}
                        </p>
                      )}
                    </div>

                    {isSelected ? (
                      <div className="flex shrink-0 items-center gap-0.5 font-mono text-xs">
                        {autoLoop && layers.length > 1 && (
                          <button
                            type="button"
                            aria-label={
                              isPlaying ? "Pause auto-loop" : "Resume auto-loop"
                            }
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
                                <rect
                                  x="2.25"
                                  y="2"
                                  width="2.25"
                                  height="8"
                                  rx="0.5"
                                />
                                <rect
                                  x="7.5"
                                  y="2"
                                  width="2.25"
                                  height="8"
                                  rx="0.5"
                                />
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
                          aria-label="Higher layer"
                          title="Higher layer"
                          disabled={safeIndex === 0}
                          onClick={() =>
                            selectLayerManually(Math.max(0, safeIndex - 1))
                          }
                          className="flex h-6 w-6 items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-25"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          aria-label="Lower layer"
                          title="Lower layer"
                          disabled={safeIndex === layers.length - 1}
                          onClick={() =>
                            selectLayerManually(
                              Math.min(layers.length - 1, safeIndex + 1),
                            )
                          }
                          className="flex h-6 w-6 items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-25"
                        >
                          ↓
                        </button>
                      </div>
                    ) : (
                      <div
                        aria-hidden="true"
                        className="h-6 w-12 shrink-0"
                      />
                    )}
                  </div>

                  {layer.items && layer.items.length > 0 && (
                    <div className="mt-2.5 divide-y divide-slate-100 border-t border-slate-100">
                      {layer.items.map((item) => (
                        <div
                          key={item.name}
                          className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2 text-xs"
                        >
                          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                            <span className="font-mono font-medium text-slate-900">
                              {item.name}
                            </span>
                            {item.link && (
                              <SmartAnchor
                                href={item.link.href}
                                showExternalArrow
                                className="text-slate-500 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-slate-900"
                              >
                                {item.link.label}
                              </SmartAnchor>
                            )}
                          </div>

                          {renderItemMeta(item.meta)}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </figure>
  );
}
