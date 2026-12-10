import { useLocalSearchParams } from "expo-router";

import { TabScene } from "@/components/EscenaModulo";
import { DetailScreen } from "@/features/marketplace/PantallaDetallePublicacion";

export default function ProductRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <TabScene efecto="modulo">
      <DetailScreen productId={id} />
    </TabScene>
  );
}
