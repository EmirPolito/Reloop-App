import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { useEffect, useState, type ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { PressableScale } from "@/components/PresionableEscala";
import { anchoTarjetaChat } from "@/features/chats/logica/anchoMensaje";
import { useProduct } from "@/features/marketplace/hooks/usePublicacionesPorId";
import { useNavegacion } from "@/features/navigation/hooks/useNavegacion";
import { INTER } from "@/features/perfil/editar/editarTema";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text } from "@/components/ui/Texto";
import { optimizedImageUrl } from "@/lib/urlImagen";
import { coloresPedido } from "../logica/colores";
import {
  formatearDinero,
  nombreMetodo,
  type EstadoPedido,
  type Pedido,
} from "../logica/formatoPedido";
import { IconoPalomita, IconoTache, IconoTicket } from "./IconosPedido";
import { MonedaIcon, TarjetaPagoIcon } from "./IconosPago";

/** Lo más ancho que se pone el ticket en pantallas grandes */
const ANCHO_MAX = 320;
const VERDE = "#16A34A";
const ROJO = "#DC2626";
const LADO_BOTON = 32;

const SUBTITULO: Record<EstadoPedido | "pendiente", string> = {
  pendiente: "Pendiente de respuesta",
  aceptado: "Pedido aceptado",
  rechazado: "Pedido rechazado",
};

/** Al presionar baja rápido y firme; al soltar regresa con un pequeño rebote */
const RESORTE_DENTRO = { damping: 20, stiffness: 520, mass: 0.5 };
const RESORTE_FUERA = { damping: 10, stiffness: 300, mass: 0.6 };
/** Lo que aparece al cambiar de estado (botones a pastilla, Aceptado y Rechazado) */
const ENTRADA_ESTADO = ZoomIn.springify().damping(13).stiffness(240).mass(0.6);

/**
 * Botón del cabezal: se encoge con resorte en el hilo de UI y da un toque háptico al tocarlo,
 * sin esperar a que se guarde la respuesta.
 */
function BotonResorte({
  children,
  onPress,
  disabled,
  accessibilityLabel,
  escala = 0.84,
  style,
}: {
  children: ReactNode;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel: string;
  escala?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const s = useSharedValue(1);
  const estilo = useAnimatedStyle(() => ({ transform: [{ scale: s.get() }] }));
  return (
    <Pressable
      accessibilityRole={disabled ? "text" : "button"}
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      hitSlop={6}
      onPressIn={() => {
        s.set(withSpring(escala, RESORTE_DENTRO));
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
          () => undefined,
        );
      }}
      onPressOut={() => s.set(withSpring(1, RESORTE_FUERA))}
      onPress={onPress}
    >
      <Animated.View style={[style, estilo]}>{children}</Animated.View>
    </Pressable>
  );
}

function LineaPunteada({ color }: { color: string }) {
  return (
    <View style={styles.punteada}>
      <View style={[styles.punteadaBorde, { borderColor: color }]} />
    </View>
  );
}

/** Borde inferior ondulado tipo ticket recortado */
function BordeOndulado({
  ancho,
  fill,
  borde,
}: {
  ancho: number;
  fill: string;
  borde: string;
}) {
  const ondas = 11;
  const paso = ancho / ondas;
  const alto = 10;

  let d = `M ${ancho} 0 L ${ancho} 2.5 `;
  for (let i = ondas; i > 0; i--) {
    const x2 = (i - 1) * paso;
    const xm = x2 + paso / 2;
    d += `Q ${xm} ${alto}, ${x2} 2.5 `;
  }
  // Sin cerrar: la orilla de arriba, pegada al papel, no lleva contorno
  d += "L 0 0";

  return (
    <Svg width={ancho} height={alto} style={styles.onduladoSvg}>
      <Path d={d} fill={fill} stroke={borde} strokeWidth={1} />
    </Svg>
  );
}

/**
 * El pedido en el chat, como ticket que sale de una impresora. El cabezal dice si está
 * pendiente, aceptado o rechazado. Al vendedor (`onResponder`) le da ✕ y ✓ para responder y,
 * ya respondido, la pastilla con ⇆ para cambiar de opinión; el comprador solo ve el estado.
 */
