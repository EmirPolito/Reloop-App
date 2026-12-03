import { useWindowDimensions } from "react-native";

import { CamaraCircular } from "@/features/perfil/editar/CamaraCircular";
import { HOST_SESION, SheetEditar } from "@/features/perfil/editar/SheetEditar";

/** Aire a cada lado del cuadro dentro de la card (que ya va separada 8 de la pantalla) */
const MARGEN_CUADRO = 18;
const LADO_MAXIMO = 380;
const RADIO_CUADRO = 28;

/**
 * Tomar una foto para el chat: la misma cámara que la foto de perfil, pero en un cuadro grande
 * con esquinas redondas (con la cámara trasera) que llena el ancho de la card.
 */
export function SheetCamara({
  visible,
  isDark,
  onClose,
  onTomada,
}: {
  visible: boolean;
  isDark: boolean;
  onClose: () => void;
  onTomada: (uri: string) => void;
}) {
  const { width } = useWindowDimensions();
  const lado = Math.min(width - 16 - MARGEN_CUADRO * 2, LADO_MAXIMO);

  return (
    <SheetEditar
      visible={visible}
      titulo="Tomar foto"
      isDark={isDark}
      onClose={onClose}
      hostName={HOST_SESION}
      // El cuadro de la cámara no arrastra el drawer: solo la línea de arriba
      permitirArrastrarContenido={false}
    >
      {/* Montada solo abierta: al cerrar se apaga la cámara */}
      {visible ? (
        <CamaraCircular
          isDark={isDark}
          marco={{ lado, radio: RADIO_CUADRO }}
          textoPermiso="Permite el acceso a la cámara para mandar una foto."
          onTomada={(foto) => onTomada(foto.uri)}
        />
      ) : null}
    </SheetEditar>
  );
}
