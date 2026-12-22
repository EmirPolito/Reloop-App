import { BlurView } from "expo-blur";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { memo, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { CON_DESENFOQUE } from "@/components/ui/PildoraCristal";
import { AvatarVendedor } from "@/features/marketplace/components/AvatarVendedor";
import {
  allowsProductRating,
  formatProductPrice,
  formatPublicationTime,
} from "@/features/marketplace/logica/reglasPublicacion";
import type { Product } from "@/features/marketplace/logica/tipos";
import { coloresTarjetaVendedor } from "@/components/tema/coloresTarjetaVendedor";
import { usePerfilDe } from "@/features/perfil/hooks/usePerfilDe";
import { AppIcon } from "@/components/ui/IconoApp";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { PRODUCT_COLORS, PRODUCT_ICONS } from "@/constants/iconos";
import { Text } from "@/components/ui/Texto";
import { useMinutoActual } from "@/hooks/useMinutoActual";
import { optimizedImageUrl } from "@/lib/urlImagen";
import {
  IconoCorazon,
  IconoCorazonRelleno,
  IconoEstrella,
} from "@/components/iconos/iconosPublicacion";

const COLOR_FAVORITO = "#FF1744";
/** Dorado de la estrella y del precio de las destacadas */
const COLOR_DORADO = "#FFC93C";
/** Esquinas de la tarjeta (también las usa la capa de selección de favoritos) */
export const RADIO_TARJETA = 24;
/** Las destacadas del inicio, un poco menos redondas */
export const RADIO_DESTACADA = 21;
/** Alto de la tarjeta respecto a su ancho: vertical, la foto ocupa toda la tarjeta */
const PROPORCION = 1.3;

/**
 * Velos de la foto: muchas paradas con una curva suave para que el oscuro se difumine sin
 * que se note dónde empieza (arriba, para la píldora del vendedor; abajo, para los textos).
 */
const VELO_ARRIBA = {
  colores: ["rgba(0,0,0,0.30)", "rgba(0,0,0,0.12)", "rgba(0,0,0,0)"],
  posiciones: [0, 0.5, 1],
} as const;
const VELO_ABAJO = {
  colores: [
    "rgba(0,0,0,0)",
    "rgba(0,0,0,0.12)",
    "rgba(0,0,0,0.34)",
    "rgba(0,0,0,0.62)",
    "rgba(0,0,0,0.8)",
  ],
  posiciones: [0, 0.25, 0.55, 0.8, 1],
} as const;

/** Sombra suave del texto blanco sobre la foto */
const SOMBRA_TEXTO = {
  textShadowColor: "rgba(0,0,0,0.35)",
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 4,
};

/**
 * Tarjeta de publicación: la foto ocupa toda la tarjeta; arriba, una píldora translúcida con
 * el vendedor y el favorito; abajo, sobre un velo oscuro, el nombre, el precio y la
 * calificación. En tarjetas angostas reduce tipografía y controles.
 */
export const TarjetaPublicacion = memo(function TarjetaPublicacion({
  item,
  cardWidth,
  favorite,
  onOpen,
  onOpenSeller,
  onToggleFavorite,
  acciones,
  sinEncabezado = false,
  alto,
  semibold = false,
  encabezadoGrande = false,
}: {
  item: Product;
  cardWidth: number;
  favorite: boolean;
  onOpen: (productId: string) => void;
  /** Recibe el uid de quien vende */
  onOpenSeller: (ownerId: string) => void;
  onToggleFavorite: (productId: string) => void;
  /** Si se pasa (el perfil propio), va abajo dentro de la foto en lugar del nombre, y el precio y la
   *  calificación suben a la píldora translúcida de arriba, en lugar del vendedor y el favorito */
  acciones?: ReactNode;
  /** Sin la píldora del vendedor: en el perfil de esa persona ya se sabe quién es */
  sinEncabezado?: boolean;
  /** Alto fijo de la tarjeta (el perfil las quiere todas del mismo alto, también la vacía) */
  alto?: number;
  /** Nombre, precio y vendedor en semibold en vez de bold (la búsqueda no usa negritas) */
  semibold?: boolean;
  /** La píldora de quien vende más alta y con su contenido más grande (las destacadas) */
  encabezadoGrande?: boolean;
}) {
  const { isDark } = useAppTheme();
  // Cada minuto: así "Hace 5 min" se mantiene al día
  const ahora = useMinutoActual();
  const perfil = usePerfilDe(item.ownerId);
  const imageUri = optimizedImageUrl(item.imageUri, cardWidth * 2);
  const conEstrella = allowsProductRating(item.category) && !!item.rating;
  const calificacion = (item.rating ?? 0).toFixed(1);
  const mostrarPrecioYRanking =
    item.category !== "cambio" &&
    item.category !== "donacion" &&
    item.category !== "mascota";
  const precio = formatProductPrice(item);
  const nombreUsuario = perfil?.name ?? item.seller;
  // Las destacadas son anchas pero conservan el contenido de una tarjeta compacta
  const compacta = encabezadoGrande || cardWidth < 260;

  // Las acciones del perfil propio van dentro de la foto, abajo: no suman alto
  const altoFoto = alto ?? Math.round(cardWidth * PROPORCION);
  const margen = compacta ? 6 : 8;
  // La píldora grande lleva el avatar, el nombre y la hora como en una tarjeta ancha
  const pildoraCompacta = compacta && !encabezadoGrande;
  const altoPildora = encabezadoGrande
    ? compacta
      ? 48
      : 54
    : compacta
      ? 42
      : 50;
  // En la píldora grande el avatar deja un poco más de aire arriba y abajo
  const radio = encabezadoGrande ? RADIO_DESTACADA : RADIO_TARJETA;
  const ladoAvatar = altoPildora - (encabezadoGrande ? 12 : 10);
  // En la píldora grande, el corazón un poco más grande
  const ladoCorazon = (compacta ? 17 : 20) + (encabezadoGrande ? 7 : 0);

  // El corazón da un brinco rápido: crece y vuelve, sin rebotar
  const escala = useSharedValue(1);
  const estiloCorazon = useAnimatedStyle(() => ({
    transform: [{ scale: escala.get() }],
  }));
  const alternarFavorito = () => {
    escala.set(
      withSequence(
        withTiming(1.3, { duration: 90 }),
        withTiming(1, { duration: 110 }),
      ),
    );
    onToggleFavorite(item.id);
  };

  const corazon = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        favorite ? "Quitar de favoritos" : "Agregar a favoritos"
      }
      accessibilityState={{ selected: favorite }}
      onPress={alternarFavorito}
      hitSlop={8}
      style={[
        estilos.corazon,
        { width: altoPildora - 4, height: altoPildora - 4 },
      ]}
    >
      <Animated.View style={estiloCorazon}>
        {favorite ? (
          <IconoCorazonRelleno size={ladoCorazon} color={COLOR_FAVORITO} />
        ) : (
          <IconoCorazon size={ladoCorazon} color="#FFFFFF" />
        )}
      </Animated.View>
    </Pressable>
  );

  const abrirPerfil = {
    accessibilityRole: "button",
    accessibilityLabel: `Ver perfil de ${nombreUsuario}`,
    onPress: () => onOpenSeller(item.ownerId),
  } as const;
  const avatar = (
    <AvatarVendedor
      ownerId={item.ownerId}
      fallbackName={nombreUsuario}
      size={ladoAvatar}
    />
  );
  const textosVendedor = (
    <View pointerEvents="none" style={estilos.usuario}>
      <Text
        numberOfLines={1}
        style={[
          pildoraCompacta
            ? estilos.nombreUsuarioCompacto
            : estilos.nombreUsuario,
          semibold && estilos.semibold,
          encabezadoGrande && estilos.nombreGrande,
        ]}
      >
        {nombreUsuario}
      </Text>
      <Text
        numberOfLines={1}
        style={[
          pildoraCompacta ? estilos.tiempoCompacto : estilos.tiempo,
          semibold && estilos.medium,
          encabezadoGrande && estilos.tiempoGrande,
        ]}
      >
        {formatPublicationTime(item.createdAt, ahora)}
        {item.ubicacion ? ` · ${item.ubicacion}` : ""}
      </Text>
    </View>
  );

  const estiloPrecio = [
    compacta ? estilos.precioCompacto : estilos.precio,
    semibold && estilos.semibold,
  ];
  const precioYCalificacion =
    mostrarPrecioYRanking && (precio || conEstrella) ? (
      <>
        <Text numberOfLines={1} style={estiloPrecio}>
          {precio && encabezadoGrande ? (
            <>
              Desde{" "}
              <Text style={[estiloPrecio, estilos.precioDorado]}>{precio}</Text>
            </>
          ) : (
            (precio ?? "")
          )}
        </Text>
        {conEstrella ? (
          <View
            accessible
            accessibilityLabel={`Calificación ${calificacion}`}
            style={estilos.calificacion}
          >
            <IconoEstrella size={compacta ? 14 : 17} color={COLOR_DORADO} />
            <Text style={compacta ? estilos.notaCompacta : estilos.nota}>
              {calificacion}
            </Text>
          </View>
        ) : null}
      </>
    ) : null;

  return (
    // Capa externa: la sombra (si recortara, iOS la cortaría); la interna recorta la foto
    <View
      style={[
        estilos.sombra,
        {
          borderRadius: radio,
          width: cardWidth,
          height: altoFoto,
          backgroundColor: isDark
            ? coloresTarjetaVendedor(true).fondo
            : "#FFFFFF",
        },
      ]}
    >
      <View style={[estilos.tarjeta, { borderRadius: radio }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Abrir ${item.name}`}
          onPress={() => onOpen(item.id)}
          style={{ height: altoFoto }}
        >
          <LinearGradient
            colors={PRODUCT_COLORS[item.category]}
            style={[StyleSheet.absoluteFill, estilos.centro]}
          >
            {imageUri ? null : (
              <AppIcon
                name={PRODUCT_ICONS[item.category]}
                size={compacta ? 34 : 44}
                color="#FFFFFF"
              />
            )}
          </LinearGradient>
          {imageUri ? (
            <Image
              source={{ uri: imageUri }}
              contentFit="cover"
              cachePolicy="memory-disk"
              transition={0}
              style={StyleSheet.absoluteFill}
            />
          ) : null}
          {/* La foto un poco más oscura en toda la tarjeta */}
          <View pointerEvents="none" style={estilos.oscurecer} />

          <LinearGradient
            pointerEvents="none"
            colors={VELO_ARRIBA.colores}
            locations={VELO_ARRIBA.posiciones}
            style={[estilos.veloArriba, { height: altoFoto * 0.32 }]}
          />
          <LinearGradient
            pointerEvents="none"
            colors={VELO_ABAJO.colores}
            locations={VELO_ABAJO.posiciones}
            style={[
              estilos.veloAbajo,
              { height: altoFoto * (acciones ? 0.36 : 0.56) },
            ]}
          />

          {acciones ? (
            // Perfil propio: arriba, la misma píldora translúcida y larga del inicio, con solo el
            // precio y la calificación (sin ninguno de los dos, no sale)
            precioYCalificacion ? (
              <View
                pointerEvents="none"
                style={[
                  estilos.pildora,
                  estilos.encabezadoPrecio,
                  {
                    top: margen,
                    left: margen,
                    right: margen,
                    height: altoPildora,
                    borderRadius: altoPildora / 2,
                  },
                ]}
              >
                {CON_DESENFOQUE ? (
                  <BlurView
                    intensity={28}
                    tint="dark"
                    style={StyleSheet.absoluteFill}
                  />
                ) : null}
                {precioYCalificacion}
              </View>
            ) : null
          ) : (
            <View
              style={[
                estilos.pie,
                {
                  paddingHorizontal: margen + 4,
                  paddingBottom: margen + 4,
                },
              ]}
            >
              <Text
                numberOfLines={1}
                style={[
                  compacta ? estilos.tituloCompacto : estilos.titulo,
                  semibold && estilos.semibold,
                ]}
              >
                {item.name}
              </Text>
              {precioYCalificacion ? (
                <View style={estilos.pieInferior}>{precioYCalificacion}</View>
              ) : null}
            </View>
          )}
        </Pressable>

        {/* Arriba: la píldora del vendedor con el favorito, o solo el favorito */}
        {sinEncabezado ? (
          acciones ? null : (
            <View
              style={[
                estilos.corazonSuelto,
                { top: margen, right: margen, borderRadius: altoPildora / 2 },
              ]}
            >
              {corazon}
            </View>
          )
        ) : (
          <View
            // En las destacadas solo responden el avatar (abre el perfil) y el corazón: lo demás
            // del encabezado deja pasar el toque a la foto y abre la publicación
            pointerEvents={encabezadoGrande ? "box-none" : "auto"}
            style={[
              estilos.pildora,
              {
                top: margen,
                left: margen,
                right: margen,
                height: altoPildora,
                borderRadius: altoPildora / 2,
              },
            ]}
          >
            {/* Cristal borroso; en Android (donde el desenfoque sale caro) solo el tinte */}
            {CON_DESENFOQUE ? (
              <BlurView
                pointerEvents="none"
                intensity={28}
                tint="dark"
                style={StyleSheet.absoluteFill}
              />
            ) : null}
            {encabezadoGrande ? (
              <View pointerEvents="box-none" style={estilos.vendedor}>
                <Pressable {...abrirPerfil} hitSlop={6}>
                  {avatar}
                </Pressable>
                {textosVendedor}
              </View>
            ) : (
              <Pressable {...abrirPerfil} hitSlop={4} style={estilos.vendedor}>
                {avatar}
                {textosVendedor}
              </Pressable>
            )}
            {acciones ? null : corazon}
          </View>
        )}

        {/* Fuera del botón de abrir (un botón no puede ir dentro de otro), pero sobre la foto */}
        {acciones ? (
          <View
            style={[
              estilos.acciones,
              { left: margen + 4, right: margen + 4, bottom: margen + 4 },
            ]}
          >
            {acciones}
          </View>
        ) : null}
      </View>
    </View>
  );
});

const estilos = StyleSheet.create({
  sombra: {
    shadowColor: "#000000",
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  tarjeta: { flex: 1, overflow: "hidden" },
  centro: { alignItems: "center", justifyContent: "center" },
  oscurecer: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.1)",
  },
  veloArriba: { position: "absolute", top: 0, left: 0, right: 0 },
  veloAbajo: { position: "absolute", bottom: 0, left: 0, right: 0 },

  // Píldora translúcida del vendedor (sin desenfoque: en una lista larga saldría caro)
  pildora: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 5,
    paddingRight: 2,
    overflow: "hidden",
    backgroundColor: CON_DESENFOQUE
      ? "rgba(255,255,255,0.14)"
      : "rgba(30,30,32,0.45)",
  },
  vendedor: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
  },
  usuario: { flex: 1, minWidth: 0, marginLeft: 6 },
  nombreUsuario: {
    fontFamily: "Inter_700Bold",
    fontSize: 13.5,
    color: "#FFFFFF",
    ...SOMBRA_TEXTO,
  },
  nombreUsuarioCompacto: {
    fontFamily: "Inter_700Bold",
    fontSize: 11.5,
    color: "#FFFFFF",
    ...SOMBRA_TEXTO,
  },
  tiempo: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    color: "rgba(255,255,255,0.88)",
    ...SOMBRA_TEXTO,
  },
  tiempoCompacto: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 9.5,
    color: "rgba(255,255,255,0.88)",
    ...SOMBRA_TEXTO,
  },
  corazon: { alignItems: "center", justifyContent: "center" },
  corazonSuelto: {
    position: "absolute",
    backgroundColor: "rgba(0,0,0,0.28)",
  },

  pie: { position: "absolute", left: 0, right: 0, bottom: 0 },
  acciones: { position: "absolute" },
  encabezadoPrecio: {
    justifyContent: "space-between",
    gap: 6,
    paddingLeft: 14,
    paddingRight: 14,
  },
  pieInferior: {
    marginTop: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  titulo: {
    fontFamily: "Inter_700Bold",
    fontSize: 21,
    letterSpacing: -0.4,
    color: "#FFFFFF",
    ...SOMBRA_TEXTO,
  },
  tituloCompacto: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    letterSpacing: -0.3,
    color: "#FFFFFF",
    ...SOMBRA_TEXTO,
  },
  precio: {
    flexShrink: 1,
    fontFamily: "Inter_700Bold",
    fontSize: 15,
    color: "#FFFFFF",
    ...SOMBRA_TEXTO,
  },
  precioCompacto: {
    flexShrink: 1,
    minWidth: 0,
    fontFamily: "Inter_700Bold",
    fontSize: 11.5,
    color: "#FFFFFF",
    ...SOMBRA_TEXTO,
  },
  precioDorado: { color: COLOR_DORADO },
  semibold: { fontFamily: "Inter_600SemiBold" },
  medium: { fontFamily: "Inter_500Medium" },
  // Píldora grande (las destacadas): nombre y hora un poco más chicos, la hora algo más abajo
  nombreGrande: { fontSize: 12.5 },
  tiempoGrande: { fontSize: 10.5, marginTop: 2 },
  calificacion: { flexDirection: "row", alignItems: "center", gap: 3 },
  nota: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: "#FFFFFF",
    ...SOMBRA_TEXTO,
  },
  notaCompacta: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11.5,
    color: "#FFFFFF",
    ...SOMBRA_TEXTO,
  },
});