export function PedidoChat({
  pedido,
  hora,
  mia,
  onVerFotos,
  onResponder,
}: {
  pedido: Pedido;
  hora: string;
  mia: boolean;
  /** Abre en grande las fotos de los artículos, empezando por la tocada */
  onVerFotos: (fotos: string[], indice: number) => void;
  /** Solo para el vendedor: acepta o rechaza */
  onResponder?: (estado: EstadoPedido) => Promise<void>;
}) {
  const { isDark } = useAppTheme();
  const c = coloresPedido(isDark);
  const { width } = useWindowDimensions();
  const efectivo = pedido.metodo === "efectivo";
  const { product } = useProduct(pedido.productoId);
  const { openProduct } = useNavegacion();
  const [respondiendo, setRespondiendo] = useState(false);

  const estado = pedido.estado ?? "pendiente";
  const rechazado = estado === "rechazado";
  const puedeResponder = !mia && onResponder !== undefined;
  const ancho = Math.min(anchoTarjetaChat(width), ANCHO_MAX);
  const anchoPapel = ancho - 22;

  const nota = pedido.nota.trim();
  // La foto de cada producto, si la publicación la tiene
  const fotoDe = (nombre: string) =>
    product?.options.find((opcion) => opcion.name === nombre)?.imageUri ?? null;
  const fotos = pedido.items.flatMap((item) => fotoDe(item.nombre) ?? []);
  const conFotos = fotos.length > 0;

  const colorPapel = isDark ? "#1E1E22" : "#FFFFFF";
  const colorMuesca = isDark ? "#0D0D0F" : "#FFFFFF";
  // Cabezal: negro en claro, blanco en oscuro
  const cabezal = isDark
    ? { fondo: "#FFFFFF", borde: "#E5E7EB", texto: "#111827", suave: "#6B7280" }
    : {
        fondo: "#141416",
        borde: "#27272A",
        texto: "#F4F4F5",
        suave: "#A1A1AA",
      };

  // Lo que cambia de estado se anima; al abrir el chat, los tickets salen quietos
  const [estadoVisto, setEstadoVisto] = useState(estado);
  const [animar, setAnimar] = useState(false);
  if (estado !== estadoVisto) {
    setEstadoVisto(estado);
    setAnimar(true);
  }
  const entrada = animar ? ENTRADA_ESTADO : undefined;

  // Rechazado, el papel se apaga poco a poco
  const brillo = useSharedValue(rechazado ? 0.5 : 1);
  useEffect(() => {
    brillo.set(withTiming(rechazado ? 0.5 : 1, { duration: 280 }));
  }, [rechazado, brillo]);
  const estiloPapel = useAnimatedStyle(() => ({ opacity: brillo.get() }));

  // El cambio se ve al instante (Firestore lo muestra antes de confirmarlo); mientras se
  // guarda, no se aceptan más toques
  function responder(nuevo: EstadoPedido) {
    if (!onResponder || respondiendo) return;
    setRespondiendo(true);
    Haptics.notificationAsync(
      nuevo === "aceptado"
        ? Haptics.NotificationFeedbackType.Success
        : Haptics.NotificationFeedbackType.Warning,
    ).catch(() => undefined);
    onResponder(nuevo).finally(() => setRespondiendo(false));
  }

  return (
    <View
      style={[
        styles.contenedor,
        { width: ancho, alignSelf: mia ? "flex-end" : "flex-start" },
      ]}
    >
      {/* 1. CABEZAL: ticket, "Pedido", su estado y, a la derecha, responder o la pastilla */}
      <View
        style={[
          styles.impresora,
          {
            width: ancho - 12,
            backgroundColor: cabezal.fondo,
            borderColor: cabezal.borde,
            shadowOpacity: isDark ? 0.1 : 0.14,
          },
        ]}
      >
        <View style={styles.impresoraTop}>
          <View style={styles.impresoraIzq}>
            <IconoTicket size={22} color={cabezal.texto} />
            <View style={styles.impresoraTextos}>
              <Text
                style={[
                  INTER.semibold,
                  styles.impresoraTitulo,
                  { color: cabezal.texto },
                ]}
              >
                Pedido
              </Text>
              <Animated.View
                key={estado}
                entering={animar ? FadeIn.duration(220) : undefined}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    INTER.regular,
                    styles.impresoraSubtitulo,
                    { color: cabezal.suave },
                  ]}
                >
                  {SUBTITULO[estado]}
                </Text>
              </Animated.View>
            </View>
          </View>

          {estado === "pendiente" ? (
            puedeResponder ? (
              <Animated.View entering={entrada} style={styles.botones}>
                <BotonResorte
                  accessibilityLabel="Rechazar pedido"
                  disabled={respondiendo}
                  onPress={() => responder("rechazado")}
                >
                  <IconoTache size={LADO_BOTON} color={ROJO} />
                </BotonResorte>
                <BotonResorte
                  accessibilityLabel="Aceptar pedido"
                  disabled={respondiendo}
                  onPress={() => responder("aceptado")}
                >
                  <IconoPalomita size={LADO_BOTON} color={VERDE} />
                </BotonResorte>
              </Animated.View>
            ) : null
          ) : (
            // Con key: al cambiar de estado la pastilla entra de nuevo, con su resorte
            <Animated.View key={estado} entering={entrada}>
              <BotonResorte
                accessibilityLabel={
                  puedeResponder
                    ? `${estado === "aceptado" ? "Aceptado" : "Rechazado"}, tocar para cambiar`
                    : estado === "aceptado"
                      ? "Aceptado"
                      : "Rechazado"
                }
                disabled={!puedeResponder || respondiendo}
                escala={0.92}
                onPress={() =>
                  responder(estado === "aceptado" ? "rechazado" : "aceptado")
                }
                style={[
                  styles.pastilla,
                  { backgroundColor: rechazado ? ROJO : VERDE },
                ]}
              >
                <Text style={[INTER.semibold, styles.pastillaTexto]}>
                  {estado === "aceptado" ? "Aceptado" : "Rechazado"}
                </Text>
                {puedeResponder ? (
                  <Ionicons name="swap-horizontal" size={14} color="#FFFFFF" />
                ) : null}
              </BotonResorte>
            </Animated.View>
          )}
        </View>

        {/* Ranura por donde sale el ticket */}
        <View
          style={[
            styles.ranura,
            isDark
              ? { backgroundColor: "#E5E7EB", borderColor: "#D1D5DB" }
              : { backgroundColor: "#232328", borderColor: "#2E2E34" },
          ]}
        />
      </View>

      {/* 2. CUERPO DEL TICKET (PAPEL); rechazado, se apaga */}
      <View
        style={[
          styles.papel,
          {
            width: anchoPapel,
            backgroundColor: colorPapel,
            borderColor: c.borde,
          },
        ]}
      >
        <Animated.View style={[styles.contenido, estiloPapel]}>
          {/* Foto y nombre de la publicación: al tocarlos se abre */}
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={`Ver publicación ${pedido.producto}`}
            onPress={() => openProduct(pedido.productoId)}
            scaleTo={0.97}
            style={styles.cabeceraProducto}
          >
            <View style={[styles.fotoCuadrada, { backgroundColor: c.neutro }]}>
              {product?.imageUri ? (
                <Image
                  source={{ uri: product.imageUri }}
                  contentFit="cover"
                  transition={200}
                  style={StyleSheet.absoluteFill}
                />
              ) : (
                <Ionicons name="storefront-outline" size={22} color={c.suave} />
              )}
            </View>
            <Text
              numberOfLines={2}
              style={[INTER.bold, styles.nombreProducto, { color: c.texto }]}
            >
              {pedido.producto}
            </Text>
          </PressableScale>

          <LineaPunteada color={c.linea} />

          {/* Hora y pago, con las muescas a los lados */}
          <View style={styles.metaBloque}>
            <View
              pointerEvents="none"
              style={[
                styles.muesca,
                styles.muescaIzq,
                { backgroundColor: colorMuesca, borderColor: c.borde },
              ]}
            />
            <View
              pointerEvents="none"
              style={[
                styles.muesca,
                styles.muescaDer,
                { backgroundColor: colorMuesca, borderColor: c.borde },
              ]}
            />

            <View style={styles.fila}>
              <Text
                style={[INTER.semibold, styles.etiqueta, { color: c.suave }]}
              >
                HORA
              </Text>
              <Text
                style={[
                  INTER.semibold,
                  styles.metaValor,
                  styles.tabular,
                  { color: c.texto },
                ]}
              >
                {hora}
              </Text>
            </View>

            <View style={styles.fila}>
              <Text
                style={[INTER.semibold, styles.etiqueta, { color: c.suave }]}
              >
                PAGO
              </Text>
              <View style={styles.pagoValor}>
                {efectivo ? (
                  <MonedaIcon size={17} />
                ) : (
                  <TarjetaPagoIcon size={15} />
                )}
                <Text
                  style={[INTER.semibold, styles.metaValor, { color: c.texto }]}
                >
                  {nombreMetodo(pedido.metodo)}
                </Text>
              </View>
            </View>
          </View>

          <LineaPunteada color={c.linea} />

          {/* Artículos */}
          <View style={styles.fila}>
            <Text style={[INTER.semibold, styles.etiqueta, { color: c.suave }]}>
              ARTÍCULO
            </Text>
            <Text style={[INTER.semibold, styles.etiqueta, { color: c.suave }]}>
              IMPORTE
            </Text>
          </View>

          <View style={styles.itemsLista}>
            {pedido.items.map((item) => {
              const foto = fotoDe(item.nombre);
              return (
                <View key={item.nombre} style={styles.itemFila}>
                  {conFotos ? (
                    // Al tocarla se abre en grande
                    <Pressable
                      accessibilityRole={foto ? "imagebutton" : undefined}
                      accessibilityLabel={
                        foto ? `Ver foto de ${item.nombre}` : undefined
                      }
                      disabled={!foto}
                      hitSlop={6}
                      onPress={() =>
                        foto && onVerFotos(fotos, fotos.indexOf(foto))
                      }
                      style={[styles.itemFoto, { backgroundColor: c.neutro }]}
                    >
                      {foto ? (
                        <Image
                          source={{ uri: optimizedImageUrl(foto, 96) ?? foto }}
                          contentFit="cover"
                          style={StyleSheet.absoluteFill}
                        />
                      ) : null}
                    </Pressable>
                  ) : null}
                  <Text
                    style={[
                      INTER.semibold,
                      styles.itemCantidad,
                      styles.tabular,
                      { color: c.suave },
                    ]}
                  >
                    {item.cantidad}×
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={[
                      INTER.medium,
                      styles.itemNombre,
                      { color: c.texto },
                    ]}
                  >
                    {item.nombre}
                  </Text>
                  <Text
                    style={[
                      INTER.semibold,
                      styles.itemPrecio,
                      styles.tabular,
                      { color: c.texto },
                    ]}
                  >
                    {formatearDinero(item.precio * item.cantidad)}
                  </Text>
                </View>
              );
            })}
          </View>

          <LineaPunteada color={c.linea} />

          <View style={styles.fila}>
            <Text style={[INTER.bold, styles.totalLabel, { color: c.texto }]}>
              TOTAL
            </Text>
            <Text
              style={[
                INTER.bold,
                styles.totalMonto,
                styles.tabular,
                { color: c.texto },
              ]}
            >
              {formatearDinero(pedido.total)}
            </Text>
          </View>

          {/* Dónde va a estar el comprador (lo escribe en el drawer): ahí va el vendedor */}
          {nota ? (
            <>
              <LineaPunteada color={c.linea} />
              <View style={styles.seccion}>
                <Text
                  style={[INTER.semibold, styles.etiqueta, { color: c.suave }]}
                >
                  UBICACIÓN DE ENTREGA
                </Text>
                <Text
                  style={[
                    INTER.regular,
                    styles.seccionTexto,
                    { color: c.texto },
                  ]}
                >
                  {nota}
                </Text>
              </View>
            </>
          ) : null}

          {/* Al vendedor, si le pagan por transferencia */}
          {!mia && !efectivo && !rechazado ? (
            <Text
              style={[INTER.regular, styles.avisoTexto, { color: c.suave }]}
            >
              Paga por transferencia · Envía tu tarjeta desde la billetera de
              arriba.
            </Text>
          ) : null}
        </Animated.View>
      </View>

      {/* 3. BORDE INFERIOR ONDULADO DEL TICKET */}
      <BordeOndulado ancho={anchoPapel} fill={colorPapel} borde={c.borde} />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    alignItems: "center",
    marginVertical: 8,
  },
  // Cabezal con contraste invertido según el tema
  impresora: {
    borderRadius: 18,
    borderWidth: 1,
    paddingLeft: 14,
    paddingRight: 10,
    paddingTop: 8,
    paddingBottom: 4,
    gap: 7,
    zIndex: 2,
    shadowColor: "#000000",
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  impresoraTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    minHeight: LADO_BOTON,
  },
  impresoraIzq: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flexShrink: 1,
  },
  impresoraTextos: { flexShrink: 1, gap: 1 },
  impresoraTitulo: { fontSize: 14.5 },
  impresoraSubtitulo: { fontSize: 11.5 },
  botones: { flexDirection: "row", alignItems: "center", gap: 6 },
  pastilla: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 30,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
  pastillaTexto: { color: "#FFFFFF", fontSize: 12.5 },
  ranura: {
    height: 3,
    borderRadius: 2,
    borderWidth: 1,
  },
  // Papel del ticket que sale debajo de la ranura
  papel: {
    marginTop: -5,
    paddingTop: 16,
    paddingHorizontal: 14,
    paddingBottom: 14,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    zIndex: 1,
  },
  contenido: { gap: 11 },
  cabeceraProducto: {
    alignItems: "center",
    gap: 8,
  },
  fotoCuadrada: {
    width: 56,
    height: 56,
    borderRadius: 14,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  nombreProducto: {
    fontSize: 15.5,
    lineHeight: 20,
    textAlign: "center",
  },
  punteada: {
    height: 1,
    overflow: "hidden",
  },
  punteadaBorde: {
    height: 4,
    borderWidth: 1,
    borderStyle: "dashed",
  },
  metaBloque: {
    position: "relative",
    gap: 8,
    paddingVertical: 1,
  },
  muesca: {
    position: "absolute",
    top: "50%",
    marginTop: -7,
    width: 8,
    height: 14,
    borderWidth: 1,
  },
  // Medio círculo hacia adentro, sobre la orilla del papel: afuera no asoma nada
  muescaIzq: {
    left: -15,
    borderLeftWidth: 0,
    borderTopRightRadius: 7,
    borderBottomRightRadius: 7,
  },
  muescaDer: {
    right: -15,
    borderRightWidth: 0,
    borderTopLeftRadius: 7,
    borderBottomLeftRadius: 7,
  },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  etiqueta: {
    fontSize: 10.5,
    letterSpacing: 0.7,
  },
  metaValor: {
    fontSize: 13,
  },
  pagoValor: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  itemsLista: {
    gap: 9,
  },
  itemFila: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  itemFoto: {
    width: 24,
    height: 24,
    borderRadius: 6,
    overflow: "hidden",
  },
  itemCantidad: { fontSize: 12.5 },
  itemNombre: {
    flex: 1,
    fontSize: 13,
    lineHeight: 17,
  },
  itemPrecio: {
    fontSize: 13,
  },
  tabular: {
    fontVariant: ["tabular-nums"],
  },
  totalLabel: {
    fontSize: 12.5,
    letterSpacing: 0.7,
  },
  totalMonto: {
    fontSize: 21,
    letterSpacing: -0.4,
  },
  seccion: { gap: 4 },
  seccionTexto: {
    fontSize: 13,
    lineHeight: 18,
  },
  avisoTexto: {
    fontSize: 11,
    lineHeight: 15.5,
    textAlign: "center",
  },
  onduladoSvg: {
    marginTop: -1,
  },
});
