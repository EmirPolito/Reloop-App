import { Skeleton } from "heroui-native";
import { memo } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";

import { PRODUCT_GRID_GAP, MAX_CONTENT_WIDTH } from "@/constants/medidas";
import { coloresTarjetaVendedor } from "@/components/tema/coloresTarjetaVendedor";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import {
  ALTO_DESTACADA,
  ANCHO_DESTACADA,
  ESPACIO_DESTACADAS,
  MARGEN_LISTA,
} from "./6-filas";
import { RADIO_DESTACADA } from "./components/TarjetaPublicacion";
import {
  PROPORCION_ANUNCIO,
  RADIO_ANUNCIO,
} from "@/features/anuncios/components/TarjetaAnuncio";

/** Destacadas a la vista: la primera completa y la siguiente asomando */
const DESTACADAS = 2;
/** Filas de dos publicaciones */
const FILAS = 2;
/** La píldora de quien vende en una destacada (`encabezadoGrande`) y su margen */
const ALTO_PILDORA = 48;
const MARGEN_PILDORA = 6;

/** Una destacada: la foto en toda la tarjeta, la píldora de quien vende arriba y los textos abajo */
function DestacadaEsqueleto({
  ancho,
  alto,
  fondo,
}: {
  ancho: number;
  alto: number;
  fondo: string;
}) {
  return (
    <View
      style={[
        styles.destacada,
        { width: ancho, height: alto, backgroundColor: fondo },
      ]}
    >
      <View style={styles.pildora}>
        <Skeleton
          className="rounded-full"
          style={{
            width: ALTO_PILDORA - 12,
            height: ALTO_PILDORA - 12,
          }}
        />
        <Skeleton className="h-2.5 w-24 rounded-md" />
      </View>
      <View style={styles.pieDestacada}>
        <Skeleton className="h-3.5 w-3/5 rounded-md" />
        <Skeleton className="h-3 w-1/4 rounded-md" />
      </View>
    </View>
  );
}

/**
 * Una publicación de la cuadrícula: foto cuadrada con el lugar del corazón y, debajo, el nombre,
 * las estrellas y el precio
 */
function PublicacionEsqueleto({ ancho }: { ancho: number }) {
  return (
    <View style={{ width: ancho }}>
      <View>
        <Skeleton style={[styles.foto, { height: ancho }]} />
        <View style={styles.corazon} />
      </View>
      <View style={styles.textos}>
        <Skeleton className="h-3 w-3/4 rounded-md" />
        <Skeleton className="h-2.5 w-1/3 rounded-md" />
        <Skeleton className="h-3 w-2/5 rounded-md" />
      </View>
    </View>
  );
}

/** El icono y el título de una sección */
function TituloEsqueleto({ ancho }: { ancho: number }) {
  return (
    <View style={styles.titulo}>
      <Skeleton className="size-5 rounded-md" />
      <Skeleton className="h-3.5 rounded-md" style={{ width: ancho }} />
    </View>
  );
}

/**
 * Los anuncios mientras cargan: una tarjeta del mismo tamaño, con la píldora de quien anuncia, la
 * flecha y el título; así al llegar no empujan lo de abajo.
 */
export const EsqueletoAnuncios = memo(function EsqueletoAnuncios() {
  const { isDark } = useAppTheme();
  const { width } = useWindowDimensions();
  const ancho = Math.min(width, MAX_CONTENT_WIDTH) - MARGEN_LISTA * 2;
  const fondo = isDark ? coloresTarjetaVendedor(true).fondo : "#F2F2F4";
  return (
    <View
      accessibilityLabel="Cargando anuncios"
      accessibilityRole="progressbar"
      style={styles.zonaAnuncios}
    >
      <View
        style={[
          styles.anuncio,
          {
            width: ancho,
            height: Math.round(ancho * PROPORCION_ANUNCIO),
            backgroundColor: fondo,
          },
        ]}
      >
        <View style={styles.arribaAnuncio}>
          <View style={styles.autorAnuncio}>
            <Skeleton className="size-7 rounded-full" />
            <Skeleton className="h-2.5 w-20 rounded-md" />
          </View>
          <Skeleton className="rounded-full" style={styles.flechaAnuncio} />
        </View>
        <View style={styles.pieAnuncio}>
          <Skeleton className="h-4 w-1/2 rounded-md" />
          <Skeleton className="h-3 w-4/5 rounded-md" />
        </View>
      </View>
    </View>
  );
});

