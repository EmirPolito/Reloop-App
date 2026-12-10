import { BackArrowIcon } from "@/features/chats/components/IconosConversacion";
import { BotonRedondo, coloresMapa } from "./piezasMapa";

/** Flecha de regreso sobre el mapa o las pantallas del módulo */
export function BotonCircularAtras({
  onPress,
  isDark,
}: {
  onPress: () => void;
  isDark: boolean;
}) {
  return (
    <BotonRedondo etiqueta="Regresar" onPress={onPress} isDark={isDark}>
      <BackArrowIcon size={26} color={coloresMapa(isDark).texto} />
    </BotonRedondo>
  );
}
