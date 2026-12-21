import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import Animated, { FadeInDown, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAbrirChat } from "@/features/chats/hooks/useAbrirChat";
import { categoryFor } from "@/features/marketplace/logica/categorias";
import { useMarketplaceState } from "@/features/marketplace/logica/ProveedorPublicaciones";
import { useNavegacion } from "@/features/navigation/hooks/useNavegacion";
import { useProfile } from "@/features/perfil/logica/ProveedorPerfil";
import { usePerfilesDe } from "@/features/perfil/hooks/usePerfilDe";
import { useDuenosPremium } from "@/features/premium/hooks/useMembresia";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text } from "@/components/ui/Texto";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { coloresMapa, margenBajoTarjeta } from "./components/piezasMapa";
import { TarjetaDeslizante, ZonaTarjetas } from "./components/TarjetaDeslizante";
import { ControlesMapa } from "./components/ControlesMapa";
import { PanelEncuentro } from "./components/PanelEncuentro";
import { SeguimientoEncuentro, type Seguimiento } from "./components/SeguimientoEncuentro";
import { TarjetaMostrar } from "./components/TarjetaMostrar";
import { TarjetaVendedor, type LineaPedido } from "./components/TarjetaVendedor";
import { estaEnCampus } from "./logica/campus";
import { distanciaMetros, type Coordenada } from "./logica/geometria";
import { useAccionesEncuentro } from "./hooks/useAccionesEncuentro";
import { useEncuadre } from "./hooks/useEncuadre";
import { useEntregas } from "./hooks/useEntregas";
import { useProductosDe } from "./hooks/useProductosDe";
import { useRuta } from "./hooks/useRuta";
import { useUbicacionesCampus } from "./hooks/useUbicacionesCampus";
import { useUltimaPosicion } from "./hooks/useUltimaPosicion";
import { useVisibilidad } from "./hooks/useVisibilidad";
import { useMapa, useMapaAcciones } from "./logica/ProveedorMapa";
import { encuentrosVigentes, nombrePedido, otraPersona, productosEnMapa } from "./logica/reglasMapa";
import type { Encuentro, EstadoEncuentro } from "./logica/tiposMapa";
import type { ControlMapa, PersonaMapa, RutaMapa } from "./logica/tiposVista";
import { VistaMapa } from "./components/VistaMapa";

/**
 * Solo en desarrollo: el mapa muestra los alrededores del teléfono en vez del campus, para probar
 * desde cualquier lugar. No cambia qué se publica: fuera del campus nadie más te ve.
 */
const ZONA_DE_PRUEBA = __DEV__ && process.env.EXPO_PUBLIC_MAPA_ZONA_PRUEBA === "1";
/** Al alejarse más que esto, la zona de prueba se vuelve a centrar en el teléfono */
const RADIO_ZONA_PRUEBA_M = 150;

const MENSAJE_CIERRE: Partial<Record<EstadoEncuentro, string>> = {
  rechazado: "El encuentro fue rechazado",
  cancelado: "El encuentro fue cancelado",
  finalizado: "Encuentro finalizado",
};

/** Dice cuándo un encuentro que estaba abierto terminó (por cualquiera de los dos) */
function useAvisoDeCierre(encuentros: readonly Encuentro[]): string | null {
  const firma = encuentros.map((e) => `${e.id}:${e.estado}`).sort().join("|");
  const [firmaPrevia, setFirmaPrevia] = useState(firma);
  const [aviso, setAviso] = useState<string | null>(null);
  if (firma !== firmaPrevia) {
    setFirmaPrevia(firma);
    const ahora = new Map(encuentros.map((e) => [e.id, e.estado]));
    for (const par of firmaPrevia ? firmaPrevia.split("|") : []) {
      const [id, estado] = par.split(":");
      if (estado !== "pendiente" && estado !== "aceptado") continue;
      const nuevo = ahora.get(id);
      const mensaje = nuevo
        ? MENSAJE_CIERRE[nuevo as EstadoEncuentro]
        : "El encuentro terminó";
      if (mensaje) setAviso(mensaje);
    }
  }
  useEffect(() => {
    if (!aviso) return;
    const temporizador = setTimeout(() => setAviso(null), 4500);
    return () => clearTimeout(temporizador);
  }, [aviso]);
  return aviso;
}

/**
 * El mapa del campus con todo encima: avatares en tiempo real, tu posición, la tarjeta de
 * quien toques y el panel del encuentro. Solo se muestra con el consentimiento dado y el
 * permiso del sistema concedido (ver `PantallaMapa`).
 */
