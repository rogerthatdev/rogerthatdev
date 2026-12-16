"use client";

import { Fragment, useMemo, useState } from "react";

type NodeId = "query" | "embed" | "vectordb" | "results";

interface DimensionMeta {
  key: string;
  label: string;
  low: string;
  high: string;
}

interface DogRecord {
  id: number;
  breed: string;
  avgWeightLbs: number;
  type: string;
  notes: string;
  vector: readonly [number, number, number, number, number, number];
}

interface QueryPreset {
  id: string;
  text: string;
  sqlTerms: string[];
  intentTags: string[];
  vector: readonly [number, number, number, number, number, number];
  plane: {
    xIndex: number;
    yIndex: number;
    flipX?: boolean;
    xLow: string;
    xHigh: string;
    yLow: string;
    yHigh: string;
    caption: string;
  };
  semanticCues: Record<number, string[]>;
  labelOffsets: Record<number, { dx: number; dy: number; anchor: "start" | "middle" | "end" }>;
}

const DIMENSIONS: readonly DimensionMeta[] = [
  { key: "build", label: "build", low: "stocky", high: "lean" },
  { key: "speed", label: "speed", low: "slow", high: "fast" },
  { key: "size", label: "size", low: "giant", high: "tiny" },
  { key: "indoors", label: "indoors", low: "restless", high: "calm" },
  { key: "bonding", label: "bonding", low: "solo", high: "affectionate" },
  { key: "alertness", label: "alertness", low: "chill", high: "athletic" },
];

const DOGS: readonly DogRecord[] = [
  {
    id: 239,
    breed: "greyhound",
    avgWeightLbs: 80,
    type: "sighthound",
    notes:
      "Greyhound. Calm, gentle, often low-energy indoors despite their speed",
    vector: [0.78, 0.94, -0.55, 0.76, 0.42, 0.64],
  },
  {
    id: 108,
    breed: "azawakh",
    avgWeightLbs: 45,
    type: "sighthound",
    notes:
      "Azawakh. Extremely lean, alert sighthound with strong independence and loyalty",
    vector: [0.94, 0.58, -0.15, 0.12, -0.45, 0.92],
  },
  {
    id: 101,
    breed: "whippet",
    avgWeightLbs: 35,
    type: "sighthound",
    notes:
      "Whippet. Quiet, affectionate, and athletic with short bursts of speed and a relaxed indoor temperament",
    vector: [0.48, 0.76, 0.22, 0.72, 0.76, 0.78],
  },
  {
    id: 323,
    breed: "italian greyhound",
    avgWeightLbs: 14,
    type: "sighthound",
    notes:
      "Italian Greyhound. Affectionate, gentle, and sensitive dogs that bond closely with their people",
    vector: [0.62, 0.12, 0.94, 0.44, 0.92, 0.22],
  },
  {
    id: 412,
    breed: "english bulldog",
    avgWeightLbs: 50,
    type: "companion",
    notes:
      "English Bulldog. Stocky, sturdy, low-speed companion that loves napping on the couch",
    vector: [-0.88, -0.82, 0.28, 0.9, 0.52, -0.76],
  },
  {
    id: 504,
    breed: "saint bernard",
    avgWeightLbs: 150,
    type: "working",
    notes:
      "Saint Bernard. Massive, gentle giant with a calm temperament and patient nature",
    vector: [-0.52, -0.46, -0.94, 0.62, 0.84, -0.58],
  },
];

