import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useState } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";

import { PressableScale } from "@/components/PresionableEscala";
import { UserAvatar } from "@/components/ui/AvatarUsuario";
import { EstrellasCompactas } from "@/features/busqueda/components/TarjetaDestacada";
import { BackArrowIcon } from "@/features/chats/components/IconosConversacion";
import { allowsProductRating, productBadgeLabel } from "@/features/marketplace/logica/reglasPublicacion";
import type { Product } from "@/features/marketplace/logica/tipos";
import { BotonCantidad, Cantidad } from "@/features/pedidos/components/ListaProductos";
import { formatearDinero, MAX_POR_ITEM } from "@/features/pedidos/logica/formatoPedido";
import type { DatosPerfil } from "@/features/perfil/logica/temasPerfil";
import { Text } from "@/components/ui/Texto";
import { optimizedImageUrl } from "@/lib/urlImagen";
import { distanciaCorta, formatearDuracion } from "../logica/geometria";
import { IconoMapa } from "../IconoMapa";
import { idOpcion } from "../logica/reglasMapa";
import type { Ruta } from "../logica/ruta";
import type { PersonaMapa } from "../logica/tiposVista";
import { IconoCategoria, IconoTiempo } from "./iconosTarjeta";
import { BotonAccion, COLOR_DATO, coloresMapa, Dato, NombreConInsignia, TarjetaMapa } from "./piezasMapa";

type Colores = ReturnType<typeof coloresMapa>;

/** Algo que se puede pedir: la publicación entera o una de sus opciones */
interface Pedible {
  id: string;
  nombre: string;
  foto: string | null;
  precio: number;
  /** Cuántos tiene el vendedor */
  tope: number;
}

/** Una cosa pedida y cuántas */
export interface LineaPedido {
  productId: string;
  nombre: string;
  cantidad: number;
}

type Cantidades = Readonly<Record<string, number>>;
type AlCambiar = (id: string, cantidad: number) => void;

/** Las fotos miden y se separan igual que en la tarjeta grande de publicaciones del inicio */
const PROPORCION_FOTO = 0.32;
const SEPARACION_FOTOS = 24;

function pediblesDe(producto: Product): Pedible[] {
  // Lo donado no se cobra
  const precioDe = (precio: number) => (producto.category === "donacion" ? 0 : precio);
  if (producto.options.length === 0) {
    return [{ id: producto.id, nombre: producto.name, foto: producto.imageUri, precio: precioDe(producto.price), tope: producto.availableQuantity }];
  }
  return producto.options.map((opcion) => ({
    id: idOpcion(producto.id, opcion.id),
    nombre: opcion.name,
    foto: opcion.imageUri ?? producto.imageUri,
    precio: precioDe(opcion.price),
    tope: opcion.available ?? producto.availableQuantity,
  }));
}

/** Cuántas piezas van de una publicación, contando todas sus opciones */
function piezasDe(producto: Product, cantidades: Cantidades): number {
  return pediblesDe(producto).reduce((suma, p) => suma + (cantidades[p.id] ?? 0), 0);
}

/**
 * Tarjeta flotante de alguien en el mapa: quién es, todo lo que ofrece (se elige cuántos de cada
 * cosa), a qué distancia está y el botón para pedirle la compra.
 */
