import { OneScreen } from "@hatch/space-sdk/client";
import { RpgMode } from "./RpgMode";

// Chess of Baldurs é o jogo inteiro agora. O modo clássico saiu da tela
// (vai virar um standalone depois); a partida e o placar dele continuam
// guardados no banco, intocados, pra quando esse dia chegar.
export function App() {
  return (
    <OneScreen maxWidth="72rem" className="bg-[#070503] text-[#ecdfc2]">
      <RpgMode />
    </OneScreen>
  );
}
