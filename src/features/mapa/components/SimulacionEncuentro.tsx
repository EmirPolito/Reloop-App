import { Asset } from "expo-asset";
import { useEffect, useRef, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { categoryFor } from "@/features/marketplace/logica/categorias";
import type { Product } from "@/features/marketplace/logica/tipos";
import { useProfile } from "@/features/perfil/logica/ProveedorPerfil";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text } from "@/components/ui/Texto";
import { estaEnCajaDelCampus } from "../logica/campus";
import { ControlesMapa } from "./ControlesMapa";
import { PanelEncuentro } from "./PanelEncuentro";
import { TarjetaMostrar } from "./TarjetaMostrar";
import { TarjetaVendedor, type LineaPedido } from "./TarjetaVendedor";
import { BotonAccion, coloresMapa, margenBajoTarjeta, TarjetaMapa } from "./piezasMapa";
import { TarjetaDeslizante, ZonaTarjetas } from "./TarjetaDeslizante";
import type { Coordenada } from "../logica/geometria";
import { useEncuadre } from "../hooks/useEncuadre";
import { useVisibilidad } from "../hooks/useVisibilidad";
import { useMapa, useMapaAcciones } from "../logica/ProveedorMapa";
import { nombrePedido } from "../logica/reglasMapa";
import { leerRecorrido, momentoSimulado } from "../logica/simulacion";
import { SimulacionVendedor } from "./SimulacionVendedor";
import type { ControlMapa } from "../logica/tiposVista";
import { VistaMapa } from "./VistaMapa";

/** Un paso por segundo: entre paso y paso, la página mueve los avatares sola y sin saltos */
const CADA_MS = 1000;
const VENDEDOR = { uid: "simulado", nombre: "Luis Hernández", foto: null, orbe: 3 };
// Luis camina por el recorrido; los demás, por los andadores que van de ti a donde esperan
const VENDEDORES = [
  { ...VENDEDOR, camino: null },
  { uid: "simulado-2", nombre: "María Cruz", foto: null, orbe: 1, camino: "18.048250,-94.401453;18.048258,-94.401738" },
  { uid: "simulado-3", nombre: "Carlos Méndez", foto: null, orbe: 4, camino: "18.047750,-94.401489;18.047750,-94.401850" },
  { uid: "simulado-4", nombre: "Fernanda Gil", foto: null, orbe: 5, camino: "18.047688,-94.401489;18.047615,-94.401481" },
  { uid: "simulado-5", nombre: "Jorge Salas", foto: null, orbe: 2, camino: "18.047750,-94.401489;18.047750,-94.402083;18.047870,-94.402092;18.047839,-94.402189" },
];

// En la app publicada no se incluyen: la simulación solo existe en desarrollo
const FOTOS: number[] = __DEV__
  ? [
      require("@/assets/images/categorias/ventas.png"),
      require("@/assets/images/categorias/comida.png"),
      require("@/assets/images/categorias/donaciones.png"),
      require("@/assets/images/categorias/intercambios.png"),
    ]
  : [];

const PRODUCTOS = [
  { name: "Artículo en venta", description: "Casi nuevo y en buen estado. Lo entrego dentro del campus.", price: 350, category: "venta" as const },
  { name: "Comida casera", description: "Porciones del día, recién hechas.", price: 45, category: "comida" as const },
  { name: "Ropa en donación", description: "Limpia y en buen estado. Pasa por ella en el campus.", price: 0, category: "donacion" as const },
  { name: "Para intercambiar", description: "Lo cambio por útiles o libros de la carrera.", price: 0, category: "cambio" as const },
].map((datos, i): Product => {
  const uri = FOTOS[i] ? Asset.fromModule(FOTOS[i]).uri : null;
  return {
    ...datos,
    id: `simulado-${i}`,
    ownerId: VENDEDOR.uid,
    imageUri: uri,
    images: uri ? [uri] : [],
    // La comida trae opciones, para verlas en el detalle
    options:
      datos.category === "comida"
        ? [
            { id: "torta", name: "Torta", description: "", price: 45, imageUri: uri, available: 4 },
            { id: "agua", name: "Agua fresca", description: "", price: 20, imageUri: null, available: 4 },
          ]
        : [],
    seller: VENDEDOR.nombre,
    reviewCount: 0,
    availableQuantity: 8,
    distance: "",
    isMine: false,
    createdAt: 0,
  };
});

function nada() {}

