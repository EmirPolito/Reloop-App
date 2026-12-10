import { TabScene } from "@/components/EscenaModulo";
import { PantallaMapa } from "@/features/mapa/PantallaMapa";

export default function MapaRoute() {
  return (
    <TabScene efecto="modulo">
      <PantallaMapa />
    </TabScene>
  );
}
