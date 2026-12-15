import { useEffect, useRef, useState, type ReactNode } from "react";
import type { createTable, Figure } from "./tableScene";

type Table = NonNullable<ReturnType<typeof createTable>>;

interface Props {
  tilt: number;
  figures: Figure[];
  label: string;
  fixed?: boolean;
  children: ReactNode;
}

export function ChessTable({ tilt, figures, label, fixed, children }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const table = useRef<Table | null>(null);
  const [ready, setReady] = useState(false);
  const enabled = tilt !== 0;
  useEffect(() => {
    const element = canvas.current;
    if (!enabled || !element) return;
    let active = true;
    function release() {
      table.current?.dispose();
      table.current = null;
      setReady(false);
    }
    function load() {
      import("./tableScene")
        .then(({ createTable }) => {
          if (!active || table.current) return;
          table.current = createTable(element!);
          setReady(!!table.current);
        })
        .catch(release);
    }
    function lost(event: Event) {
      event.preventDefault();
      release();
    }
    element.addEventListener("webglcontextlost", lost);
    element.addEventListener("webglcontextrestored", load);
    load();
    return () => {
      active = false;
      element.removeEventListener("webglcontextlost", lost);
      element.removeEventListener("webglcontextrestored", load);
      release();
    };
  }, [enabled]);

  // Saved camera values are preset IDs. Project the HTML hit grid through
  // the same orthographic camera, including the offset for tall pieces.
  const angle = ((tilt === 38 ? 45 : 34) * Math.PI) / 180;
  const depth = Math.cos(angle);
  const height = 8.96 * depth + 1.55 * Math.sin(angle);
  const solid = enabled && ready;
  const ratio = solid ? 9.1 / height : 1;
  useEffect(() => {
    if (solid) table.current?.update(figures, angle, height);
  }, [solid, figures, angle, height]);

  return (
    <div
      className={`chess-table ${fixed ? "battle-board-wrap" : "board-wrap mx-auto"} ${solid ? "solid" : ""}`}
      onClickCapture={(event) => {
        // Keep keyboard activation and legal destination buttons authoritative.
        if (!solid || !event.detail || !(event.target instanceof Element)) return;
        const cell = event.target.closest("button");
        if (cell?.hasAttribute("data-destination") || cell?.querySelector(".table-token")) return;
        const sq = table.current?.pick(event.clientX, event.clientY);
        if (sq === undefined) return;
        const target = event.currentTarget.querySelectorAll("button")[sq];
        if (target && target !== cell) {
          event.stopPropagation();
          target.click();
        }
      }}
      style={{
        aspectRatio: ratio,
        width: fixed ? `min(100cqw, ${100 * ratio}cqh, 780px)` : undefined,
      }}
    >
      {enabled && <canvas ref={canvas} aria-hidden="true" />}
      <div
        className="chess-grid grid grid-cols-8 grid-rows-8"
        role="grid"
        aria-label={label}
        style={
          solid
            ? {
                left: `${50 - 400 / 9.1}%`,
                width: `${800 / 9.1}%`,
                top: `${50 + (35 * Math.sin(angle) - 400 * depth) / height}%`,
                height: `${(800 * depth) / height}%`,
              }
            : undefined
        }
      >
        {children}
      </div>
    </div>
  );
}
