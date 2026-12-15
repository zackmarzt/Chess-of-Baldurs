import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { api } from "./api";

// O retrato do jogador: ele envia a própria foto e o Muse pinta o rosto
// dele rigorosamente no guideline DO REI (coroa dourada com rubis,
// armadura negra e dourada, manto roxo, espada — igual à carta do rei).
// A foto original não fica guardada — só a pintura vira imagem de perfil.

const BONE = "#ecdfc2";
const DIM = "#b7a37e";
const GOLD = "#d9a441";
const BLOOD = "#b91c2e";
const LINE = "#453218";
const PANEL = "#171008";
const GLOW = "#57e6a3";

/** Reduz a foto no aparelho (máx. 1024px, JPEG) antes de enviar pra pintura. */
async function photoToJpegBase64(file: File): Promise<string> {
  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    bitmap = null;
  }
  const source: CanvasImageSource = bitmap ?? (await loadImage(file));
  const width = "width" in source ? Number(source.width) : 0;
  const height = "height" in source ? Number(source.height) : 0;
  if (!width || !height) throw new Error("foto ilegível");
  const scale = Math.min(1, 1024 / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("sem canvas");
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  bitmap?.close();
  const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
  const base64 = dataUrl.split(",")[1];
  if (!base64) throw new Error("foto ilegível");
  return base64;
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("foto ilegível"));
    };
    img.src = url;
  });
}

