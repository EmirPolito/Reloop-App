import { StyleSheet } from "react-native";

import { IconoPerfil } from "@/components/iconos/iconosApp";
import { IllustratedEmptyState } from "@/components/ui/EstadoVacioIlustrado";
import { Text } from "@/components/ui/Texto";
import { FilaConPolvo, FilaPersona, FilaTexto } from "./components/FilasBuscar";

/** Las recientes guardan textos buscados ("t:texto") y personas abiertas (su uid) */
export const PREFIJO_TEXTO = "t:";

/**
 * Sin nada escrito: las búsquedas recientes, cada una con su X que la vuelve polvo; sin
 * recientes, una recomendación de qué hacer aquí.
 */
export function RecientesBuscar({
  recientes,
  texto,
  gris,
  isDark,
  onBuscar,
  onEscribir,
  onQuitar,
}: {
  recientes: string[];
  texto: string;
  gris: string;
  isDark: boolean;
  onBuscar: (texto: string) => void;
  onEscribir: (uid: string, nombre: string) => void;
  onQuitar: (reciente: string) => void;
}) {
  if (recientes.length === 0) {
    return (
      <IllustratedEmptyState
        // El icono de usuario de la barra de navegación (Perfil), en el gris de los estados vacíos
        icon={
          <IconoPerfil size={80} color={isDark ? "#c3c3c3" : "#0000001f"} />
        }
        title="Encuentra a quién escribirle"
        message="Busca por nombre o @usuario para empezar una conversación."
        style={styles.vacio}
      />
    );
  }
  return (
    <>
      <Text style={[styles.seccion, { color: texto }]}>
        Búsquedas recientes
      </Text>
      {recientes.map((reciente) => (
        <FilaConPolvo key={reciente} onQuitar={() => onQuitar(reciente)}>
          {(quitarConPolvo) =>
            reciente.startsWith(PREFIJO_TEXTO) ? (
              <FilaTexto
                texto={reciente.slice(PREFIJO_TEXTO.length)}
                colorTexto={texto}
                gris={gris}
                isDark={isDark}
                onPress={onBuscar}
                onQuitar={quitarConPolvo}
              />
            ) : (
              <FilaPersona
                uid={reciente}
                texto={texto}
                gris={gris}
                onPress={onEscribir}
                onQuitar={quitarConPolvo}
              />
            )
          }
        </FilaConPolvo>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  seccion: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    marginLeft: 6,
    marginBottom: 8,
  },
  vacio: { paddingTop: 80 },
});
