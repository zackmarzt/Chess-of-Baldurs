import type { RefObject } from "react";
import { districts } from "./chronicles";
import { Atlas } from "./Atlas";
import { NODES, nodeById, type MapNode } from "./rpg-data";

const symbols = {
  povoado: "M2 21V9h5v4h3V8H8l4-6 4 6h-2v5h3V9h5v12H2ZM10 21v-4h4v4",
  inicio: "M2 20L15 3M22 20L9 3M4 20h16M9 20l3-6 3 6",
  batalha: "M3 3l5 1 12 16m-6-2 5-5M21 3l-5 1-12 16m6-2-5-5",
  boss: "M5 17L2 6l6 5 4-8 4 8 6-5-3 11zM6 21h12",
  elite: "M7 17a9 9 0 1 1 10 0v4H7zM7 11l2 1m8-1-2 1m-3 9v-3",
  loja: "M4 11v10h16V11M2 10l3-7h14l3 7q-2 4-5 0-2 4-5 0-2 4-5 0-3 4-5 0M10 21v-5h4v5",
  evento: "M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z",
  tesouro: "M2 10l5-6h10l5 6-10 11zM2 10h20M12 21L8 10l4-6 4 6z",
  descanso: "M12 22C3 22 1 13 8 7q-1 5 2 5 4-4 2-10c11 9 9 20 0 20z",
  concluído: "M4 12l5 5L20 6",
  bloqueado: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2",
};
function Seal({ kind }: { kind: keyof typeof symbols }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={symbols[kind]} />
    </svg>
  );
}

const roads = NODES.flatMap((a) =>
  a.neighbors
    .filter((id) => a.id < id || !nodeById(id).neighbors.includes(a.id))
    .map((id) => [a, nodeById(id)] as const),
);

function pathBetween(a: MapNode, b: MapNode) {
  // Desvie a estrada do bosque do símbolo do Viajante Ferido.
  const detour =
    (a.id === "bosque" && b.id === "patrulha") || (a.id === "patrulha" && b.id === "bosque");
  const bend = detour ? "Q508 949 " : "L";
  return `M${a.x * 14} ${a.y * 10.8}${bend}${b.x * 14} ${b.y * 10.8}`;
}

const regions = [
  ["Floresta Morta", 34, 89],
  ["Pântano Violeta", 85, 55],
  ["Ruínas de Cinzavale", 27, 44],
  ["Castelo Carmesim", 85, 30],
  ["Montanhas de Vidro Negro", 21, 10],
] as const;

interface Props {
  scrollRef: RefObject<HTMLDivElement | null>;
  current: MapNode;
  travelTo: string | null;
  cleared: string[];
  unlocked: (node: MapNode) => boolean;
  visit: (node: MapNode) => void;
  center: () => void;
}

export function CampaignMap({ scrollRef, current, travelTo, cleared, unlocked, visit, center }: Props) {
  const token = travelTo ? nodeById(travelTo) : current;
  return (
    <section className="campaign" aria-label="Mapa das terras sombrias">
      <div className="atlas-header">
        <h3 className="font-fantasy">Terras Sombrias</h3>
        <button type="button" onClick={center}>
          ⌖ Minha posição
        </button>
      </div>
      <div
        className="atlas-scroll"
        ref={scrollRef}
        tabIndex={0}
        onPointerDown={(event) => {
          if (event.pointerType !== "mouse" || event.button !== 0) return;
          if (event.target instanceof Element && event.target.closest("button")) return;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const viewport = event.currentTarget;
          if (event.pointerType === "mouse" && viewport.hasPointerCapture(event.pointerId)) {
            viewport.scrollBy(-event.movementX, -event.movementY);
          }
        }}
        aria-label="Arraste o mapa ou use as setas para explorar"
      >
        <div className="atlas-sheet">
          <Atlas />
          <svg className="atlas-art" aria-hidden="true" viewBox="0 0 1400 1080">
            {roads.map(([a, b]) => {
              const open = unlocked(a) && unlocked(b);
              const active = open && (a.id === current.id || b.id === current.id);
              const done = cleared.includes(a.id) && cleared.includes(b.id);
              const d = pathBetween(a, b);
              return (
                <g key={a.id + "-" + b.id} strokeLinecap="round" fill="none">
                  <path
                    d={d}
                    stroke="#382215"
                    strokeWidth={active ? 10 : 6}
                    opacity={open ? 1 : 0.55}
                  />
                  <path
                    d={d}
                    stroke={active ? "#77ffb1" : done ? "#ffc961" : open ? "#fff0ba" : "#cbaf7c"}
                    strokeWidth={active ? 5 : 3}
                    strokeDasharray={done ? undefined : "5 9"}
                  />
                </g>
              );
            })}
          </svg>
          {regions.map(([name, x, y]) => (
            <span
              key={name}
              className="atlas-region font-fantasy"
              style={{ left: x + "%", top: y + "%" }}
            >
              {name}
            </span>
          ))}
          {NODES.map((node) => {
            const available = unlocked(node);
            const done = cleared.includes(node.id);
            const hub = districts[node.id];
            const here = node.id === current.id;
            const reachable = current.neighbors.includes(node.id) && available && !travelTo;
            return (
              <button
                type="button"
                key={node.id}
                onClick={() => visit(node)}
                aria-label={`${node.title}${hub ? ", " + hub.places.length + " locais para explorar" : ""}${done ? ", concluído" : ""}${available ? "" : ", bloqueado"}${here ? ", você está aqui" : reachable ? ", viajar até aqui" : ""}`}
                aria-current={here ? "location" : undefined}
                className="waypoint"
                data-place={node.id}
                data-kind={node.kind}
                data-state={
                  here ? "here" : reachable ? "near" : !available ? "locked" : done ? "done" : "open"
                }
                style={{ left: node.x + "%", top: node.y + "%" }}
              >
                <span className={`seal ${reachable ? "node-reachable" : ""}`}>
                  <Seal kind={hub ? "povoado" : done && !here ? "concluído" : node.kind} />
                  {hub && done && !here && (
                    <span className="map-lock">
                      <Seal kind="concluído" />
                    </span>
                  )}
                  {!available && (
                    <span className="map-lock">
                      <Seal kind="bloqueado" />
                    </span>
                  )}
                </span>
                <span className="place-name">{node.title}</span>
              </button>
            );
          })}
          <div
            aria-hidden="true"
            className="king-marker"
            data-moving={travelTo ? "" : undefined}
            style={{
              left: token.x + "%",
              top: token.y + "%",
              offsetPath: travelTo ? `path("${pathBetween(current, token)}")` : undefined,
            }}
          >
            <Seal kind="boss" />
          </div>
        </div>
      </div>
      <div className="atlas-key" aria-label="Legenda do mapa">
        <strong>
          <i /> Viagem disponível
        </strong>
        {(
          [
            "povoado",
            "batalha",
            "elite",
            "boss",
            "loja",
            "evento",
            "tesouro",
            "descanso",
            "concluído",
            "bloqueado",
          ] as const
        ).map((kind) => (
          <span key={kind}>
            <Seal kind={kind} />
            {kind === "povoado" ? "exploração" : kind === "boss" ? "chefe" : kind}
          </span>
        ))}
      </div>
    </section>
  );
}