export function MapaInteractivo({ onSalir }: { onSalir: () => void }) {
  const { uid } = useSessionUser();
  const { isDark } = useAppTheme();
  const colores = coloresMapa(isDark);
  const insets = useSafeAreaInsets();
  const { openUserProfile } = useNavegacion();
  const { profile: miPerfil } = useProfile();
  const mapa = useMapa();
  const { guardarOcultos } = useMapaAcciones();
  const acciones = useAccionesEncuentro();
  const abrirChat = useAbrirChat();

  const control = useRef<ControlMapa>(null);
  const [seleccionada, setSeleccionada] = useState<string | null>(null);
  // Al entrar, quien vende decide qué muestra
  const [eligiendo, setEligiendo] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [altoMedido, setAltoTarjeta] = useState(0);
  const { personas: visibles, error: errorLectura } = useUbicacionesCampus(uid, true);

  // Todos los que le quieren comprar (o a quienes les pidió); se ven las rutas de los elegidos
  const abiertos = useMemo(() => encuentrosVigentes(mapa.encuentros, uid), [mapa.encuentros, uid]);
  const otros = useMemo(() => abiertos.map((e) => otraPersona(e, uid)), [abiertos, uid]);
  const { elegidas, enPanel, tocar } = useEntregas(otros);
  const encuentro = abiertos.find((e) => otraPersona(e, uid) === enPanel) ?? null;
  const otroUid = encuentro ? otraPersona(encuentro, uid) : null;
  // Dónde va cada uno y el camino hasta ahí, por persona
  const [seguimientos, setSeguimientos] = useState<ReadonlyMap<string, Seguimiento>>(new Map());
  const alSeguir = useCallback((id: string, seguimiento: Seguimiento | null) => {
    setSeguimientos((previos) => {
      const nuevos = new Map(previos);
      if (seguimiento) nuevos.set(id, seguimiento);
      else nuevos.delete(id);
      return nuevos;
    });
  }, []);

  // Perfiles de quienes se ven (foto, avatar y nombre actuales)
  const uids = useMemo(
    () => [...new Set([...visibles.map((p) => p.uid), ...otros])],
    [visibles, otros],
  );
  const perfiles = usePerfilesDe(uids);
  const premium = useDuenosPremium(uids);

  const personaDe = useCallback(
    (id: string, coordenada: Coordenada): PersonaMapa => {
      const perfil = perfiles.get(id) ?? null;
      return {
        uid: id,
        coordenada,
        nombre: perfil?.name ?? "Usuario",
        foto: perfil?.photo ?? null,
        orbe: perfil?.orb ?? null,
      };
    },
    [perfiles],
  );

  const { products } = useMarketplaceState();
  const vendedores = useMemo(
    () =>
      new Set(
        visibles
          .filter((v) => productosEnMapa(products.filter((p) => p.ownerId === v.uid), v.ocultos).length > 0)
          .map((v) => v.uid),
      ),
    [products, visibles],
  );
  const personas = useMemo(
    // Solo quien vende algo que se entrega aquí; y quien compra, solo a quien se lo pidió.
    // Con un encuentro, cada quien va donde dice su posición compartida
    () => [
      ...visibles
        .filter((p) => !otros.includes(p.uid) && vendedores.has(p.uid))
        .map((p) => personaDe(p.uid, p.coordenada)),
      ...otros.flatMap((id) => {
        const coordenada = seguimientos.get(id)?.coordenada;
        return coordenada ? [personaDe(id, coordenada)] : [];
      }),
    ],
    [visibles, vendedores, otros, seguimientos, personaDe],
  );
  const posicionPropia = useUltimaPosicion(encuentro ? uid : null, mapa.posicion?.coordenada ?? null);
  const yo = useMemo<PersonaMapa | null>(
    () =>
      posicionPropia
        ? {
            uid,
            coordenada: posicionPropia,
            nombre: miPerfil.name,
            foto: miPerfil.photo,
            orbe: miPerfil.orb,
          }
        : null,
    [posicionPropia, uid, miPerfil.name, miPerfil.photo, miPerfil.orb],
  );

  const elegida = personas.find((p) => p.uid === seleccionada) ?? null;
  const publicados = useProductosDe(elegida?.uid ?? null);
  const ocultosElegida = visibles.find((p) => p.uid === elegida?.uid)?.ocultos;
  const productos = useMemo(
    () => (publicados ? productosEnMapa(publicados, ocultosElegida ?? []) : null),
    [publicados, ocultosElegida],
  );

  const [zona, setZona] = useState<Coordenada | null>(null);
  if (
    ZONA_DE_PRUEBA &&
    posicionPropia &&
    (!zona || distanciaMetros(zona, posicionPropia) > RADIO_ZONA_PRUEBA_M)
  ) {
    setZona(posicionPropia);
  }

  // El camino de mí a la otra persona: la del encuentro o la que toqué
  const seguido = otroUid ? (seguimientos.get(otroUid) ?? null) : null;
  const destino = encuentro ? (seguido?.coordenada ?? null) : (elegida?.coordenada ?? null);
  const rutaElegida = useRuta(posicionPropia, encuentro ? null : destino);
  const rutas = useMemo<RutaMapa[]>(() => {
    if (abiertos.length === 0) {
      return rutaElegida && elegida ? [{ uid: elegida.uid, puntos: rutaElegida.puntos, marcada: false }] : [];
    }
    return abiertos.flatMap((e) => {
      const id = otraPersona(e, uid);
      const ruta = elegidas.includes(id) ? seguimientos.get(id)?.ruta : null;
      return ruta ? [{ uid: id, puntos: ruta.puntos, marcada: e.estado === "aceptado" }] : [];
    });
  }, [abiertos, elegidas, seguimientos, uid, rutaElegida, elegida]);

  const aviso = useAvisoDeCierre(mapa.encuentros);

  // Las personas de los encuentros (aunque no se vean): solo se usan su nombre y su avatar
  const interesados = useMemo(
    () => abiertos.map((e) => personaDe(otraPersona(e, uid), e.punto)),
    [abiertos, uid, personaDe],
  );
  const categoriaPedida = products.find((p) => p.id === encuentro?.productId)?.category;
  const personaPendiente = interesados.find((p) => p.uid === otroUid) ?? null;

  // Si quien estaba seleccionada se va del mapa, la tarjeta se cierra
  const seleccionVigente = elegida ? seleccionada : null;

  const { visible: miVisible, apareces, alternar: alternarVisibilidad } = useVisibilidad(() => setEligiendo(true));

  const pedirCompra = async (lineas: LineaPedido[]) => {
    if (!elegida) return;
    const punto = elegida.coordenada;
    if (!estaEnCampus(punto)) {
      Alert.alert("Está fuera del campus", `${elegida.nombre} ya no está dentro del campus.`);
      return;
    }
    setEnviando(true);
    const hecho = await acciones.pedir({
      vendedorId: elegida.uid,
      productId: lineas[0].productId,
      productName: nombrePedido(lineas),
      punto,
    });
    setEnviando(false);
    if (hecho) {
      setSeleccionada(null);
    } else {
      Alert.alert("No se pudo enviar la solicitud", "Inténtalo de nuevo en un momento.");
    }
  };

  const confirmar = async (accion: (e: Encuentro) => Promise<boolean>) => {
    if (!encuentro) return;
    setOcupado(true);
    const hecho = await accion(encuentro);
    setOcupado(false);
    if (!hecho) Alert.alert("No se pudo completar", "Inténtalo de nuevo.");
  };

  const mostrando = eligiendo && mapa.ocultos !== null && mapa.misPublicaciones.length > 0;
  const altoTarjeta = encuentro || mostrando || elegida ? altoMedido : 0;
  // Quien no vende no se ve en el mapa, salvo mientras le compra a alguien
  const salgo =
    encuentro !== null || elegida !== null || productosEnMapa(mapa.misPublicaciones, mapa.ocultos ?? []).length > 0;
  const margenSuperior = insets.top + 70;
  const centrarEnMi = () => {
    if (posicionPropia) control.current?.centrarEn(posicionPropia);
  };
  const verTodo = () => {
    const lejos = encuentro ? elegidas.map((id) => seguimientos.get(id)?.coordenada ?? null) : [destino];
    const puntos = [posicionPropia, ...lejos].filter((c) => c !== null);
    if (puntos.length > 1) control.current?.encuadrar(puntos);
    else control.current?.verCampus();
  };
  useEncuadre(
    control,
    posicionPropia,
    destino,
    encuentro ? `${encuentro.id}-${encuentro.estado}` : (elegida?.uid ?? null),
    altoTarjeta,
  );

  const mensajeEstado = !mapa.serviciosActivos
    ? "La ubicación de tu teléfono está apagada"
    : errorLectura
      ? "Sin conexión: puede que no veas a todos"
      : mapa.senal === "error"
        ? "No pudimos leer tu ubicación"
        : miVisible && mapa.senal === "buscando"
          ? "Buscando tu ubicación…"
          : apareces && mapa.senal === "debil"
            ? "Señal GPS débil: no te mostramos aún"
            : null;

  return (
    <View style={styles.pantalla}>
      {abiertos.map((e) => {
        const id = otraPersona(e, uid);
        return (
          <SeguimientoEncuentro
            key={e.id}
            encuentro={e}
            otroUid={id}
            desde={posicionPropia}
            vista={visibles.find((p) => p.uid === id)?.coordenada ?? null}
            onCambio={alSeguir}
          />
        );
      })}

      <VistaMapa
        personas={personas}
        yo={salgo ? yo : null}
        seleccionada={abiertos.length > 1 ? otroUid : encuentro ? null : seleccionVigente}
        onSeleccionar={(id) => {
          if (!encuentro) {
            setSeleccionada(id);
            if (id) setEligiendo(false);
          }
          else if (id && otros.includes(id)) tocar(id);
        }}
        rutas={rutas}
        margenSuperior={margenSuperior}
        margenInferior={altoTarjeta + margenBajoTarjeta(insets.bottom)}
        zona={zona}
        isDark={isDark}
        controlRef={control}
      />

      <ControlesMapa
        isDark={isDark}
        visible={apareces}
        onSalir={onSalir}
        onVisibilidad={alternarVisibilidad}
        onUbicarme={centrarEnMi}
        onVerTodo={verTodo}
      />

      {mensajeEstado ?? aviso ? (
        <Animated.View
          entering={FadeInDown.duration(200)}
          exiting={FadeOut.duration(150)}
          style={[styles.aviso, { top: insets.top + 64, backgroundColor: colores.tarjeta, borderColor: colores.borde }]}
          accessibilityRole="alert"
        >
          <Text style={[styles.avisoTexto, { color: colores.texto }]}>{aviso ?? mensajeEstado}</Text>
        </Animated.View>
      ) : null}

      {/* Abajo: encuentro en curso o la tarjeta de quien se tocó */}
      <ZonaTarjetas>
        {encuentro && personaPendiente ? (
          <TarjetaDeslizante key="encuentro" onAlto={setAltoTarjeta}>
            <PanelEncuentro
              key={encuentro.id}
              encuentro={encuentro}
              esComprador={encuentro.compradorId === uid}
              otro={personaPendiente}
              interesados={interesados}
              elegidas={elegidas}
              onCambiar={tocar}
              premium={premium.has(personaPendiente.uid)}
              categoria={categoriaPedida ? categoryFor(categoriaPedida).label : null}
              ruta={seguido?.ruta ?? null}
              faltaMiUbicacion={posicionPropia === null}
              sinSenal={seguido?.sinSenal ?? true}
              onMensaje={() => abrirChat({ id: personaPendiente.uid, name: personaPendiente.nombre })}
              ocupado={ocupado}
              isDark={isDark}
              onAceptar={() => confirmar(acciones.aceptar)}
              onRechazar={() => confirmar(acciones.rechazar)}
              onCancelar={() =>
                encuentro.estado === "aceptado"
                  ? Alert.alert("¿Cancelar el encuentro?", "Dejarán de compartir su ubicación.", [
                      { text: "No", style: "cancel" },
                      { text: "Cancelar encuentro", style: "destructive", onPress: () => confirmar(acciones.cancelar) },
                    ])
                  : confirmar(acciones.cancelar)
              }
              onTerminar={() => confirmar(acciones.terminar)}
            />
          </TarjetaDeslizante>
        ) : mostrando && mapa.ocultos ? (
          <TarjetaDeslizante key="mostrar" onAlto={setAltoTarjeta}>
            <TarjetaMostrar
              productos={mapa.misPublicaciones}
              ocultos={mapa.ocultos}
              isDark={isDark}
              onGuardar={(ocultos) => {
                guardarOcultos(ocultos);
                setEligiendo(false);
              }}
              onCerrar={() => setEligiendo(false)}
            />
          </TarjetaDeslizante>
        ) : elegida ? (
          <TarjetaDeslizante key={elegida.uid} onAlto={setAltoTarjeta}>
            <TarjetaVendedor
              persona={elegida}
              perfil={perfiles.get(elegida.uid) ?? null}
              premium={premium.has(elegida.uid)}
              ruta={rutaElegida}
              hayPosicionPropia={posicionPropia !== null}
              productos={productos}
              isDark={isDark}
              enviando={enviando}
              onCerrar={() => setSeleccionada(null)}
              onVerPerfil={() => openUserProfile(elegida.uid)}
              onEnviar={pedirCompra}
              onPreguntar={(producto) => abrirChat({ id: elegida.uid, name: elegida.nombre }, producto)}
            />
          </TarjetaDeslizante>
        ) : null}
      </ZonaTarjetas>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1 },
  aviso: { position: "absolute", left: 16, right: 16, minHeight: 38, borderRadius: 19, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 8, justifyContent: "center", boxShadow: "0 2px 8px rgba(0,0,0,0.05)" },
  avisoTexto: { fontFamily: "Inter_500Medium", fontSize: 12.5 },
});