export function TarjetaVendedor({
  persona,
  perfil,
  premium,
  ruta,
  hayPosicionPropia,
  productos,
  isDark,
  enviando,
  onCerrar,
  onVerPerfil,
  onEnviar,
  onPreguntar,
}: {
  persona: PersonaMapa;
  perfil: DatosPerfil | null;
  premium: boolean;
  ruta: Ruta | null;
  hayPosicionPropia: boolean;
  /** `null` mientras llegan */
  productos: Product[] | null;
  isDark: boolean;
  enviando: boolean;
  onCerrar: () => void;
  onVerPerfil: () => void;
  /** Le pide la compra de lo elegido */
  onEnviar: (lineas: LineaPedido[]) => void;
  /** Abre el chat para preguntar por algo */
  onPreguntar: (producto: Product) => void;
}) {
  const colores = coloresMapa(isDark);
  const [cantidades, setCantidades] = useState<Cantidades>({});
  const cambiar: AlCambiar = (id, cantidad) => setCantidades((actual) => ({ ...actual, [id]: cantidad }));

  // La publicación que se ve a fondo; si solo hay una y sin opciones, es esa
  const [vista, setVista] = useState<string | null>(null);
  const unica = productos?.length === 1 && productos[0].options.length === 0 ? productos[0] : null;
  const detalle = unica ?? productos?.find((p) => p.id === vista) ?? null;
  const puedeRegresar = detalle !== null && !unica;

  const elegidos = (productos ?? []).flatMap((producto) =>
    pediblesDe(producto)
      .map((pedible) => ({ ...pedible, productId: producto.id, cantidad: cantidades[pedible.id] ?? 0 }))
      .filter((linea) => linea.cantidad > 0),
  );
  const piezas = elegidos.reduce((suma, linea) => suma + linea.cantidad, 0);
  const total = elegidos.reduce((suma, linea) => suma + linea.precio * linea.cantidad, 0);
  const textoPiezas = piezas > 0 ? ` ${piezas}` : "";
  const textoTotal = total > 0 ? ` · ${formatearDinero(total).replace(/\.00$/, "")}` : "";

  return (
    <TarjetaMapa isDark={isDark}>
      <View style={estilos.cabecera}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={`Ver el perfil de ${persona.nombre}`}
          onPress={onVerPerfil}
          scaleTo={0.98}
          style={estilos.quien}
        >
          <UserAvatar photo={persona.foto} orb={persona.orbe} name={persona.nombre} size={42} />
          <View style={estilos.textos}>
            <NombreConInsignia nombre={persona.nombre} premium={premium} isDark={isDark} />
            <Text numberOfLines={1} style={[estilos.sub, { color: colores.suave }]}>
              {perfil?.username ? `@${perfil.username}` : "Disponible en el campus"}
            </Text>
          </View>
        </PressableScale>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={puedeRegresar ? "Regresar" : "Cerrar"}
          disabled={enviando}
          onPress={puedeRegresar ? () => setVista(null) : onCerrar}
          hitSlop={8}
          style={[estilos.cerrar, { backgroundColor: colores.dato }]}
        >
          {puedeRegresar ? (
            <BackArrowIcon size={22} color={colores.texto} />
          ) : (
            <Ionicons name="close" size={18} color={colores.texto} />
          )}
        </PressableScale>
      </View>

      {detalle ? (
        <Detalle producto={detalle} cantidades={cantidades} isDark={isDark} onCambiar={cambiar} />
      ) : (
        <Carrusel
          productos={productos}
          cantidades={cantidades}
          isDark={isDark}
          colores={colores}
          onCambiar={cambiar}
          onVer={setVista}
        />
      )}

      {puedeRegresar ? null : (
        <View style={estilos.datos}>
          <Dato
            icono={IconoTiempo}
            color={COLOR_DATO.tiempo}
            valor={ruta ? formatearDuracion(ruta.segundos) : hayPosicionPropia ? "…" : "—"}
            etiqueta="A pie"
            isDark={isDark}
          />
          <Dato
            icono={IconoMapa}
            color={COLOR_DATO.distancia}
            tamano={21}
            valor={ruta ? distanciaCorta(ruta.metros) : "—"}
            etiqueta={hayPosicionPropia ? "Distancia" : "Sin ubicación"}
            isDark={isDark}
          />
          <Dato
            icono={IconoCategoria}
            color={colores.texto}
            valor={productos ? String(productos.length) : "…"}
            etiqueta={productos?.length === 1 ? "Publicación" : "Publicaciones"}
            isDark={isDark}
          />
        </View>
      )}

      <View style={estilos.pie}>
        {detalle ? (
          <BotonAccion texto="Preguntar" variante="suave" isDark={isDark} onPress={() => onPreguntar(detalle)} />
        ) : null}
        <BotonAccion
          texto={`${detalle ? "Comprar" : "Quiero comprar"}${textoPiezas}${textoTotal}`}
          isDark={isDark}
          cargando={enviando}
          deshabilitado={piezas === 0}
          onPress={() => onEnviar(elegidos)}
        />
      </View>
    </TarjetaMapa>
  );
}

