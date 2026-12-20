import { TabScene } from "@/components/EscenaModulo";
import { PantallaBuscarChats } from "@/features/chats/buscar/PantallaBuscarChats";

export default function BuscarChatsRoute() {
  return (
    <TabScene efecto="modulo">
      <PantallaBuscarChats />
    </TabScene>
  );
}