/**
 * Esqueleto del inicio mientras cargan las publicaciones (el `Skeleton` de HeroUI, con su
 * brillo), con la misma forma de lo que llega: el título y la fila de destacadas (la siguiente
 * asoma), el título de todas y las publicaciones de dos en dos, con las mismas medidas.
 */
export const EsqueletoInicio = memo(function EsqueletoInicio({
  cardWidth,
}: {
  cardWidth: number;
}) {
  const { isDark } = useAppTheme();
  const { width } = useWindowDimensions();
  const anchoPantalla = Math.min(width, MAX_CONTENT_WIDTH);
  const anchoDestacada = Math.round(anchoPantalla * ANCHO_DESTACADA);
  const altoDestacada = Math.round(anchoPantalla * ALTO_DESTACADA);
  const fondo = isDark ? coloresTarjetaVendedor(true).fondo : "#F2F2F4";
  return (
    <View
      accessibilityLabel="Cargando publicaciones"
      accessibilityRole="progressbar"
    >
      <TituloEsqueleto ancho={170} />
      <View style={styles.filaDestacadas}>
        {Array.from({ length: DESTACADAS }, (_, i) => (
          <DestacadaEsqueleto
            key={i}
            ancho={anchoDestacada}
            alto={altoDestacada}
            fondo={fondo}
          />
        ))}
      </View>
      <TituloEsqueleto ancho={160} />
      {Array.from({ length: FILAS }, (_, fila) => (
        <View key={fila} style={styles.fila}>
          <PublicacionEsqueleto ancho={cardWidth} />
          <PublicacionEsqueleto ancho={cardWidth} />
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  // Como la zona de `4-anuncios.tsx`
  zonaAnuncios: { paddingTop: 10, paddingBottom: 15 },
  anuncio: {
    borderRadius: RADIO_ANUNCIO,
    overflow: "hidden",
    justifyContent: "space-between",
  },
  arribaAnuncio: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    margin: 12,
  },
  autorAnuncio: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
    paddingLeft: 4,
    paddingRight: 12,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.5)",
  },
  // Del tamaño de la flecha de la tarjeta
  flechaAnuncio: { width: 38, height: 38 },
  pieAnuncio: { gap: 8, paddingHorizontal: 16, paddingBottom: 16 },
  // Como el encabezado de las secciones de `6-filas.tsx`
  titulo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginBottom: 14,
  },
  // Hasta la orilla derecha, como la fila que se desliza: la segunda queda cortada
  filaDestacadas: {
    flexDirection: "row",
    gap: ESPACIO_DESTACADAS,
    marginRight: -MARGEN_LISTA,
    marginBottom: 28 + 8,
    overflow: "hidden",
  },
  destacada: {
    borderRadius: RADIO_DESTACADA,
    overflow: "hidden",
    justifyContent: "space-between",
  },
  pildora: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    margin: MARGEN_PILDORA,
    height: ALTO_PILDORA,
    paddingLeft: 6,
    paddingRight: 14,
    borderRadius: ALTO_PILDORA / 2,
    backgroundColor: "rgba(255,255,255,0.5)",
  },
  pieDestacada: { gap: 8, padding: 14 },
  fila: {
    flexDirection: "row",
    gap: PRODUCT_GRID_GAP,
    marginBottom: 14,
  },
  // Como la foto de `TarjetaDestacada` de la búsqueda
  foto: { width: "100%", borderRadius: 16 },
  corazon: {
    position: "absolute",
    right: 8,
    bottom: 8,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.55)",
  },
  textos: { paddingTop: 10, paddingHorizontal: 2, gap: 7 },
});