/** − cantidad +, igual que al hacer un pedido */
function Contador({
  pedible,
  producto,
  cantidades,
  onCambiar,
}: {
  pedible: Pedible;
  producto: Product;
  cantidades: Cantidades;
  onCambiar: AlCambiar;
}) {
  const cantidad = cantidades[pedible.id] ?? 0;
  // Ni más de lo que hay de esta opción ni, entre todas, de lo que hay de la publicación
  const libres = producto.availableQuantity - piezasDe(producto, cantidades);
  return (
    <View style={estilos.contador}>
      <BotonCantidad
        icono="remove"
        etiqueta={`Quitar uno de ${pedible.nombre}`}
        disabled={cantidad === 0}
        onPress={() => onCambiar(pedible.id, cantidad - 1)}
      />
      <Cantidad valor={cantidad} nombre={pedible.nombre} />
      <BotonCantidad
        icono="add"
        etiqueta={`Agregar uno de ${pedible.nombre}`}
        disabled={libres <= 0 || cantidad >= Math.min(pedible.tope, MAX_POR_ITEM)}
        onPress={() => onCambiar(pedible.id, cantidad + 1)}
      />
    </View>
  );
}

/** Una publicación a fondo: foto, precio, descripción y cuántos se quieren de cada opción */
function Detalle({
  producto,
  cantidades,
  isDark,
  onCambiar,
}: {
  producto: Product;
  cantidades: Cantidades;
  isDark: boolean;
  onCambiar: AlCambiar;
}) {
  const colores = coloresMapa(isDark);
  const pedibles = pediblesDe(producto);
  const conOpciones = producto.options.length > 0;
  return (
    <>
      <View style={[estilos.fotoDetalle, conOpciones && estilos.fotoBaja]}>
        {producto.imageUri ? (
          <Image
            source={{ uri: optimizedImageUrl(producto.imageUri, 700) ?? producto.imageUri }}
            contentFit="cover"
            transition={150}
            cachePolicy="memory-disk"
            style={StyleSheet.absoluteFill}
          />
        ) : null}
      </View>
      <View style={estilos.tituloDetalle}>
        <View style={estilos.textos}>
          <Text numberOfLines={2} style={[estilos.nombreDetalle, { color: colores.texto }]}>
            {producto.name}
          </Text>
          <Text style={[estilos.precioDetalle, { color: colores.texto }]}>{productBadgeLabel(producto)}</Text>
        </View>
        {conOpciones ? null : (
          <Contador pedible={pedibles[0]} producto={producto} cantidades={cantidades} onCambiar={onCambiar} />
        )}
      </View>
      <ScrollView style={estilos.descripcion} showsVerticalScrollIndicator={false}>
        <Text style={[estilos.descripcionTexto, { color: colores.suave }]}>
          {producto.description || "Sin descripción. Pregunta lo que quieras saber."}
        </Text>
      </ScrollView>
      {conOpciones ? (
        <ScrollView style={estilos.opciones} showsVerticalScrollIndicator={false}>
          {pedibles.map((pedible) => (
            <View key={pedible.id} style={estilos.opcion}>
              <View style={estilos.fotoOpcion}>
                {pedible.foto ? (
                  <Image
                    source={{ uri: optimizedImageUrl(pedible.foto, 140) ?? pedible.foto }}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                    style={StyleSheet.absoluteFill}
                  />
                ) : null}
              </View>
              <View style={estilos.textos}>
                <Text numberOfLines={1} style={[estilos.nombreFoto, { color: colores.texto }]}>
                  {pedible.nombre}
                </Text>
                {pedible.precio > 0 ? (
                  <Text style={[estilos.sub, { color: colores.suave }]}>{formatearDinero(pedible.precio)}</Text>
                ) : null}
              </View>
              <Contador pedible={pedible} producto={producto} cantidades={cantidades} onCambiar={onCambiar} />
            </View>
          ))}
        </ScrollView>
      ) : null}
    </>
  );
}

/**
 * Todo lo que ofrece, con cada opción por separado: la foto (abre el detalle), su nombre y precio,
 * y cuántos se quieren.
 */