function sinChat() {
  Alert.alert("Aquí se abre el chat", "En la simulación no hay con quién hablar.");
}

/**
 * Solo en desarrollo: un encuentro de mentira entre tú (comprador) y vendedores inventados, con
 * la misma interfaz que uno real: se toca un avatar, se le pide comprar y, al aceptar, camina
 * hacia ti. El encuentro no lee el GPS ni guarda nada.
 */
export function SimulacionEncuentro(props: { recorrido: readonly Coordenada[]; onSalir: () => void }) {
  const [vende, setVende] = useState(false);
  // Al entrar se elige qué mostrar, igual que en el mapa real
  const [eligiendo, setEligiendo] = useState(true);
  const elegir = () => {
    setVende(false);
    setEligiendo(true);
  };
  return vende ? (
    <SimulacionVendedor {...props} onElegir={elegir} onComprador={() => setVende(false)} />
  ) : (
    <SimulacionComprador {...props} onElegir={elegir} eligiendo={eligiendo} onElegido={() => setEligiendo(false)} onVendedor={() => setVende(true)} />
  );
}

function SimulacionComprador({
  recorrido,
  onSalir,
  eligiendo,
  onElegir,
  onElegido,
  onVendedor,
}: {
  recorrido: readonly Coordenada[];
  onSalir: () => void;
  eligiendo: boolean;
  /** El ojo, sin nada que mostrar: vuelve a abrir la tarjeta */
  onElegir: () => void;
  onElegido: () => void;
  onVendedor: () => void;
}) {
  const { uid } = useSessionUser();
  const { profile } = useProfile();
  const { isDark } = useAppTheme();
  const colores = coloresMapa(isDark);
  const { misPublicaciones, ocultos } = useMapa();
  const { guardarOcultos } = useMapaAcciones();
  const insets = useSafeAreaInsets();
  const control = useRef<ControlMapa>(null);
  // El ojo es el de verdad: también cambia el botón del inicio
  const { visible, apareces, alternar } = useVisibilidad(onElegir);
  const [abierta, setAbierta] = useState(false);
  // Lo pedido; mientras no haya, nadie camina
  const [pedido, setPedido] = useState<LineaPedido[] | null>(null);
  const [segundos, setSegundos] = useState(0);
  const [elegido, setElegido] = useState(0);
  const inicio = recorrido[0];
  const caminos = VENDEDORES.map(({ camino }) => (camino ? [inicio, ...(leerRecorrido(camino) ?? [])] : recorrido));

  const { estado, llegaron, yo, otro, ruta } = momentoSimulado(caminos[elegido], segundos);
  const [terminado, setTerminado] = useState(false);
  const andando = pedido !== null && !llegaron && !terminado;
  useEffect(() => {
    if (!andando) return;
    const reloj = setInterval(() => setSegundos((s) => s + CADA_MS / 1000), CADA_MS);
    return () => clearInterval(reloj);
  }, [andando]);

  const [altoTarjeta, setAltoTarjeta] = useState(0);
  useEncuadre(control, yo, otro, pedido ? estado : abierta ? `abierta-${elegido}` : null, altoTarjeta);
  const personas = VENDEDORES.map(({ uid: id, nombre, foto, orbe }, i) => ({
    uid: id,
    nombre,
    foto,
    orbe,
    coordenada: i === elegido ? otro : caminos[i][caminos[i].length - 1],
  }));
  const vendedor = personas[elegido];
  const productos = PRODUCTOS.map((p) => ({ ...p, ownerId: vendedor.uid, seller: vendedor.nombre }));
  const categoriaPedida = PRODUCTOS.find((p) => p.id === pedido?.[0].productId)?.category;
  const pedir = (lineas: LineaPedido[]) => {
    setAbierta(false);
    setPedido(lineas);
  };
  const reiniciar = () => {
    setPedido(null);
    setTerminado(false);
    setSegundos(0);
  };

  return (
    <View style={styles.pantalla}>
      <VistaMapa
        personas={personas}
        yo={visible ? { uid, nombre: profile.name, foto: profile.photo, orbe: profile.orb, coordenada: yo } : null}
        seleccionada={abierta ? vendedor.uid : null}
        onSeleccionar={(id) => {
          if (pedido || eligiendo) return;
          if (id) setElegido(VENDEDORES.findIndex((v) => v.uid === id));
          setAbierta(id !== null);
        }}
        rutas={(pedido || abierta) && !terminado ? [{ uid: vendedor.uid, puntos: ruta.puntos, marcada: estado === "aceptado" }] : []}
        zona={estaEnCajaDelCampus(inicio) ? null : inicio}
        margenSuperior={insets.top + 70}
        margenInferior={altoTarjeta + margenBajoTarjeta(insets.bottom)}
        isDark={isDark}
        controlRef={control}
      />

      <ControlesMapa
        isDark={isDark}
        visible={apareces}
        onSalir={onSalir}
        onVisibilidad={alternar}
        onUbicarme={() => control.current?.centrarEn(yo)}
        onVerTodo={() => control.current?.encuadrar([yo, ...personas.map((p) => p.coordenada)])}
      />

      <ZonaTarjetas>
        {eligiendo ? (
          <TarjetaDeslizante key="mostrar" onAlto={setAltoTarjeta}>
            <TarjetaMostrar
              productos={misPublicaciones.length > 0 ? misPublicaciones : PRODUCTOS}
              ocultos={misPublicaciones.length > 0 ? (ocultos ?? []) : PRODUCTOS.map((p) => p.id)}
              isDark={isDark}
              onGuardar={(nuevos) => {
                if (misPublicaciones.length > 0) guardarOcultos(nuevos);
                onElegido();
              }}
              onCerrar={onElegido}
            />
          </TarjetaDeslizante>
        ) : terminado ? (
          <TarjetaDeslizante key="juntos" onAlto={setAltoTarjeta}>
            <TarjetaMapa isDark={isDark}>
              <Text style={[styles.titulo, { color: colores.texto }]}>Se encontraron</Text>
              <Text style={[styles.texto, { color: colores.suave }]}>
                Así termina un encuentro. Puedes verlo otra vez.
              </Text>
              <View style={styles.fila}>
                <BotonAccion texto="Repetir" isDark={isDark} onPress={reiniciar} />
              </View>
            </TarjetaMapa>
          </TarjetaDeslizante>
        ) : pedido ? (
          <TarjetaDeslizante key="encuentro" onAlto={setAltoTarjeta}>
            <PanelEncuentro
              encuentro={{
                id: "simulado",
                compradorId: uid,
                vendedorId: vendedor.uid,
                productId: pedido[0].productId,
                productName: nombrePedido(pedido),
                punto: otro,
                estado,
                creadoEn: 0,
                actualizadoEn: 0,
              }}
              esComprador
              otro={vendedor}
              interesados={[vendedor]}
              onCambiar={nada}
              premium
              categoria={categoriaPedida ? categoryFor(categoriaPedida).label : null}
              ruta={ruta}
              faltaMiUbicacion={false}
              ocupado={false}
              isDark={isDark}
              onAceptar={nada}
              onRechazar={nada}
              onCancelar={reiniciar}
              onTerminar={() => setTerminado(true)}
              sinSenal={false}
              onMensaje={sinChat}
            />
          </TarjetaDeslizante>
        ) : abierta ? (
          <TarjetaDeslizante key="vendedor" onAlto={setAltoTarjeta}>
            <TarjetaVendedor
              key={vendedor.uid}
              persona={vendedor}
              perfil={null}
              premium
              ruta={ruta}
              hayPosicionPropia
              productos={productos}
              isDark={isDark}
              enviando={false}
              onCerrar={() => setAbierta(false)}
              onVerPerfil={nada}
              onEnviar={pedir}
              onPreguntar={sinChat}
            />
          </TarjetaDeslizante>
        ) : (
          <TarjetaDeslizante key="inicio" onAlto={setAltoTarjeta}>
            <TarjetaMapa isDark={isDark}>
              <Text style={[styles.titulo, { color: colores.texto }]}>Simulación</Text>
              <Text style={[styles.texto, { color: colores.suave }]}>
                Toca el avatar de un vendedor para comprarle, o mira qué ve quien vende.
              </Text>
              <View style={styles.fila}>
                <BotonAccion texto="Ver como vendedor" variante="suave" isDark={isDark} onPress={onVendedor} />
              </View>
            </TarjetaMapa>
          </TarjetaDeslizante>
        )}
      </ZonaTarjetas>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1 },
  titulo: { fontFamily: "Inter_600SemiBold", fontSize: 15, letterSpacing: -0.3 },
  texto: { fontFamily: "Inter_400Regular", fontSize: 12.5, lineHeight: 18, marginTop: 3 },
  fila: { flexDirection: "row", gap: 10, marginTop: 16 },
});