const QUERIES: readonly QueryPreset[] = [
  {
    id: "skinny-fast",
    text: "skinny and fast",
    sqlTerms: ["skinny", "fast"],
    intentTags: ["lean build", "sprint speed", "athletic"],
    vector: [0.68, 0.72, -0.3, 0.42, 0.12, 0.78],
    plane: {
      xIndex: 0,
      yIndex: 1,
      xLow: "stocky",
      xHigh: "lean",
      yLow: "slow",
      yHigh: "fast",
      caption: "2D slice (build × speed) of 6D embedding space",
    },
    semanticCues: {
      239: ["speed"],
      108: ["Extremely lean", "sighthound"],
      101: ["athletic", "short bursts of speed"],
      323: ["Italian Greyhound"],
      412: ["Stocky", "low-speed"],
      504: ["Massive"],
    },
    labelOffsets: {
      239: { dx: 0, dy: -12, anchor: "middle" },
      108: { dx: 0, dy: 17, anchor: "middle" },
      101: { dx: -10, dy: 4, anchor: "end" },
      323: { dx: 0, dy: 17, anchor: "middle" },
      504: { dx: 10, dy: 4, anchor: "start" },
      412: { dx: 10, dy: 4, anchor: "start" },
    },
  },
  {
    id: "tiny-affectionate",
    text: "tiny affectionate companion",
    sqlTerms: ["tiny", "affectionate"],
    intentTags: ["small size", "people-bonded", "gentle indoors"],
    vector: [0.28, 0.08, 0.76, 0.55, 0.76, 0.05],
    plane: {
      xIndex: 2,
      yIndex: 4,
      xLow: "giant",
      xHigh: "tiny",
      yLow: "solo",
      yHigh: "affectionate",
      caption: "2D slice (size × bonding) of 6D embedding space",
    },
    semanticCues: {
      323: ["Affectionate", "gentle", "bond closely"],
      101: ["affectionate", "relaxed indoor temperament"],
      412: ["companion"],
      239: ["Calm, gentle"],
      504: ["gentle giant"],
      108: ["independence"],
    },
    labelOffsets: {
      323: { dx: 0, dy: -12, anchor: "middle" },
      101: { dx: -10, dy: 3, anchor: "end" },
      412: { dx: 0, dy: 17, anchor: "middle" },
      239: { dx: 0, dy: 17, anchor: "middle" },
      504: { dx: 10, dy: 4, anchor: "start" },
      108: { dx: 10, dy: 4, anchor: "start" },
    },
  },
  {
    id: "heavy-couch",
    text: "heavy gentle couch potato",
    sqlTerms: ["heavy", "couch potato"],
    intentTags: ["heavy build", "calm indoors", "gentle nature"],
    vector: [-0.74, -0.68, -0.48, 0.84, 0.78, -0.68],
    plane: {
      xIndex: 0,
      yIndex: 3,
      flipX: true,
      xLow: "lean",
      xHigh: "heavy",
      yLow: "restless",
      yHigh: "calm",
      caption: "2D slice (heavy build × calm indoors) of 6D embedding space",
    },
    semanticCues: {
      504: ["Massive", "gentle giant", "calm temperament"],
      412: ["Stocky", "low-speed", "napping on the couch"],
      323: ["gentle"],
      239: ["Calm, gentle", "low-energy indoors"],
      101: ["Quiet", "relaxed indoor temperament"],
      108: ["alert"],
    },
    labelOffsets: {
      504: { dx: 0, dy: 17, anchor: "middle" },
      412: { dx: 0, dy: -12, anchor: "middle" },
      323: { dx: 10, dy: 5, anchor: "start" },
      101: { dx: 10, dy: 3, anchor: "start" },
      239: { dx: 0, dy: -12, anchor: "middle" },
      108: { dx: 10, dy: 4, anchor: "start" },
    },
  },
];

const PIPELINE_NODES: readonly { id: NodeId; step: string; title: string }[] = [
  { id: "query", step: "01", title: "Query" },
  { id: "embed", step: "02", title: "Embedding" },
  { id: "vectordb", step: "03", title: "Vector DB" },
  { id: "results", step: "04", title: "Top-3 Rows" },
];

function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function formatSigned(n: number): string {
  return `${n >= 0 ? "+" : ""}${n.toFixed(2)}`;
}

function toPlotXY(vx: number, vy: number): { x: number; y: number } {
  return {
    x: 48 + ((vx + 1) / 2) * 324,
    y: 206 - ((vy + 1) / 2) * 168,
  };
}

function highlightCues(text: string, cues: string[]) {
  if (cues.length === 0) return text;
  const escaped = cues
    .map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .sort((a, b) => b.length - a.length);
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(regex);
  return parts.map((part, idx) => {
    const isMatch = cues.some((c) => c.toLowerCase() === part.toLowerCase());
    return isMatch ? (
      <mark
        key={`${part}-${idx}`}
        className="rounded bg-emerald-100/80 px-1 py-0.5 font-medium text-emerald-950"
      >
        {part}
      </mark>
    ) : (
      <Fragment key={`${part}-${idx}`}>{part}</Fragment>
    );
  });
}

