import { useLocalSearchParams } from "expo-router";

import { TabScene } from "@/components/EscenaModulo";
import { PantallaConversacion } from "@/features/chats/conversacion/PantallaConversacion";

export default function ChatRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <TabScene efecto="modulo">
      <PantallaConversacion chatId={id} />
    </TabScene>
  );
}
