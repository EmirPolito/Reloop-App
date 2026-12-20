import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  FadeInDown,
  FadeInUp,
  ZoomIn,
  ZoomOut,
} from "react-native-reanimated";

import { PressableScale } from "@/components/PresionableEscala";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { estiloTarjetaCristal } from "@/components/ui/cristalSuave";
import { Text } from "@/components/ui/Texto";
import { EASE_OUT_CUBIC } from "@/constants/animaciones";
import { VisorImagenes } from "@/features/chats/components/VisorImagenes";
import type { ProductOption } from "@/features/marketplace/logica/tipos";
import { INTER } from "@/features/perfil/editar/editarTema";
import { optimizedImageUrl } from "@/lib/urlImagen";
import { coloresPedido } from "../logica/colores";
import { formatearDinero, MAX_POR_ITEM } from "../logica/formatoPedido";

/** Esquinas de la tarjeta */
const RADIO_FILA = 22;
/** Foto cuadrada a la izquierda: es el alto de la tarjeta, con sus mismas esquinas */
const LADO_FOTO = 90;
/** El aire entre la foto y la orilla de la tarjeta */
const MARGEN_FOTO = 3;
const SIN_FOTOS: string[] = [];
/** El número entra desde abajo al subir y desde arriba al bajar, corto y suave */
const SUBE = FadeInDown.duration(170).easing(EASE_OUT_CUBIC);
const BAJA = FadeInUp.duration(170).easing(EASE_OUT_CUBIC);
const APARECE = ZoomIn.duration(160).easing(EASE_OUT_CUBIC);
const DESAPARECE = ZoomOut.duration(120);

function tocar() {
  Haptics.selectionAsync().catch(() => undefined);
}

/** Un botón de quitar o agregar uno */
export function BotonCantidad({
  icono,
  etiqueta,
  disabled,
  onPress,
}: {
  icono: "remove" | "add";
  etiqueta: string;
  disabled: boolean;
  onPress: () => void;
}) {
  const { isDark } = useAppTheme();
  const c = coloresPedido(isDark);
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        tocar();
        onPress();
      }}
      scaleTo={0.84}
      hitSlop={8}
      style={[
        styles.cantidadBoton,
        // Gris sobre la tarjeta blanca: se distingue sin borde
        { backgroundColor: c.neutro, opacity: disabled ? 0.45 : 1 },
      ]}
    >
      <Ionicons name={icono} size={15} color={c.texto} />
    </PressableScale>
  );
}

/** La cantidad: el número nuevo rueda en la dirección del cambio */
export function Cantidad({ valor, nombre }: { valor: number; nombre: string }) {
  const { isDark } = useAppTheme();
  const c = coloresPedido(isDark);
  const [anterior, setAnterior] = useState(valor);
  const [subio, setSubio] = useState(true);
  if (valor !== anterior) {
    setSubio(valor > anterior);
    setAnterior(valor);
  }
  return (
    <View style={styles.numeroCaja}>
      <Animated.Text
        key={valor}
        entering={subio ? SUBE : BAJA}
        accessibilityLabel={`${valor} de ${nombre}`}
        style={[INTER.medium, styles.numero, { color: c.texto }]}
      >
        {valor}
      </Animated.Text>
    </View>
  );
}

/**
 * Los productos que se pueden pedir de una publicación de venta o comida: foto a la izquierda
 * (tocarla la abre en grande); el nombre (con una X para quitarlo) y su descripción corta;
 * abajo el precio y la cantidad, que no pasa de lo que tiene el vendedor (el "+" se apaga).
 */