function Carrusel({
  productos,
  cantidades,
  isDark,
  colores,
  onCambiar,
  onVer,
}: {
  productos: Product[] | null;
  cantidades: Cantidades;
  isDark: boolean;
  colores: Colores;
  onCambiar: AlCambiar;
  onVer: (id: string) => void;
}) {
  const { width } = useWindowDimensions();
  const lado = Math.round((Math.min(width, 760) - 56) * PROPORCION_FOTO);

  if (!productos) return <View style={[estilos.cargando, { height: lado + 96, backgroundColor: colores.relleno }]} />;
  if (productos.length === 0) {
    return <Text style={[estilos.vacio, { color: colores.suave }]}>Sin publicaciones por ahora</Text>;
  }

  return (
    <ScrollView
      horizontal
      snapToInterval={lado + SEPARACION_FOTOS}
      decelerationRate="fast"
      showsHorizontalScrollIndicator={false}
      style={estilos.tira}
      contentContainerStyle={estilos.tiraContenido}
    >
      {productos.flatMap((producto) =>
        pediblesDe(producto).map((pedible) => {
          const esOpcion = producto.options.length > 0;
          const precio = esOpcion && pedible.precio > 0 ? `${formatearDinero(pedible.precio)} MXN` : productBadgeLabel(producto);
          return (
            <View key={pedible.id} style={[estilos.publicacion, { width: lado }]}>
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={`Ver ${pedible.nombre}, ${precio}`}
                onPress={() => onVer(producto.id)}
                scaleTo={0.97}
              >
                <View style={[estilos.foto, { width: lado, height: lado }]}>
                  {pedible.foto ? (
                    <Image
                      source={{ uri: optimizedImageUrl(pedible.foto, lado * 2) ?? pedible.foto }}
                      contentFit="cover"
                      transition={150}
                      cachePolicy="memory-disk"
                      style={StyleSheet.absoluteFill}
                    />
                  ) : null}
                </View>
                <View style={estilos.textosFoto}>
                  <Text numberOfLines={1} style={[estilos.nombreFoto, { color: colores.texto }]}>
                    {pedible.nombre}
                  </Text>
                  {esOpcion ? (
                    <Text numberOfLines={1} style={[estilos.sub, { color: colores.suave }]}>
                      {producto.name}
                    </Text>
                  ) : allowsProductRating(producto.category) ? (
                    <EstrellasCompactas
                      valor={producto.rating ?? 0}
                      resenas={producto.reviewCount}
                      apagada={isDark ? "#4A4A4A" : "#D4D4D4"}
                      suave={colores.suave}
                      tamano={11.5}
                    />
                  ) : null}
                  <Text numberOfLines={1} style={[estilos.precioFoto, { color: colores.texto }]}>
                    {precio}
                  </Text>
                </View>
              </PressableScale>
              <Contador pedible={pedible} producto={producto} cantidades={cantidades} onCambiar={onCambiar} />
            </View>
          );
        }),
      )}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  cabecera: { flexDirection: "row", alignItems: "center", gap: 12 },
  quien: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  textos: { flex: 1, gap: 2 },
  sub: { fontFamily: "Inter_400Regular", fontSize: 12 },
  cerrar: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  cargando: { borderRadius: 23, marginTop: 18 },
  vacio: { fontFamily: "Inter_400Regular", fontSize: 12.5, marginTop: 18 },
  // La tira llega hasta los bordes de la tarjeta
  tira: { marginTop: 18, marginHorizontal: -20, flexGrow: 0 },
  tiraContenido: { gap: SEPARACION_FOTOS, paddingHorizontal: 20 },
  // Los contadores quedan a la misma altura aunque falten las estrellas
  publicacion: { justifyContent: "space-between", gap: 8 },
  foto: { borderRadius: 23, overflow: "hidden", backgroundColor: "rgba(120,120,128,0.2)" },
  textosFoto: { paddingTop: 7, paddingHorizontal: 2, gap: 1 },
  nombreFoto: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  precioFoto: { fontFamily: "Inter_500Medium", fontSize: 12.5, marginTop: 1 },
  contador: { flexDirection: "row", alignItems: "center", gap: 6 },
  fotoDetalle: { height: 170, borderRadius: 23, overflow: "hidden", marginTop: 18, backgroundColor: "rgba(120,120,128,0.2)" },
  fotoBaja: { height: 120 },
  tituloDetalle: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 14 },
  nombreDetalle: { fontFamily: "Inter_600SemiBold", fontSize: 15, letterSpacing: -0.3 },
  precioDetalle: { fontFamily: "Inter_500Medium", fontSize: 13 },
  descripcion: { maxHeight: 96, flexGrow: 0, marginTop: 6 },
  descripcionTexto: { fontFamily: "Inter_400Regular", fontSize: 12.5, lineHeight: 18 },
  opciones: { maxHeight: 170, flexGrow: 0, marginTop: 8 },
  fotoOpcion: { width: 40, height: 40, borderRadius: 12, overflow: "hidden", backgroundColor: "rgba(120,120,128,0.2)" },
  opcion: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 7 },
  datos: { flexDirection: "row", gap: 8, marginTop: 22 },
  pie: { flexDirection: "row", gap: 10, marginTop: 14 },
});
