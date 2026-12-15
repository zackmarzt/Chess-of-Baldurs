import { useEffect, useRef, useState } from "react";
import { aftermath, clues, districts, endingOf, readKey, type Answer, type Place } from "./chronicles";
import { nodeDialogue, type DialogueLine, type MapNode } from "./rpg-data";
import { approvalNotes, named } from "./saga";
import { Backdrop, Portrait, Skyline } from "./StoryArt";

interface Props {
  node: MapNode;
  mode: "district" | "arrival";
  flags: string[];
  remember: (keys: string[]) => void;
  portrait: (line: DialogueLine, node: MapNode) => string;
  close: () => void;
  onShop: () => void;
  /** Bônus do jogador num teste de perícia (vem da saga dele). */
  checkMod: (skill: string) => number;
  /** Inspiração disponível pra rolar de novo um teste falho. */
  inspiration: number;
  /** Registra a escolha na saga: aprovação, virtude, teste, inspiração. */
  onChoice: (
    answer: Answer,
    outcome: { passed?: boolean; spentInspiration?: boolean },
  ) => void;
  /** O nome que o jogador escreveu na crônica. */
  playerName: string;
}

const pins = [
  [12, 65],
  [30, 42],
  [49, 70],
  [68, 43],
  [88, 67],
  [57, 19],
] as const;

export function Storybook({ node, mode, flags, remember, portrait, close, onShop, checkMod, inspiration, onChoice, playerName }: Props) {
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
  const [notes, setNotes] = useState<string[]>([]);
  // Teste de perícia em andamento: o d20 rola na mesa antes da fala seguir.
  const [pending, setPending] = useState<{
    answer: Answer;
    face: number;
    rolling: boolean;
    spentInspiration: boolean;
  } | null>(null);
  const ending = endingOf(flags);
  const read = (p: Place) => flags.includes(readKey(p.id));
  const found = clues.filter(read).length;
  const locked = (p: Place) => p.id === "torre" && found < clues.length;
  const leave = () => {
    if (!district || !place) return close();
    choose(undefined);
    setAnswer(undefined);
    setNotes([]);
    setPending(null);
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

  useEffect(() => {
    if (!pending?.rolling) return;
    const spin = setInterval(() => {
      setPending((cur) =>
        cur ? { ...cur, face: 1 + Math.floor(Math.random() * 20) } : cur,
      );
    }, 70);
    const stop = setTimeout(() => {
      setPending((cur) =>
        cur
          ? { ...cur, face: 1 + Math.floor(Math.random() * 20), rolling: false }
          : cur,
      );
    }, 750);
    return () => {
      clearInterval(spin);
      clearTimeout(stop);
    };
  }, [pending?.rolling, pending?.spentInspiration]);

  const committed = place?.answers?.find((a) => a.ending && a.ending === ending);
  const response = answer ?? committed;
  const lines = place ? [...place.lines, ...(response?.lines ?? [])] : [];
  const line = lines[step];
  const last = step === lines.length - 1;
  const options = last && !response && !pending ? place?.answers : undefined;
  const commit = (
    a: Answer,
    chosenLines: DialogueLine[],
    outcome: { passed?: boolean; spentInspiration?: boolean },
  ) => {
    if (!place) return;
    if (a.ending) remember([readKey(place.id), "fim:" + a.ending]);
    onChoice(a, outcome);
    setNotes(approvalNotes(a.approval ?? {}));
    setAnswer({ ...a, lines: chosenLines });
    setPending(null);
    setStep(step + 1);
  };
  const pick = (a: Answer) => {
    if (a.check) {
      setPending({ answer: a, face: 20, rolling: true, spentInspiration: false });
    } else {
      commit(a, a.lines, {});
    }
  };
  const pendingMod = pending?.answer.check
    ? checkMod(pending.answer.check.skill)
    : 0;
  const pendingTotal = pending ? pending.face + pendingMod : 0;
  const pendingPassed = pending?.answer.check
    ? pending.face === 20 ||
      (pending.face !== 1 && pendingTotal >= pending.answer.check.dc)
    : false;
  const speaker =
    line?.name ??
    (line?.who === "miku"
      ? "Miku"
      : line?.who === "zack"
        ? playerName
        : line?.who === "boss"
          ? (node.enemyName ?? "Guardião")
          : "A Crônica");
  const open = (p: Place) => {
    if (locked(p)) return;
    setAnswer(undefined);
    setNotes([]);
    setPending(null);
    setStep(0);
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
            <p>{named(district.description, playerName)}</p>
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
              <p className={line.who === "narrador" ? "narrator-line" : undefined}>
                {named(line.text, playerName)}
              </p>
            </div>
            {notes.length > 0 && response && (
              <p className="approval-notes" role="status">
                {notes.join(" ")}
              </p>
            )}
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
                    onClick={() => pick(a)}
                  >
                    {a.tag && <span className="choice-tag">[{a.tag}]</span>}{" "}
                    {named(a.label, playerName)}
                    {a.check && (
                      <small className="choice-check">
                        Teste de {a.check.skill} · CD {a.check.dc} · teu bônus{" "}
                        {checkMod(a.check.skill) >= 0 ? "+" : ""}
                        {checkMod(a.check.skill)}
                      </small>
                    )}
                  </button>
                ))}
              </div>
            )}
            {pending?.answer.check && (
              <div className="dice-panel" role="status" aria-live="polite">
                <div
                  className={`d20${pending.rolling ? " d20-rolling" : ""}${
                    !pending.rolling && pending.face === 20
                      ? " d20-crit"
                      : !pending.rolling && pending.face === 1
                        ? " d20-fumble"
                        : ""
                  }`}
                  aria-label={`Dado de vinte faces: ${pending.face}`}
                >
                  {pending.face}
                </div>
                <div className="dice-text">
                  <b>
                    Teste de {pending.answer.check.skill} · CD{" "}
                    {pending.answer.check.dc}
                  </b>
                  {pending.rolling ? (
                    <span>O dado rola sobre a mesa...</span>
                  ) : (
                    <span>
                      {pending.face} {pendingMod >= 0 ? "+" : "−"}{" "}
                      {Math.abs(pendingMod)} = {pendingTotal} ·{" "}
                      {pending.face === 20
                        ? "Acerto crítico!"
                        : pending.face === 1
                          ? "Falha crítica..."
                          : pendingPassed
                            ? "Sucesso"
                            : "Falha"}
                    </span>
                  )}
                </div>
                {!pending.rolling && (
                  <div className="dice-actions">
                    {!pendingPassed &&
                      !pending.spentInspiration &&
                      inspiration > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setPending({
                              ...pending,
                              rolling: true,
                              spentInspiration: true,
                            })
                          }
                        >
                          Usar inspiração ({inspiration}) e rolar de novo
                        </button>
                      )}
                    <button
                      type="button"
                      className="gilded"
                      onClick={() =>
                        commit(
                          pending.answer,
                          pendingPassed
                            ? pending.answer.lines
                            : (pending.answer.failLines ?? pending.answer.lines),
                          {
                            passed: pendingPassed,
                            spentInspiration: pending.spentInspiration,
                          },
                        )
                      }
                    >
                      Continuar ▸
                    </button>
                  </div>
                )}
              </div>
            )}
            <footer>
              <button
                type="button"
                disabled={step === 0 || pending !== null}
                onClick={() => {
                  if (step === place.lines.length && !committed) {
                    setAnswer(undefined);
                    setNotes([]);
                  }
                  setStep(step - 1);
                }}
              >
                Anterior
              </button>
              <small>
                {step + 1} / {lines.length}
              </small>
              {!options && !pending && (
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
