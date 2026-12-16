"use client";

import {
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

export interface DirectoryTreeNode {
  /** File or directory name. A trailing `/` marks it as a directory even without children. */
  name: string;
  /** Explicit kind; inferred as `"directory"` if `children` is set or `name` ends with `/`. */
  type?: "directory" | "file";
  /** Optional inline annotation shown beside the entry. */
  comment?: string;
  /** Highlights the row with a subtle accent to call attention to key paths. */
  highlight?: boolean;
  /** Overrides `defaultLevels` for this specific directory. */
  defaultOpen?: boolean;
  /** Child entries inside this directory. */
  children?: DirectoryTreeNode[];
}

export interface DirectoryTreeProps {
  /** Structured tree nodes to display. */
  items?: DirectoryTreeNode[];
  /**
   * Optional indented text or `tree` CLI snippet as an alternative to `items`.
   * Supports `# inline comments` and trailing `*` (before `#`) to highlight a row.
   */
  source?: string;
  /** Optional header label (e.g. `"~/Dev"` or `"rogerthatdev/"`). */
  title?: string;
  /**
   * Number of directory levels visible initially when `defaultOpen` is not set on a node
   * (matches `tree -L`): `1` = all collapsed (root level only), `2` = root + 1 level (default),
   * `3` = root + 2 levels, `Infinity` = all expanded.
   */
  defaultLevels?: number;
  /** Show "expand all / collapse all" buttons in the header bar (default: `true`). */
  showControls?: boolean;
  /** Optional caption rendered in the figure footer. */
  caption?: ReactNode;
}

interface NormalizedNode {
  id: string;
  parentId: string | null;
  displayName: string;
  path: string;
  isDirectory: boolean;
  hasChildren: boolean;
  comment?: string;
  highlight: boolean;
  defaultOpen: boolean;
  depth: number;
  children: NormalizedNode[];
}

function isNodeDirectory(node: DirectoryTreeNode): boolean {
  return (
    node.type === "directory" ||
    Array.isArray(node.children) ||
    node.name.trim().endsWith("/")
  );
}

/**
 * Parses either 2/4-space indented text or `tree` box-drawing output into `DirectoryTreeNode[]`.
 * Inline `# comment` annotations are extracted automatically, and a trailing `*` before `#`
 * marks a line as `highlight: true`.
 */
export function parseDirectoryTreeSource(source: string): DirectoryTreeNode[] {
  const rawLines = source
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((line) => line.trim().length > 0);

  if (rawLines.length === 0) return [];

  // Normalize tabs and box-drawing tree prefixes into spaces so indentation measures depth cleanly.
  const sanitized = rawLines.map((line) =>
    line.replace(/\t/g, "  ").replace(/[│├└─]/g, " "),
  );

  const minIndent = Math.min(
    ...sanitized.map((line) => line.match(/^ */)?.[0].length ?? 0),
  );

  const rootNodes: DirectoryTreeNode[] = [];
  const stack: Array<{ indent: number; node?: DirectoryTreeNode }> = [
    { indent: -1 },
  ];

  for (const rawLine of sanitized) {
    const dedented = rawLine.slice(minIndent);
    const indent = dedented.match(/^ */)?.[0].length ?? 0;
    let body = dedented.trim();
    if (!body) continue;

    let comment: string | undefined;
    const commentMatch = body.match(/^(.*?)\s+#\s*(.+)$/);
    if (commentMatch) {
      body = commentMatch[1].trim();
      comment = commentMatch[2].trim();
    }

    let highlight = false;
    if (/\s+\*$/.test(body)) {
      highlight = true;
      body = body.replace(/\s+\*$/, "").trim();
    }

    const newNode: DirectoryTreeNode = {
      name: body,
      ...(comment ? { comment } : {}),
      ...(highlight ? { highlight: true } : {}),
    };

    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) {
      stack.pop();
    }

    const parent = stack[stack.length - 1];
    if (parent.node) {
      parent.node.type = "directory";
      parent.node.children = parent.node.children ?? [];
      parent.node.children.push(newNode);
    } else {
      rootNodes.push(newNode);
    }

    stack.push({ indent, node: newNode });
  }

  return rootNodes;
}

function normalizeTree(
  nodes: DirectoryTreeNode[],
  defaultLevels: number,
  depth = 0,
  parentId: string | null = null,
  parentPath = "",
): NormalizedNode[] {
  const expandedDepthLimit = Math.max(1, defaultLevels) - 1;
  return nodes.map((node, index) => {
    const isDirectory = isNodeDirectory(node);
    const trimmed = node.name.trim();
    const displayName =
      isDirectory && trimmed.length > 1 ? trimmed.replace(/\/+$/, "") : trimmed;
    const id = parentId
      ? `${parentId}/${index}:${displayName}`
      : `${index}:${displayName}`;
    const currentPath = parentPath
      ? `${parentPath}/${displayName}`
      : displayName;
    const defaultOpen =
      typeof node.defaultOpen === "boolean"
        ? node.defaultOpen
        : depth < expandedDepthLimit;

    const children =
      isDirectory && node.children && node.children.length > 0
        ? normalizeTree(
            node.children,
            defaultLevels,
            depth + 1,
            id,
            currentPath,
          )
        : [];

    return {
      id,
      parentId,
      displayName,
      path: isDirectory && displayName !== "/" ? `${currentPath}/` : currentPath,
      isDirectory,
      hasChildren: children.length > 0,
      comment: node.comment,
      highlight: Boolean(node.highlight),
      defaultOpen,
      depth,
      children,
    };
  });
}

function collectExpandableIds(
  nodes: NormalizedNode[],
  onlyDefaultOpen: boolean,
  acc = new Set<string>(),
): Set<string> {
  for (const node of nodes) {
    if (node.hasChildren) {
      if (!onlyDefaultOpen || node.defaultOpen) {
        acc.add(node.id);
      }
      collectExpandableIds(node.children, onlyDefaultOpen, acc);
    }
  }
  return acc;
}

function flattenVisibleNodes(
  nodes: NormalizedNode[],
  expandedIds: ReadonlySet<string>,
  acc: NormalizedNode[] = [],
): NormalizedNode[] {
  for (const node of nodes) {
    acc.push(node);
    if (node.hasChildren && expandedIds.has(node.id)) {
      flattenVisibleNodes(node.children, expandedIds, acc);
    }
  }
  return acc;
}

function ChevronIcon({ expanded }: { expanded: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-150 motion-reduce:transition-none ${
        expanded ? "rotate-90 text-slate-600" : ""
      }`}
    >
      <path
        d="M6 4.5L10 8L6 11.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FolderIcon({
  open,
  highlight,
}: {
  open: boolean;
  highlight: boolean;
}) {
  const colorClass = highlight
    ? "text-emerald-700"
    : open
      ? "text-slate-700"
      : "text-slate-500";

  if (open) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className={`h-3.5 w-3.5 shrink-0 ${colorClass}`}
      >
        <path
          d="M1.75 4.25A1.25 1.25 0 0 1 3 3h3.1c.38 0 .74.17.98.47l.84 1.03H13A1.25 1.25 0 0 1 14.25 5.75v1H3.6a1.25 1.25 0 0 0-1.18.84l-1.17 3.4V4.25Z"
          fill="currentColor"
          fillOpacity="0.14"
        />
        <path
          d="M1.75 11.75V4.25A1.25 1.25 0 0 1 3 3h3.1c.38 0 .74.17.98.47l.84 1.03H13a1.25 1.25 0 0 1 1.25 1.25v1.5M2.1 12.75h10.55a1.1 1.1 0 0 0 1.04-.74l1.06-3.01A.9.9 0 0 0 13.9 7.75H3.85a1.1 1.1 0 0 0-1.04.74L1.75 11.5a.95.95 0 0 0 .35 1.25Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className={`h-3.5 w-3.5 shrink-0 ${colorClass}`}
    >
      <path
        d="M1.75 4.25A1.25 1.25 0 0 1 3 3h3.1c.38 0 .74.17.98.47l.84 1.03H13a1.25 1.25 0 0 1 1.25 1.25v6A1.25 1.25 0 0 1 13 13H3a1.25 1.25 0 0 1-1.25-1.25v-7.5Z"
        fill="currentColor"
        fillOpacity="0.1"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FileIcon({ highlight }: { highlight: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className={`h-3.5 w-3.5 shrink-0 ${
        highlight ? "text-emerald-700" : "text-slate-400"
      }`}
    >
      <path
        d="M3.75 2.25h5.3l3.2 3.2v8.3a1 1 0 0 1-1 1h-7.5a1 1 0 0 1-1-1v-10.5a1 1 0 0 1 1-1Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path
        d="M8.75 2.25v3.25H12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DirectoryTree({
  items,
  source,
  title,
  defaultLevels = 2,
  showControls = true,
  caption,
}: DirectoryTreeProps) {
  const treeInstanceId = useId();
  const rowRefs = useRef<Map<string, HTMLElement>>(new Map());

  const parsedInput = useMemo<DirectoryTreeNode[]>(() => {
    if (items && items.length > 0) return items;
    if (source) return parseDirectoryTreeSource(source);
    return [];
  }, [items, source]);

  const normalizedRoots = useMemo(
    () => normalizeTree(parsedInput, defaultLevels),
    [parsedInput, defaultLevels],
  );

  const allExpandableIds = useMemo(
    () => collectExpandableIds(normalizedRoots, false),
    [normalizedRoots],
  );

  const [expandedIds, setExpandedIds] = useState<Set<string>>(() =>
    collectExpandableIds(normalizedRoots, true),
  );
  const [focusedId, setFocusedId] = useState<string | null>(null);

  const visibleNodes = useMemo(
    () => flattenVisibleNodes(normalizedRoots, expandedIds),
    [normalizedRoots, expandedIds],
  );

  const activeTabStopId = useMemo(() => {
    if (focusedId && visibleNodes.some((n) => n.id === focusedId)) {
      return focusedId;
    }
    return visibleNodes[0]?.id ?? null;
  }, [focusedId, visibleNodes]);

  const toggleNode = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const expandAll = useCallback(() => {
    setExpandedIds(new Set(allExpandableIds));
  }, [allExpandableIds]);

  const collapseAll = useCallback(() => {
    setExpandedIds(new Set());
  }, []);

  const focusNode = useCallback((id: string) => {
    setFocusedId(id);
    rowRefs.current.get(id)?.focus();
  }, []);

  const handleTreeKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>, node: NormalizedNode) => {
      const currentIndex = visibleNodes.findIndex((n) => n.id === node.id);
      if (currentIndex === -1) return;

      switch (event.key) {
        case "ArrowDown": {
          event.preventDefault();
          const next = visibleNodes[currentIndex + 1];
          if (next) focusNode(next.id);
          break;
        }
        case "ArrowUp": {
          event.preventDefault();
          const prev = visibleNodes[currentIndex - 1];
          if (prev) focusNode(prev.id);
          break;
        }
        case "ArrowRight": {
          if (!node.hasChildren) break;
          event.preventDefault();
          if (!expandedIds.has(node.id)) {
            toggleNode(node.id);
          } else if (node.children[0]) {
            focusNode(node.children[0].id);
          }
          break;
        }
        case "ArrowLeft": {
          event.preventDefault();
          if (node.hasChildren && expandedIds.has(node.id)) {
            toggleNode(node.id);
          } else if (node.parentId) {
            focusNode(node.parentId);
          }
          break;
        }
        case "Home": {
          event.preventDefault();
          if (visibleNodes[0]) focusNode(visibleNodes[0].id);
          break;
        }
        case "End": {
          event.preventDefault();
          const last = visibleNodes[visibleNodes.length - 1];
          if (last) focusNode(last.id);
          break;
        }
        case "Enter":
        case " ": {
          if (node.hasChildren) {
            event.preventDefault();
            toggleNode(node.id);
          }
          break;
        }
      }
    },
    [expandedIds, focusNode, toggleNode, visibleNodes],
  );

  const isAllExpanded =
    allExpandableIds.size > 0 && expandedIds.size >= allExpandableIds.size;
  const isAllCollapsed = expandedIds.size === 0;
  const hasExpandableFolders = allExpandableIds.size > 0;

  const setRowRef = useCallback((id: string, element: HTMLElement | null) => {
    if (element) {
      rowRefs.current.set(id, element);
    } else {
      rowRefs.current.delete(id);
    }
  }, []);

  const renderNodes = (nodes: NormalizedNode[], isRootLevel: boolean) => {
    return (
      <ul
        role={isRootLevel ? "tree" : "group"}
        aria-label={isRootLevel ? title ?? "Directory tree" : undefined}
        className={
          isRootLevel
            ? "space-y-0.5"
            : "ml-[15px] mt-0.5 space-y-0.5 border-l border-slate-200/90 pl-3.5"
        }
      >
        {nodes.map((node) => {
          const isExpanded = node.hasChildren && expandedIds.has(node.id);
          const itemId = `${treeInstanceId}-${node.id}`;
          const childCount = node.children.length;

          return (
            <li
              key={node.id}
              id={itemId}
              role="treeitem"
              aria-expanded={node.hasChildren ? isExpanded : undefined}
              aria-selected={focusedId === node.id}
              tabIndex={activeTabStopId === node.id ? 0 : -1}
              ref={(el) => setRowRef(node.id, el)}
              onFocus={() => setFocusedId(node.id)}
              onKeyDown={(e) => {
                e.stopPropagation();
                handleTreeKeyDown(e, node);
              }}
              className="rounded-md focus:outline-none [&:focus-visible>div]:ring-2 [&:focus-visible>div]:ring-slate-400"
            >
              <div
                onClick={
                  node.hasChildren
                    ? () => {
                        setFocusedId(node.id);
                        toggleNode(node.id);
                      }
                    : () => setFocusedId(node.id)
                }
                className={`group flex items-baseline gap-2 rounded-md px-2 py-1 text-left transition-colors ${
                  node.hasChildren ? "cursor-pointer select-none" : ""
                } ${
                  node.highlight
                    ? "bg-emerald-50/70 hover:bg-emerald-50"
                    : "hover:bg-slate-100/80"
                }`}
              >
                <span className="flex shrink-0 translate-y-[2px] items-center gap-1.5">
                  {node.hasChildren ? (
                    <ChevronIcon expanded={isExpanded} />
                  ) : (
                    <span aria-hidden="true" className="inline-block h-3.5 w-3.5" />
                  )}

                  {node.isDirectory ? (
                    <FolderIcon
                      open={isExpanded || (!node.hasChildren && node.defaultOpen)}
                      highlight={node.highlight}
                    />
                  ) : (
                    <FileIcon highlight={node.highlight} />
                  )}
                </span>

                <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                  <div className="flex min-w-0 items-baseline gap-2">
                    <span
                      className={`truncate font-mono text-[12.5px] sm:text-[13px] ${
                        node.highlight
                          ? "font-semibold text-emerald-950"
                          : node.isDirectory
                            ? "font-medium text-slate-900 group-hover:text-slate-950"
                            : "text-slate-700"
                      }`}
                    >
                      {node.displayName}
                      {node.isDirectory && node.displayName !== "/" && (
                        <span className="text-slate-400">/</span>
                      )}
                    </span>

                    {node.hasChildren && !isExpanded && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] leading-none text-slate-500 transition-colors group-hover:bg-slate-200/70 group-hover:text-slate-700">
                        {childCount} {childCount === 1 ? "item" : "items"}
                      </span>
                    )}
                  </div>

                  {node.comment && (
                    <span
                      className={`font-mono text-[11px] leading-snug ${
                        node.highlight
                          ? "text-emerald-800/90"
                          : "text-slate-400"
                      }`}
                    >
                      # {node.comment}
                    </span>
                  )}
                </div>
              </div>

              {node.hasChildren && isExpanded && renderNodes(node.children, false)}
            </li>
          );
        })}
      </ul>
    );
  };

  if (normalizedRoots.length === 0) {
    return null;
  }

  return (
    <figure
      aria-label={title ? `Directory tree: ${title}` : "Interactive directory tree"}
      className="not-prose my-8 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
    >
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600"
          />
          {title ? (
            <span className="truncate font-mono text-xs font-medium text-slate-800">
              {title}
            </span>
          ) : (
            <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
              Interactive · Click folders to toggle
            </span>
          )}
          {title && hasExpandableFolders && (
            <span className="hidden font-mono text-[11px] text-slate-400 sm:inline">
              · click folders to toggle
            </span>
          )}
        </div>

        {showControls && hasExpandableFolders && (
          <div
            role="group"
            aria-label="Tree expansion controls"
            className="flex items-center gap-1.5"
          >
            <button
              type="button"
              disabled={isAllExpanded}
              onClick={expandAll}
              className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] text-slate-600 transition-colors hover:border-slate-400 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
            >
              expand all
            </button>
            <button
              type="button"
              disabled={isAllCollapsed}
              onClick={collapseAll}
              className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] text-slate-600 transition-colors hover:border-slate-400 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
            >
              collapse all
            </button>
          </div>
        )}
      </div>

      {/* Tree view */}
      <div className="overflow-x-auto px-2.5 py-2.5 sm:px-3.5 sm:py-3">
        {renderNodes(normalizedRoots, true)}
      </div>

      {caption && (
        <figcaption className="border-t border-slate-200 bg-slate-50/40 px-4 py-2 font-mono text-[11px] text-slate-500">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
