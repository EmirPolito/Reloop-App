import { TabScene } from "@/components/EscenaModulo";
import { PantallaBuscarChats } from "@/features/chats/PantallaBuscarChats";

export default function BuscarChatsRoute() {
  return (
    <TabScene efecto="modulo">
      <PantallaBuscarChats />
    </TabScene>
  );
}
