import { TabScene } from "@/components/TabScene";
import { PantallaMapa } from "@/features/mapa/PantallaMapa";

export default function MapaRoute() {
  return (
    <TabScene efecto="modulo">
      <PantallaMapa />
    </TabScene>
  );
}
