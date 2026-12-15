// Artes pintadas dos distritos e dos personagens das crônicas.
// Mesmo estilo do resto do jogo: óleo sombrio, luz de vela, sem texto.
// (Substituíram os desenhos vetoriais chapados que vieram do ramo Astra.)
import acampamentoImg from "./assets/cidade-acampamento.webp";
import corvoImg from "./assets/cidade-corvo.webp";
import cinzavaleImg from "./assets/cidade-cinzavale.webp";
import forjasImg from "./assets/cidade-forjas.webp";
import corteNegraImg from "./assets/cidade-corte-negra.webp";
import campoImg from "./assets/campo-batalha.webp";
import tavernaImg from "./assets/interior-taverna.webp";
import arquivoImg from "./assets/interior-arquivo.webp";
import temploImg from "./assets/interior-templo.webp";
import brunaImg from "./assets/npc-bruna.webp";
import liaImg from "./assets/npc-lia.webp";
import ivoImg from "./assets/npc-ivo.webp";
import talImg from "./assets/npc-tal.webp";
import madreImg from "./assets/npc-madre.webp";
import orinImg from "./assets/npc-orin.webp";
import salImg from "./assets/npc-sal.webp";

const DISTRICT_ART: Record<string, string> = {
  inicio: acampamentoImg,
  corvo: corvoImg,
  cidade: cinzavaleImg,
  ferreiro: forjasImg,
  "corte-negra": corteNegraImg,
};

const PEOPLE_ART: Record<string, string> = {
  Bruna: brunaImg,
  Lia: liaImg,
  Ivo: ivoImg,
  Tal: talImg,
  Madre: madreImg,
  Orin: orinImg,
  Sal: salImg,
};

/** Panorama do distrito (cidade/campamento) atrás dos pinos de exploração. */
export function Skyline({ area }: { area: string }) {
  return (
    <img
      className="skyline"
      src={DISTRICT_ART[area] ?? campoImg}
      alt=""
      draggable={false}
    />
  );
}

/** Retrato pintado de quem está falando; quem não tem arte própria usa `src`. */
export function Portrait({ name, src }: { name: string; src: string }) {
  const key = name.split(/[ ,]/)[0] ?? "";
  return (
    <img
      className="vn-portrait"
      src={PEOPLE_ART[key] ?? src}
      alt=""
      draggable={false}
    />
  );
}

/** Cenário da conversa: interior do sublocal, ou o panorama do distrito. */
export function Backdrop({ area, place }: { area: string; place: string }) {
  const interior =
    place === "taverna" || place === "cozinha" || place === "dados"
      ? tavernaImg
      : place === "arquivo" || place === "guilda" || place === "correio"
        ? arquivoImg
        : place === "templo" ||
            place === "vitrais" ||
            place === "torre" ||
            place === "espelhos"
          ? temploImg
          : place === "oficina" || place === "sopro"
            ? forjasImg
            : undefined;
  if (!interior) return <Skyline area={area} />;
  return <img className="skyline" src={interior} alt="" draggable={false} />;
}