export function SemanticSearchInspector() {
  const [queryId, setQueryId] = useState<string>(QUERIES[0].id);
  const [activeNode, setActiveNode] = useState<NodeId>("vectordb");
  const [selectedDogId, setSelectedDogId] = useState<number>(239);
  const [showAllRows, setShowAllRows] = useState<boolean>(false);

  const query = useMemo(
    () => QUERIES.find((q) => q.id === queryId) ?? QUERIES[0],
    [queryId],
  );

  const rankedDogs = useMemo(() => {
    return DOGS.map((dog) => ({
      ...dog,
      score: cosineSimilarity(query.vector, dog.vector),
    }))
      .sort((a, b) => b.score - a.score)
      .map((dog, index) => ({
        ...dog,
        rank: index + 1,
        isTopK: index < 3,
      }));
  }, [query]);

  const keywordMatches = useMemo(() => {
    return DOGS.filter((dog) =>
      query.sqlTerms.every((term) =>
        dog.notes.toLowerCase().includes(term.toLowerCase()),
      ),
    );
  }, [query]);

  const selectedDog = useMemo(
    () =>
      rankedDogs.find((d) => d.id === selectedDogId) ?? rankedDogs[0],
    [rankedDogs, selectedDogId],
  );

  const activeStepIndex = PIPELINE_NODES.findIndex((n) => n.id === activeNode);

  const handleSelectQuery = (nextQueryId: string) => {
    setQueryId(nextQueryId);
    const nextQuery = QUERIES.find((q) => q.id === nextQueryId) ?? QUERIES[0];
    const topDog = [...DOGS].sort(
      (a, b) =>
        cosineSimilarity(nextQuery.vector, b.vector) -
        cosineSimilarity(nextQuery.vector, a.vector),
    )[0];
    if (topDog) setSelectedDogId(topDog.id);
  };

  const nodeSubtitles: Record<NodeId, string> = {
    query: `"${query.text}"`,
    embed: `[${query.vector[0].toFixed(2)}, ${query.vector[1].toFixed(2)}, …]`,
    vectordb: `cosine(q, notes)`,
    results: `#1 ${rankedDogs[0].breed} (${rankedDogs[0].score.toFixed(2)})`,
  };

  const queryPoint = toPlotXY(
    query.plane.flipX
      ? -query.vector[query.plane.xIndex]
      : query.vector[query.plane.xIndex],
    query.vector[query.plane.yIndex],
  );

  return (
    <figure
      aria-label="Interactive semantic search pipeline and node inspector"
      className="not-prose my-10 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
    >
      {/* Top control bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-3">
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-slate-500">
          <span
            aria-hidden
            className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-600"
          />
          <span>Interactive · Click a node to inspect</span>
        </div>

        <div
          role="group"
          aria-label="Sample search queries"
          className="flex flex-wrap items-center gap-1.5"
        >
          {QUERIES.map((preset) => {
            const isSelected = preset.id === query.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectQuery(preset.id)}
                className={`rounded-md px-2 py-1 font-mono text-[11px] transition-colors ${
                  isSelected
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-slate-400 hover:text-slate-900"
                }`}
              >
                &ldquo;{preset.text}&rdquo;
              </button>
            );
          })}
        </div>
      </div>

      {/* Clickable architecture diagram */}
      <div className="border-b border-slate-200 bg-white px-4 py-4">
        <div
          role="tablist"
          aria-label="Semantic search pipeline stages"
          className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] sm:items-center sm:gap-1.5"
        >
          {PIPELINE_NODES.map((node, index) => {
            const isSelected = node.id === activeNode;
            const isReached = index <= activeStepIndex;
            const isArrowLit = index < activeStepIndex;

            return (
              <Fragment key={node.id}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveNode(node.id)}
                  className={`group flex min-w-0 flex-col rounded-lg border p-2.5 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1 ${
                    isSelected
                      ? "border-slate-900 bg-white ring-1 ring-slate-900 shadow-sm"
                      : isReached
                        ? "border-slate-300 bg-slate-50/50 hover:border-slate-400 hover:bg-slate-50"
                        : "border-slate-200 bg-white hover:border-slate-400 hover:bg-slate-50/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums transition-colors ${
                        isSelected
                          ? "bg-slate-900 text-white"
                          : "bg-slate-100 text-slate-500 group-hover:text-slate-900"
                      }`}
                    >
                      {node.step}
                    </span>
                    <span
                      aria-hidden
                      className={`h-1.5 w-1.5 rounded-full transition-colors ${
                        isSelected
                          ? "bg-emerald-600"
                          : isReached
                            ? "bg-slate-400"
                            : "bg-slate-200"
                      }`}
                    />
                  </div>
                  <span className="mt-2 text-xs font-semibold text-slate-900">
                    {node.title}
                  </span>
                  <span className="mt-0.5 truncate font-mono text-[10px] text-slate-500">
                    {nodeSubtitles[node.id]}
                  </span>
                </button>

                {index < PIPELINE_NODES.length - 1 && (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 12"
                    className={`hidden h-3 w-5 shrink-0 transition-colors sm:block ${
                      isArrowLit ? "text-slate-900" : "text-slate-300"
                    }`}
                  >
                    <line
                      x1="1"
                      y1="6"
                      x2="18"
                      y2="6"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeDasharray={isArrowLit ? undefined : "3 2"}
                    />
                    <polyline
                      points="15,2.5 20,6 15,9.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </Fragment>
            );
          })}
        </div>
      </div>

      {/* Node Inspector Panel */}
      <div role="tabpanel" className="bg-slate-50/40 p-4 sm:p-5">
        {activeNode === "query" && (
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                01 · Natural Language Query vs. SQL Keyword Filter
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Traditional SQL checks whether exact substrings appear in{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-800">
                  notes
                </code>
                . Semantic search treats the whole phrase as an intent to embed.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    SQL ILIKE
                  </span>
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-medium text-amber-800">
                    {keywordMatches.length}{" "}
                    {keywordMatches.length === 1 ? "row" : "rows"} returned
                  </span>
                </div>
                <pre className="mt-2.5 overflow-x-auto rounded-md bg-slate-900 p-2.5 font-mono text-[11px] leading-relaxed text-slate-100">
                  <code>
                    {`SELECT breed\nFROM dogs\nWHERE ${query.sqlTerms
                      .map((t) => `notes ILIKE '%${t}%'`)
                      .join("\n  AND ")};`}
                  </code>
                </pre>
                <p className="mt-2.5 text-[11px] leading-relaxed text-slate-500">
                  {keywordMatches.length === 0
                    ? `No row contains both literal substrings ${query.sqlTerms
                        .map((t) => `"${t}"`)
                        .join(" and ")} in its notes.`
                    : `Matched ${keywordMatches
                        .map((d) => d.breed)
                        .join(", ")} by literal substring only.`}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Semantic Input
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-800">
                    Ready to embed
                  </span>
                </div>
                <div className="mt-2.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-xs font-medium text-slate-900">
                  &ldquo;{query.text}&rdquo;
                </div>
                <div className="mt-3">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    Inferred meaning
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {query.intentTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-emerald-200 bg-emerald-50/70 px-2 py-0.5 font-mono text-[11px] text-emerald-900"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeNode === "embed" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  02 · Text Embedding Vector
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  The embedding model maps{" "}
                  <span className="font-medium text-slate-900">
                    &ldquo;{query.text}&rdquo;
                  </span>{" "}
                  to a list of numbers encoding conceptual direction.
                </p>
              </div>
              <span className="font-mono text-[10px] text-slate-400">
                illustrative 6D · real models use 768–3,072D
              </span>
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-900 px-3 py-2.5 font-mono text-[11px] text-slate-100">
              <span className="text-slate-400">embedding = </span>[
              {query.vector.map((val, i) => (
                <Fragment key={DIMENSIONS[i].key}>
                  <span
                    className={
                      val >= 0 ? "text-emerald-300" : "text-amber-300"
                    }
                  >
                    {formatSigned(val)}
                  </span>
                  {i < query.vector.length - 1 ? ", " : ""}
                </Fragment>
              ))}
              ]
            </div>

            <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3.5">
              {DIMENSIONS.map((dim, idx) => {
                const value = query.vector[idx];
                const pct = Math.abs(value) * 50;
                const isPos = value >= 0;
                return (
                  <div
                    key={dim.key}
                    className="grid grid-cols-[5.5rem_1fr_3.25rem] items-center gap-2.5 text-xs"
                  >
                    <span className="font-mono text-[11px] text-slate-600">
                      {dim.label}
                    </span>

                    <div className="flex items-center gap-2">
                      <span className="hidden w-14 text-right font-mono text-[10px] text-slate-400 sm:inline">
                        {dim.low}
                      </span>
                      <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          aria-hidden
                          className="absolute inset-y-0 left-1/2 w-px bg-slate-300"
                        />
                        <div
                          className={`absolute inset-y-0 rounded-full transition-all duration-300 ${
                            isPos ? "bg-slate-900" : "bg-slate-400"
                          }`}
                          style={{
                            left: isPos ? "50%" : `${50 - pct}%`,
                            width: `${pct}%`,
                          }}
                        />
                      </div>
                      <span className="hidden w-16 font-mono text-[10px] text-slate-400 sm:inline">
                        {dim.high}
                      </span>
                    </div>

                    <span className="text-right font-mono text-[11px] font-medium tabular-nums text-slate-900">
                      {formatSigned(value)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeNode === "vectordb" && (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  03 · Vector Database Proximity Search
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Every row&apos;s{" "}
                  <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-800">
                    notes
                  </code>{" "}
                  vector lives in the same coordinate space. Click any breed dot
                  to inspect its row and cosine similarity.
                </p>
              </div>
              <span className="font-mono text-[10px] text-slate-400">
                {query.plane.caption}
              </span>
            </div>

            <div className="grid gap-3 md:grid-cols-[1.35fr_1fr]">
              {/* Interactive 2D Embedding Space SVG */}
              <div className="rounded-lg border border-slate-200 bg-white p-2">
                <svg
                  viewBox="0 0 420 242"
                  className="h-auto w-full select-none"
                  role="img"
                  aria-label={`2D vector plot comparing query "${query.text}" against 6 dog breeds`}
                >
                  {/* Subtle grid */}
                  <rect
                    x="36"
                    y="24"
                    width="348"
                    height="194"
                    rx="6"
                    fill="#fafafa"
                    stroke="#e2e8f0"
                    strokeWidth="1"
                  />
                  {/* Zero axes */}
                  <line
                    x1="210"
                    y1="24"
                    x2="210"
                    y2="218"
                    stroke="#e2e8f0"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1="36"
                    y1="122"
                    x2="384"
                    y2="122"
                    stroke="#e2e8f0"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />

                  {/* Axis pole labels */}
                  <text
                    x="42"
                    y="233"
                    fontSize="10"
                    fill="#94a3b8"
                    fontFamily="var(--font-mono), monospace"
                  >
                    ← {query.plane.xLow}
                  </text>
                  <text
                    x="378"
                    y="233"
                    textAnchor="end"
                    fontSize="10"
                    fill="#94a3b8"
                    fontFamily="var(--font-mono), monospace"
                  >
                    {query.plane.xHigh} →
                  </text>
                  <text
                    x="210"
                    y="15"
                    textAnchor="middle"
                    fontSize="10"
                    fill="#94a3b8"
                    fontFamily="var(--font-mono), monospace"
                  >
                    ↑ {query.plane.yHigh}
                  </text>
                  <text
                    x="210"
                    y="233"
                    textAnchor="middle"
                    fontSize="10"
                    fill="#94a3b8"
                    fontFamily="var(--font-mono), monospace"
                  >
                    ↓ {query.plane.yLow}
                  </text>

                  {/* Dashed cosine-proximity lines to Top-3 nearest neighbors */}
                  {rankedDogs
                    .filter((dog) => dog.isTopK)
                    .map((dog) => {
                      const pt = toPlotXY(
                        query.plane.flipX
                          ? -dog.vector[query.plane.xIndex]
                          : dog.vector[query.plane.xIndex],
                        dog.vector[query.plane.yIndex],
                      );
                      const isPicked = dog.id === selectedDog.id;
                      return (
                        <line
                          key={`edge-${dog.id}`}
                          x1={queryPoint.x}
                          y1={queryPoint.y}
                          x2={pt.x}
                          y2={pt.y}
                          stroke={isPicked ? "#059669" : "#94a3b8"}
                          strokeWidth={isPicked ? 1.75 : 1.1}
                          strokeDasharray="3 3"
                        />
                      );
                    })}

                  {/* Query vector marker */}
                  <g>
                    <circle
                      cx={queryPoint.x}
                      cy={queryPoint.y}
                      r="11"
                      fill="#10b981"
                      fillOpacity="0.14"
                    />
                    <polygon
                      points={`${queryPoint.x},${queryPoint.y - 6.5} ${queryPoint.x + 6.5},${queryPoint.y} ${queryPoint.x},${queryPoint.y + 6.5} ${queryPoint.x - 6.5},${queryPoint.y}`}
                      fill="#059669"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    <text
                      x={queryPoint.x}
                      y={queryPoint.y + 18}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="600"
                      fill="#047857"
                      fontFamily="var(--font-mono), monospace"
                    >
                      query
                    </text>
                  </g>

                  {/* Clickable dog breed nodes */}
                  {rankedDogs.map((dog) => {
                    const pt = toPlotXY(
                      query.plane.flipX
                        ? -dog.vector[query.plane.xIndex]
                        : dog.vector[query.plane.xIndex],
                      dog.vector[query.plane.yIndex],
                    );
                    const isPicked = dog.id === selectedDog.id;
                    const offset = query.labelOffsets[dog.id] ?? {
                      dx: 0,
                      dy: -12,
                      anchor: "middle" as const,
                    };

                    return (
                      <g
                        key={dog.id}
                        role="button"
                        tabIndex={0}
                        aria-label={`Inspect ${dog.breed}, cosine similarity ${dog.score.toFixed(2)}`}
                        onClick={() => setSelectedDogId(dog.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedDogId(dog.id);
                          }
                        }}
                        className="cursor-pointer focus:outline-none"
                      >
                        {/* Generous invisible hit target */}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="15"
                          fill="transparent"
                        />
                        {isPicked && (
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r="10"
                            fill="none"
                            stroke="#0f172a"
                            strokeWidth="1.5"
                            strokeOpacity="0.3"
                          />
                        )}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={dog.isTopK ? 6 : 5}
                          fill={dog.isTopK ? "#0f172a" : "#ffffff"}
                          stroke={
                            isPicked
                              ? "#0f172a"
                              : dog.isTopK
                                ? "#ffffff"
                                : "#94a3b8"
                          }
                          strokeWidth={dog.isTopK ? 1.5 : 1.75}
                        />
                        <text
                          x={pt.x + offset.dx}
                          y={pt.y + offset.dy}
                          textAnchor={offset.anchor}
                          fontSize="10"
                          fontWeight={isPicked || dog.isTopK ? "600" : "400"}
                          fill={
                            isPicked
                              ? "#0f172a"
                              : dog.isTopK
                                ? "#334155"
                                : "#64748b"
                          }
                          fontFamily="var(--font-mono), monospace"
                        >
                          {dog.breed}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                <div className="mt-1 flex flex-wrap items-center gap-4 px-2 pb-1 font-mono text-[10px] text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-2 w-2 rotate-45 bg-emerald-600" />
                    query vector
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-2 w-2 rounded-full bg-slate-900" />
                    top-3 match
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-2 w-2 rounded-full border border-slate-400 bg-white" />
                    other row
                  </span>
                </div>
              </div>

              {/* Selected Row Inspector */}
              <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-3.5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] text-slate-400">
                        id #{selectedDog.id} · {selectedDog.type} ·{" "}
                        {selectedDog.avgWeightLbs} lbs
                      </span>
                      <h4 className="mt-0.5 text-sm font-semibold capitalize text-slate-900">
                        {selectedDog.breed}
                      </h4>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                        selectedDog.isTopK
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      #{selectedDog.rank} · {selectedDog.score.toFixed(2)}
                    </span>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                    {highlightCues(
                      selectedDog.notes,
                      query.semanticCues[selectedDog.id] ?? [],
                    )}
                  </p>
                </div>

                {/* Compact 6D alignment bars */}
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                    <span>6D vector alignment</span>
                    <span>cosine {selectedDog.score.toFixed(3)}</span>
                  </div>
                  <div className="mt-2 grid grid-cols-6 gap-1.5">
                    {DIMENSIONS.map((dim, i) => {
                      const qv = query.vector[i];
                      const dv = selectedDog.vector[i];
                      const aligned = qv * dv > 0;
                      return (
                        <div key={dim.key} className="flex flex-col items-center">
                          <div className="flex h-10 w-full items-end justify-center gap-0.5 rounded bg-slate-50 p-1">
                            <div
                              title={`query ${dim.label}: ${formatSigned(qv)}`}
                              className="w-1.5 rounded-t bg-emerald-500"
                              style={{
                                height: `${Math.max(12, Math.abs(qv) * 100)}%`,
                                opacity: qv >= 0 ? 1 : 0.35,
                              }}
                            />
                            <div
                              title={`${selectedDog.breed} ${dim.label}: ${formatSigned(dv)}`}
                              className={`w-1.5 rounded-t ${
                                aligned ? "bg-slate-900" : "bg-amber-400"
                              }`}
                              style={{
                                height: `${Math.max(12, Math.abs(dv) * 100)}%`,
                                opacity: dv >= 0 ? 1 : 0.4,
                              }}
                            />
                          </div>
                          <span className="mt-1 font-mono text-[9px] text-slate-400">
                            {dim.label.slice(0, 4)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeNode === "results" && (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  04 · Ranked Semantic Matches
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Rows ordered by nearest cosine similarity to{" "}
                  <span className="font-medium text-slate-900">
                    &ldquo;{query.text}&rdquo;
                  </span>
                  , with inferred semantic cues highlighted.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAllRows((prev) => !prev)}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] text-slate-600 transition-colors hover:border-slate-400 hover:text-slate-900"
              >
                {showAllRows ? "Show top 3 only" : "Show all 6 rows"}
              </button>
            </div>

            <div className="space-y-2">
              {(showAllRows ? rankedDogs : rankedDogs.slice(0, 3)).map(
                (dog) => {
                  const barPct = Math.max(0, Math.round(dog.score * 100));
                  return (
                    <div
                      key={dog.id}
                      className={`rounded-lg border p-3 transition-colors ${
                        dog.isTopK
                          ? "border-slate-200 bg-white"
                          : "border-dashed border-slate-200 bg-slate-50/60 opacity-80"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                              dog.isTopK
                                ? "bg-slate-900 text-white"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            #{dog.rank}
                          </span>
                          <span className="text-xs font-semibold capitalize text-slate-900">
                            {dog.breed}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">
                            id {dog.id} · {dog.avgWeightLbs} lbs · {dog.type}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                dog.isTopK ? "bg-emerald-600" : "bg-slate-400"
                              }`}
                              style={{ width: `${barPct}%` }}
                            />
                          </div>
                          <span className="w-11 text-right font-mono text-[11px] font-semibold tabular-nums text-slate-900">
                            {dog.score.toFixed(2)}
                          </span>
                        </div>
                      </div>

                      <p className="mt-2 text-xs leading-relaxed text-slate-600">
                        {highlightCues(
                          dog.notes,
                          query.semanticCues[dog.id] ?? [],
                        )}
                      </p>
                    </div>
                  );
                },
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer step navigation */}
      <figcaption className="flex items-center justify-between border-t border-slate-200 bg-white px-4 py-2.5 font-mono text-[11px] text-slate-500">
        <span>
          Stage {activeStepIndex + 1} of {PIPELINE_NODES.length}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={activeStepIndex === 0}
            onClick={() =>
              setActiveNode(PIPELINE_NODES[Math.max(0, activeStepIndex - 1)].id)
            }
            className="rounded border border-slate-200 px-2 py-0.5 text-slate-600 transition-colors hover:border-slate-400 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
          >
            ← prev
          </button>
          <button
            type="button"
            disabled={activeStepIndex === PIPELINE_NODES.length - 1}
            onClick={() =>
              setActiveNode(
                PIPELINE_NODES[
                  Math.min(PIPELINE_NODES.length - 1, activeStepIndex + 1)
                ].id,
              )
            }
            className="rounded border border-slate-200 px-2 py-0.5 text-slate-600 transition-colors hover:border-slate-400 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
          >
            next →
          </button>
        </div>
      </figcaption>
    </figure>
  );
}