export function ListaProductos({
  opciones,
  cantidades,
  maximo,
  onCambiar,
}: {
  opciones: readonly ProductOption[];
  cantidades: Readonly<Record<string, number>>;
  /** Cuántos se pueden pedir de cada uno como mucho (también si el vendedor tiene más) */
  maximo: number;
  onCambiar: (id: string, cantidad: number) => void;
}) {
  const { isDark } = useAppTheme();
  const c = coloresPedido(isDark);
  // La foto que se ve en grande (ninguna: el visor cerrado)
  const [enGrande, setEnGrande] = useState<string[]>(SIN_FOTOS);
  const seleccionTotal = Object.values(cantidades).reduce(
    (total, cantidad) => total + cantidad,
    0,
  );
  return (
    <View style={styles.lista}>
      {opciones.map((opcion) => {
        const cantidad = cantidades[opcion.id] ?? 0;
        const foto = optimizedImageUrl(opcion.imageUri, 240);
        // Lo que tiene el vendedor (las de antes no lo dicen: solo el máximo general)
        const tope =
          opcion.available === undefined
            ? Math.min(MAX_POR_ITEM, maximo)
            : opcion.available;
        const topeConExistencias = Math.min(
          tope,
          Math.max(0, maximo - seleccionTotal + cantidad),
        );
        return (
          <View
            key={opcion.id}
            // Blanca como la tarjeta de los chats
            style={[
              estiloTarjetaCristal(isDark),
              styles.fila,
              // Blanco pleno, como las demás tarjetas de la pantalla
              // Sin borde: la foto llega a la orilla, sin hueco alrededor
              { backgroundColor: c.tarjeta, borderWidth: 0 },
            ]}
          >
            <PressableScale
              accessibilityRole="imagebutton"
              accessibilityLabel={`Ver en grande la foto de ${opcion.name}`}
              disabled={!opcion.imageUri}
              onPress={() => opcion.imageUri && setEnGrande([opcion.imageUri])}
              scaleTo={0.94}
              style={[styles.foto, { backgroundColor: c.neutro }]}
            >
              {foto ? (
                <Image
                  source={{ uri: foto }}
                  contentFit="cover"
                  style={StyleSheet.absoluteFill}
                />
              ) : (
                <Ionicons name="image-outline" size={24} color={c.suave} />
              )}
            </PressableScale>
            <View style={styles.datos}>
              <View style={styles.arriba}>
                <View style={styles.textos}>
                  <Text
                    numberOfLines={1}
                    style={[INTER.medium, styles.nombre, { color: c.texto }]}
                  >
                    {opcion.name}
                  </Text>
                  {opcion.description ? (
                    <Text
                      numberOfLines={1}
                      style={[
                        INTER.regular,
                        styles.descripcion,
                        { color: c.suave },
                      ]}
                    >
                      {opcion.description}
                    </Text>
                  ) : null}
                </View>
                {cantidad > 0 ? (
                  <Animated.View
                    entering={APARECE}
                    exiting={DESAPARECE}
                    style={styles.quitar}
                  >
                    <PressableScale
                      accessibilityRole="button"
                      accessibilityLabel={`Quitar ${opcion.name}`}
                      onPress={() => {
                        tocar();
                        onCambiar(opcion.id, 0);
                      }}
                      scaleTo={0.84}
                      hitSlop={10}
                    >
                      <Ionicons name="close-circle" size={21} color={c.suave} />
                    </PressableScale>
                  </Animated.View>
                ) : null}
              </View>
              <View style={styles.abajo}>
                <Text style={[INTER.medium, styles.precio, { color: c.texto }]}>
                  {formatearDinero(opcion.price)}
                </Text>
                <View style={styles.cantidad}>
                  <BotonCantidad
                    icono="remove"
                    etiqueta={`Quitar uno de ${opcion.name}`}
                    disabled={cantidad === 0}
                    onPress={() => onCambiar(opcion.id, cantidad - 1)}
                  />
                  <Cantidad valor={cantidad} nombre={opcion.name} />
                  <BotonCantidad
                    icono="add"
                    etiqueta={`Agregar uno de ${opcion.name}`}
                    disabled={cantidad >= topeConExistencias}
                    onPress={() => onCambiar(opcion.id, cantidad + 1)}
                  />
                </View>
              </View>
            </View>
          </View>
        );
      })}
      <VisorImagenes
        images={enGrande}
        initialIndex={0}
        onClose={() => setEnGrande(SIN_FOTOS)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  lista: { gap: 12 },
  fila: {
    flexDirection: "row",
    gap: 12,
    height: LADO_FOTO,
    borderRadius: RADIO_FILA,
  },
  // Un poco más chica que la tarjeta: queda un margen fino alrededor, con esquinas a juego
  foto: {
    width: LADO_FOTO - MARGEN_FOTO * 2,
    height: LADO_FOTO - MARGEN_FOTO * 2,
    margin: MARGEN_FOTO,
    marginRight: 0,
    borderRadius: RADIO_FILA - MARGEN_FOTO,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  datos: {
    flex: 1,
    justifyContent: "space-between",
    // 6 (antes 8): compensa el título y los botones un poco más grandes sin crecer la tarjeta
    // Más aire arriba: el nombre baja un poco
    paddingTop: 14,
    paddingBottom: 7,
    paddingRight: 12,
  },
  arriba: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  textos: { flex: 1, gap: 2 },
  // La X de quitar, un poco más arriba que el nombre
  quitar: { marginTop: -3 },
  nombre: { fontSize: 15 },
  descripcion: { fontSize: 14, lineHeight: 18 },
  abajo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  precio: { fontSize: 16 },
  cantidad: { flexDirection: "row", alignItems: "center", gap: 6 },
  cantidadBoton: {
    width: 31,
    height: 31,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  numeroCaja: {
    width: 22,
    height: 21,
    overflow: "hidden",
    alignItems: "center",
  },
  numero: { fontSize: 15, lineHeight: 21, textAlign: "center" },
});
