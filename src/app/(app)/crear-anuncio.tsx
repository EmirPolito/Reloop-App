import { TabScene } from "@/components/EscenaModulo";
import { PantallaCrearAnuncio } from "@/features/anuncios/PantallaCrearAnuncio";

export default function CrearAnuncioRoute() {
  return (
    <TabScene efecto="modulo">
      <PantallaCrearAnuncio />
    </TabScene>
  );
}
