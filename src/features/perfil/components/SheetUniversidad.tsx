import { Ionicons } from "@expo/vector-icons";
import { useBottomSheetAwareHandlers } from "heroui-native";
import { useState } from "react";
import { Keyboard, StyleSheet, View } from "react-native";

import { PressableSuave } from "@/components/PresionableSuave";
import { UNIVERSIDADES } from "@/features/marketplace/logica/universidades";
import { Text, TextInput } from "@/components/ui/Texto";
import { PALETA } from "../drawer/temaDrawer";
import { HOST_SESION, SheetEditar } from "../editar/SheetEditar";
import { ListaAjustes } from "./FilaAjuste";

const AZUL_ELEGIDA = "#1c77ff";
/** Ancho máximo de los drawers de ajustes (universidad, cambiar correo y contraseña) */
export const ANCHO_SHEET_AJUSTES = 420;

/** Sin acentos ni mayúsculas: "veracruzána" encuentra "Veracruzana" */
function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * Drawer para cambiar de universidad (desde los ajustes del perfil): las universidades sueltas
 * sobre el drawer (sin tarjeta), separadas por una línea como las opciones del perfil. Elegir una cambia las
 * publicaciones del inicio a las de esa universidad y cierra el drawer. Arriba, un buscador
 * (con el fondo del botón de cerrar) filtra por siglas o nombre.
 */
export function SheetUniversidad({
  visible,
  universidad,
  isDark,
  onElegir,
  onClose,
}: {
  visible: boolean;
  /** Id de la universidad elegida */
  universidad: string;
  isDark: boolean;
  onElegir: (id: string) => void;
  onClose: () => void;
}) {
  const colorTexto = isDark ? "#F1F5F9" : "#101010";
  const colorSuave = isDark ? "#C4C7CC" : "#7A7D88";
  const [busqueda, setBusqueda] = useState("");
  const termino = normalizar(busqueda);
  const visibles = termino
    ? UNIVERSIDADES.filter(
        (u) =>
          normalizar(u.sigla).includes(termino) ||
          normalizar(u.nombre).includes(termino),
      )
    : UNIVERSIDADES;
  // Al cerrar se limpia: la próxima vez se ven todas
  const cerrar = () => {
    setBusqueda("");
    onClose();
  };

  return (
    <SheetEditar
      visible={visible}
      titulo="Universidad"
      isDark={isDark}
      onClose={cerrar}
      hostName={HOST_SESION}
      anchoMaximo={ANCHO_SHEET_AJUSTES}
    >
      <View
        // Tocar cualquier parte que no sea el buscador o una universidad baja el teclado
        onStartShouldSetResponder={() => true}
        onResponderRelease={() => Keyboard.dismiss()}
        style={styles.cuerpo}
      >
        <BuscadorUniversidad
          valor={busqueda}
          onCambiar={setBusqueda}
          isDark={isDark}
          colorTexto={colorTexto}
          colorSuave={colorSuave}
        />
        {visibles.length === 0 ? (
          <Text style={[styles.sinResultados, { color: colorSuave }]}>
            No encontramos esa universidad
          </Text>
        ) : null}
        <ListaAjustes isDark={isDark}>
          {visibles.map((u) => {
            const elegida = u.id === universidad;
            return (
              <PressableSuave
                key={u.id}
                accessibilityRole="button"
                accessibilityState={{ selected: elegida }}
                accessibilityLabel={`${u.sigla}, ${u.nombre}`}
                onPress={() => {
                  onElegir(u.id);
                  cerrar();
                }}
                style={styles.fila}
              >
                <View
                  style={[
                    styles.iniciales,
                    {
                      backgroundColor: elegida
                        ? AZUL_ELEGIDA
                        : isDark
                          ? "rgba(255,255,255,0.12)"
                          : "#EDEDF0",
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.inicialesTexto,
                      { color: elegida ? "#FFFFFF" : colorTexto },
                    ]}
                  >
                    {u.sigla.slice(0, 3)}
                  </Text>
                </View>
                <View style={styles.textos}>
                  <Text
                    numberOfLines={1}
                    style={[styles.nombre, { color: colorTexto }]}
                  >
                    {u.sigla}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.descripcion, { color: colorSuave }]}
                  >
                    {u.nombre}
                  </Text>
                </View>
                {elegida ? (
                  <Ionicons name="checkmark" size={20} color={AZUL_ELEGIDA} />
                ) : null}
              </PressableSuave>
            );
          })}
        </ListaAjustes>
      </View>
    </SheetEditar>
  );
}

/**
 * El buscador va en su propio componente, dibujado dentro del drawer: así le avisa al tocarlo y
 * el drawer sube sobre el teclado (desde fuera del drawer el aviso no llega y se quedaba
 * tapado). Al cerrar el teclado el drawer vuelve a su lugar.
 */
function BuscadorUniversidad({
  valor,
  onCambiar,
  isDark,
  colorTexto,
  colorSuave,
}: {
  valor: string;
  onCambiar: (texto: string) => void;
  isDark: boolean;
  colorTexto: string;
  colorSuave: string;
}) {
  const teclado = useBottomSheetAwareHandlers();
  return (
    <View
      style={[
        styles.buscador,
        { backgroundColor: PALETA[isDark ? "oscuro" : "claro"].cerrarFondo },
      ]}
    >
      <Ionicons name="search" size={17} color={colorSuave} />
      <TextInput
        accessibilityLabel="Buscar universidad"
        value={valor}
        onChangeText={onCambiar}
        placeholder="Buscar universidad"
        placeholderTextColor={colorSuave}
        autoCorrect={false}
        returnKeyType="search"
        selectionColor={AZUL_ELEGIDA}
        {...teclado}
        style={[styles.buscadorTexto, { color: colorTexto }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Metidas: más margen a los lados, las opciones y sus líneas no llegan a la orilla
  cuerpo: { paddingHorizontal: 26, paddingTop: 4, paddingBottom: 16 },
  buscador: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    marginBottom: 6,
  },
  buscadorTexto: {
    flex: 1,
    height: "100%",
    paddingVertical: 0,
    fontFamily: "Inter_400Regular",
    fontSize: 14.5,
  },
  sinResultados: {
    fontFamily: "Inter_400Regular",
    fontSize: 13.5,
    textAlign: "center",
    paddingVertical: 18,
  },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    // Un poco de aire entre opciones, sin volver a lo extendido de antes
    minHeight: 58,
    // Sin tarjeta: el contenido alineado con las líneas
    paddingHorizontal: 2,
  },
  iniciales: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  inicialesTexto: { fontFamily: "Inter_600SemiBold", fontSize: 11 },
  textos: { flex: 1, minWidth: 0, gap: 1 },
  nombre: { fontFamily: "Inter_500Medium", fontSize: 15 },
  descripcion: { fontFamily: "Inter_400Regular", fontSize: 12.5 },
});
