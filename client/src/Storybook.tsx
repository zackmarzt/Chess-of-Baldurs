import { useEffect, useRef, useState } from "react";
import { aftermath, clues, districts, endingOf, readKey, type Answer, type Place } from "./chronicles";
import { nodeDialogue, type DialogueLine, type MapNode } from "./rpg-data";
import { Backdrop, Portrait, Skyline } from "./StoryArt";

interface Props {
  node: MapNode;
  mode: "district" | "arrival";
  flags: string[];
  remember: (keys: string[]) => void;
  portrait: (line: DialogueLine, node: MapNode) => string;
  close: () => void;
  onShop: () => void;
}

const pins = [
  [12, 65],
  [30, 42],
  [49, 70],
  [68, 43],
  [88, 67],
  [57, 19],
] as const;

export function Storybook({ node, mode, flags, remember, portrait, close, onShop }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const district = mode === "district" ? districts[node.id] : undefined;
  const [place, choose] = useState<Place | undefined>(() =>
    district
      ? undefined
      : {
          id: "arrival",
          title: node.title,
          hint: node.place,
          lines: nodeDialogue(node.id),
        },
  );
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState<Answer>();
  const ending = endingOf(flags);
  const read = (p: Place) => flags.includes(readKey(p.id));
  const found = clues.filter(read).length;
  const locked = (p: Place) => p.id === "torre" && found < clues.length;
  const leave = () => {
    if (!district || !place) return close();
    choose(undefined);
    setAnswer(undefined);
    setStep(0);
  };
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    const el = ref.current!;
    el.scrollTop = 0;
    el.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  }, [place]);

  const committed = place?.answers?.find((a) => a.ending && a.ending === ending);
  const response = answer ?? committed;
  const lines = place ? [...place.lines, ...(response?.lines ?? [])] : [];
  const line = lines[step];
  const last = step === lines.length - 1;
  const options = last && !response ? place?.answers : undefined;
  const speaker =
    line?.name ??
    (line?.who === "miku"
      ? "Miku"
      : line?.who === "zack"
        ? "Zack"
        : line?.who === "boss"
          ? (node.enemyName ?? "Guardião")
          : "Crônica");
  const open = (p: Place) => {
    if (locked(p)) return;
    const extra = aftermath(p.id, flags);
    choose(
      extra.length
        ? { ...p, lines: p.id === "taverna" ? extra : [...p.lines, ...extra], answers: undefined }
        : p,
    );
  };

  return (
    <dialog
      className="storybook"
      ref={ref}
      aria-labelledby="scene-title"
      onCancel={(e) => {
        e.preventDefault();
        leave();
      }}
    >
      <header>
        <div>
          <small>{place ? (district?.title ?? node.place) : "Terras Sombrias"}</small>
          <h2 id="scene-title" tabIndex={-1}>
            {place?.title ?? district?.title}
          </h2>
        </div>
        <button type="button" onClick={leave}>
          {place && district ? "Voltar" : "Fechar"} ×
        </button>
      </header>
      {district && !place && (
        <>
          <div className="townscape">
            <Skyline area={node.id} />
            {district.places.map((p, i) => {
              const pin = pins[i]!;
              return (
                <button
                  type="button"
                  key={p.id}
                  className="town-pin"
                  disabled={locked(p)}
                  style={{ left: pin[0] + "%", top: pin[1] + "%" }}
                  aria-label={p.title}
                  title={p.title}
                  onClick={() => open(p)}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div className="town-menu">
            <p>{district.description}</p>
            {node.id === "cidade" && (
              <details className="quest">
                <summary>A oitava voz · {ending ? "Concluída" : `${found}/3 pistas`}</summary>
                {clues.map((c) => (
                  <p key={c.id}>{read(c) ? "✓ " + c.clue : "◇ Investigue " + c.title}</p>
                ))}
                <p>
                  {ending
                    ? ending === "coro"
                      ? "O coro de Cinzavale assumiu a vigília."
                      : "O bronze do sino virou boias no rio."
                    : found === 3
                      ? "Suba ao campanário e liberte Lia."
                      : "Encontre as três pistas para abrir o campanário."}
                </p>
              </details>
            )}
            <div className="town-list">
              {district.places.map((p, i) => (
                <button type="button" key={p.id} disabled={locked(p)} onClick={() => open(p)}>
                  <b>{i + 1}</b>
                  <span>
                    {p.title}
                    <small>
                      {locked(p) ? "Requer as três pistas" : read(p) ? "✓ Revisitar" : p.hint}
                    </small>
                  </span>
                </button>
              ))}
            </div>
            {node.kind === "loja" && (
              <button type="button" className="gilded" onClick={onShop}>
                Visitar o Mercador Estranho
              </button>
            )}
          </div>
        </>
      )}
      {place && line && (
        <>
          <div className="vn-stage">
            <Backdrop area={node.id} place={place.id} />
            {line.who !== "narrador" && (
              <Portrait key={speaker} name={speaker} src={portrait(line, node)} />
            )}
          </div>
          <div className="vn-text">
            <div aria-live="polite" aria-atomic="true">
              <h3>{speaker}</h3>
              <p>{line.text}</p>
            </div>
            {options && (
              <div className="replies">
                <small>
                  {place.id === "torre"
                    ? "Escolha o desfecho · a decisão fica salva"
                    : "O que você faz?"}
                </small>
                {options.map((a) => (
                  <button
                    type="button"
                    key={a.label}
                    onClick={() => {
                      if (a.ending) remember([readKey(place.id), "fim:" + a.ending]);
                      setAnswer(a);
                      setStep(step + 1);
                    }}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            )}
            <footer>
              <button
                type="button"
                disabled={step === 0}
                onClick={() => {
                  if (step === place.lines.length && !committed) setAnswer(undefined);
                  setStep(step - 1);
                }}
              >
                Anterior
              </button>
              <small>
                {step + 1} / {lines.length}
              </small>
              {!options && (
                <button
                  type="button"
                  className="gilded"
                  onClick={() => {
                    if (!last) return setStep(step + 1);
                    if (district && !read(place)) remember([readKey(place.id)]);
                    leave();
                  }}
                >
                  {!last
                    ? "Continuar ▸"
                    : !district
                      ? "Voltar ao mapa"
                      : place.clue && !read(place)
                        ? "Anotar pista"
                        : "Concluir"}
                </button>
              )}
            </footer>
          </div>
        </>
      )}
    </dialog>
  );
}