export function PortraitPanel({
  playerName,
  portraitUrl,
  onPortrait,
  onRemoved,
}: {
  playerName: string;
  portraitUrl: string | null;
  onPortrait: (key: string, url: string) => void;
  onRemoved: () => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmRemove, setConfirmRemove] = useState(false);

  const paint = useMutation({
    mutationFn: async (file: File) => {
      const dataBase64 = await photoToJpegBase64(file);
      return api.createPortrait({ dataBase64, mimeType: "image/jpeg" });
    },
    onSuccess: (result) => {
      if (result.ok && result.portraitKey && result.portraitUrl) {
        onPortrait(result.portraitKey, result.portraitUrl);
        setPreview(null);
        setError("");
        setNotice(result.message);
      } else {
        setError(result.message);
      }
    },
    onError: () =>
      setError("A pintura não saiu dessa vez. Confere a conexão e tenta de novo, rei."),
  });

  const remove = useMutation({
    mutationFn: () => api.removePortrait({}),
    onSuccess: () => {
      onRemoved();
      setConfirmRemove(false);
      setNotice("Retrato retirado da parede. O Rei Andarilho volta a te representar.");
      setError("");
    },
    onError: () => setError("Não consegui retirar o retrato agora. Tenta de novo."),
  });

  const pickPhoto = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Isso não é uma foto, rei. Escolhe uma imagem do teu rosto.");
      return;
    }
    setError("");
    setNotice("");
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old.url);
      return { file, url: URL.createObjectURL(file) };
    });
  };

  const painting = paint.isPending;

  return (
    <section
      aria-label="Teu retrato na crônica"
      className="rounded-2xl border p-4"
      style={{ borderColor: LINE, background: PANEL }}
    >
      <h4 className="font-fantasy text-lg font-bold" style={{ color: BONE }}>
        🕯 Teu retrato na crônica
      </h4>
      <p className="mt-0.5 text-sm leading-relaxed" style={{ color: DIM }}>
        Envia uma foto tua, {playerName}, e o Muse pinta teu rosto seguindo
        rigorosamente o guideline do rei: coroa dourada com rubis, armadura
        negra e dourada, manto roxo e espada — igual à carta do rei, nada de
        foto de documento. A pintura vira tua imagem de perfil. A foto
        original não fica guardada: só o retrato.
      </p>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="Escolher uma foto tua para virar retrato"
        onChange={(e) => {
          pickPhoto(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {preview ? (
        <div className="mt-3 flex items-start gap-3">
          <div className="relative shrink-0 overflow-hidden rounded-lg" style={{ border: `2px solid ${GOLD}` }}>
            <img
              src={preview.url}
              alt="A foto que você escolheu para virar retrato"
              className="h-28 w-24 object-cover object-top"
              style={painting ? { filter: "sepia(0.7) brightness(0.75)" } : undefined}
            />
            {painting && <div className="candle-flicker absolute inset-0" aria-hidden="true" />}
          </div>
          <div className="min-w-0 flex-1">
            {painting ? (
              <p role="status" className="text-sm leading-relaxed" style={{ color: BONE }}>
                A Rainha está pintando teu retrato à luz de velas
                <span aria-hidden="true">
                  <span className="thinking-dot inline-block">.</span>
                  <span className="thinking-dot inline-block" style={{ animationDelay: "0.15s" }}>.</span>
                  <span className="thinking-dot inline-block" style={{ animationDelay: "0.3s" }}>.</span>
                </span>
                <span className="mt-1 block" style={{ color: DIM }}>
                  Pode levar um minuto. Não fecha a cabana.
                </span>
              </p>
            ) : (
              <>
                <p className="text-sm" style={{ color: BONE }}>
                  É essa foto, rei? Rosto de frente e bem visível rende a melhor pintura.
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => paint.mutate(preview.file)}
                    className="font-fantasy rounded-lg px-3.5 py-2 font-black text-white"
                    style={{ background: `linear-gradient(135deg, ${BLOOD}, #7f1d1d)` }}
                  >
                    🖌 Pintar meu retrato
                  </button>
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="rounded-lg border px-3 py-2 text-sm font-semibold"
                    style={{ borderColor: GOLD, color: BONE }}
                  >
                    Trocar a foto
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreview(null)}
                    className="px-1 py-2 text-sm underline"
                    style={{ color: DIM }}
                  >
                    Cancelar
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      ) : portraitUrl ? (
        <div className="mt-3 flex items-start gap-3">
          <img
            src={portraitUrl}
            alt={`Retrato pintado de ${playerName}, o Rei Andarilho`}
            className="h-28 w-24 shrink-0 rounded-lg object-cover object-top"
            style={{ border: `2px solid ${GOLD}` }}
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm leading-relaxed" style={{ color: BONE }}>
              Esse é teu rosto na crônica, {playerName}. Ele aparece aqui, na
              carta do rei e onde o reino te reconhece. Ficou com cara de
              preso? Refaz com outra foto — a pintura agora segue o guideline
              do rei, com coroa e armadura.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="rounded-lg border px-3 py-2 text-sm font-semibold"
                style={{ borderColor: GOLD, color: BONE }}
              >
                Refazer com outra foto
              </button>
              <a
                href={portraitUrl}
                download="meu-retrato-chess-of-baldurs.jpg"
                className="rounded-lg border px-3 py-2 text-sm font-semibold"
                style={{ borderColor: LINE, color: GLOW }}
              >
                Baixar o retrato
              </a>
              {confirmRemove ? (
                <button
                  type="button"
                  disabled={remove.isPending}
                  onClick={() => remove.mutate()}
                  className="rounded-lg px-3 py-2 text-sm font-bold text-white disabled:opacity-50"
                  style={{ background: BLOOD }}
                >
                  {remove.isPending ? "Retirando…" : "Confirmar: retirar da parede"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmRemove(true)}
                  className="px-1 py-2 text-sm underline"
                  style={{ color: DIM }}
                >
                  Remover retrato
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="font-fantasy mt-3 rounded-lg px-4 py-2.5 font-black text-white"
          style={{ background: `linear-gradient(135deg, ${BLOOD}, #7f1d1d)` }}
        >
          📷 Enviar minha foto
        </button>
      )}

      {notice && !error && (
        <p role="status" className="mt-2.5 text-sm" style={{ color: GLOW }}>
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2.5 text-sm" style={{ color: "#fda4af" }}>
          {error}
        </p>
      )}
    </section>
  );
}
