import { TabScene } from "@/components/EscenaModulo";
import { PantallaInicio } from "@/features/home/PantallaInicio";

export default function HomeRoute() {
  return (
    <TabScene>
      <PantallaInicio />
    </TabScene>
  );
}
