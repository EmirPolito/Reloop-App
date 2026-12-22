import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { StyleSheet, View } from "react-native";

import { PressableScale } from "@/components/PresionableEscala";
import { useAvisos } from "@/features/avisos/logica/ProveedorAvisos";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text } from "@/components/ui/Texto";
import { showErrorAlert } from "@/utils/alertas";
import { textoParaCopiar, type TarjetaCompartida } from "./logica/formatoTarjeta";
import { CopiarIcon } from "./2-iconos";
import { TarjetaBancaria } from "./1-cara-tarjeta";

const ANCHO = 236;

/**
 * La tarjeta que alguien mandó al chat para recibir una transferencia: solo la tarjeta (sin la
 * funda), con la institución, la clave y el beneficiario, y "Copiar datos", que copia eso.
 */
export function TarjetaChat({
  tarjeta,
  hora,
  mia,
}: {
  tarjeta: TarjetaCompartida;
  hora: string;
  mia: boolean;
}) {
  const { isDark } = useAppTheme();
  const { mostrar } = useAvisos();
  const tinta = isDark ? "#F1F5F9" : "#101010";

  async function copiar() {
    try {
      await Clipboard.setStringAsync(textoParaCopiar(tarjeta));
    } catch (error) {
      showErrorAlert("No se pudieron copiar los datos", error);
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => undefined,
    );
    mostrar({
      tipo: "exito",
      titulo: "Datos copiados",
      descripcion: "Se copiaron el beneficiario, la institución y la CLABE.",
    });
  }

  return (
    <View
      className={`my-[5px] gap-[7px] ${mia ? "self-end" : "self-start"}`}
      style={{ width: ANCHO }}
    >
      <TarjetaBancaria
        institucion={tarjeta.institucion}
        clave={tarjeta.clave}
        beneficiario={tarjeta.beneficiario}
        color={tarjeta.color}
        ancho={ANCHO}
        claveVisible
      />
      <View className="flex-row items-center justify-between">
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Copiar el beneficiario, la institución y la CLABE"
          scaleTo={0.95}
          onPress={() => void copiar()}
          // Con estilos y no con clases: en iPhone las clases en este botón animado dejaban un
          // fondo oscuro con un borde marcado abajo
          style={[
            styles.copiar,
            { backgroundColor: isDark ? "#2A2B32" : "#F0F0F2" },
          ]}
        >
          <CopiarIcon size={15} color={tinta} />
          <Text
            className={`top-px text-[13px] font-medium ${
              isDark ? "text-[#F1F5F9]" : "text-[#101010]"
            }`}
          >
            Copiar datos
          </Text>
        </PressableScale>
        <Text className="top-px text-[11.5px] text-[#9CA3AF]">{hora}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  copiar: {
    height: 34,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: 17,
    overflow: "hidden",
  },
});
