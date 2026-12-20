import * as Haptics from "expo-haptics";
import { useCallback, useRef, useState, type ComponentRef } from "react";
import {
  ScrollView,
  useWindowDimensions,
  View,
  type TextInputProps,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PressableScale } from "@/components/PresionableEscala";
import { conSalida } from "@/components/salidaModulo";
import { BotonBarra, LADO_BOTON_BARRA } from "@/components/ui/BotonBarra";
import {
  CabeceraFlotante,
  useScrollCabecera,
} from "@/components/ui/CabeceraFlotante";
import { useAvisos } from "@/features/avisos/logica/ProveedorAvisos";
import { BackArrowIcon } from "@/features/chats/components/IconosConversacion";
import { useNavegacion } from "@/features/navigation/hooks/useNavegacion";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text, TextInput } from "@/components/ui/Texto";
import { showAlert, showErrorAlert } from "@/utils/alertas";
import { ALZADO, Billetera, type TarjetaVista } from "./3-billetera";
import { TarjetaBancaria } from "./1-cara-tarjeta";
import {
  COLORES_TARJETA,
  DIGITOS_CLAVE,
  faltanteTarjeta,
  formatearBeneficiario,
  formatearClave,
  formatearInstitucion,
  MAX_TARJETAS,
  soloDigitos,
  type ColorTarjeta,
  type ColorVista,
  type Tarjeta,
} from "./logica/formatoTarjeta";
import {
  actualizarTarjeta,
  eliminarTarjeta,
  guardarTarjeta,
  useTarjetas,
} from "./logica/repositorioTarjetas";

const NUEVA = "nueva";
/** Aire a los lados del contenido */
const MARGEN = 24;
/** La billetera, un poco más chica que su tamaño de diseño */
const ESCALA_MAX = 0.88;
/** Cuánto se mete la tarjeta alzada en el encabezado (debajo del título, sin tocarlo) */
const ARRIBA = 18;

/** Lo que se escribe en el formulario (la clave, con espacios) */
type Datos = Omit<Tarjeta, "id" | "color"> & { color: ColorVista };
/** La nueva empieza en gris: el diseño se elige abajo */
const VACIA: Datos = {
  institucion: "",
  clave: "",
  beneficiario: "",
  color: "gris",
};

function datosDe(tarjeta: Tarjeta): Datos {
  return {
    institucion: tarjeta.institucion,
    clave: formatearClave(tarjeta.clave),
    beneficiario: tarjeta.beneficiario,
    color: tarjeta.color,
  };
}

function igual(a: Datos, b: Datos): boolean {
  return (
    a.institucion === b.institucion &&
    soloDigitos(a.clave) === soloDigitos(b.clave) &&
    a.beneficiario === b.beneficiario &&
    a.color === b.color
  );
}
/** Separación entre las vistas previas del selector de color */
const HUECO_COLORES = 8;
const NOMBRES_COLOR: Record<ColorTarjeta, string> = {
  rojo: "Rojo",
  amarillo: "Amarillo",
  azul: "Azul",
  negro: "Negro",
  morado: "Morado",
};

function Campo({ etiqueta, ...props }: TextInputProps & { etiqueta: string }) {
  const { isDark } = useAppTheme();
  const texto = isDark ? "#F1F5F9" : "#101010";
  return (
    <View className="gap-1.5">
      <Text
        className={`text-[13px] font-medium ${
          isDark ? "text-[#C4C7CC]" : "text-[#6B6B70]"
        }`}
      >
        {etiqueta}
      </Text>
      <TextInput
        {...props}
        accessibilityLabel={etiqueta}
        autoCorrect={false}
        spellCheck={false}
        placeholderTextColor={isDark ? "#7C7F86" : "#B0B0B5"}
        selectionColor={texto}
        cursorColor={texto}
        underlineColorAndroid="transparent"
        className={`h-12 rounded-[14px] px-3.5 text-[15px] tracking-[0.4px] ${
          isDark ? "bg-[#1F2026] text-[#F1F5F9]" : "bg-white text-[#101010]"
        }`}
      />
    </View>
  );
}

/**
 * Tarjetas para recibir transferencias: el encabezado flotante (volver, título y cuántas hay),
 * la billetera y, debajo, los campos que llenan la tarjeta nueva en tiempo real. Tocar la
 * billetera pasa a la tarjeta de atrás; el ojo alza la de enfrente y muestra sus datos.
 */
export function PantallaTarjetas() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { isDark, styles: tema } = useAppTheme();
  const { uid } = useSessionUser();
  const { mostrar } = useAvisos();
  const { back } = useNavegacion();
  const volver = useCallback(() => conSalida(back), [back]);
  const tarjetas = useTarjetas();
  const { desplazado, alHacerScroll } = useScrollCabecera();
  const [altoCabecera, setAltoCabecera] = useState(0);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const [borrador, setBorrador] = useState<Datos>(VACIA);
  /** Lo que se edita de una tarjeta guardada (se carga al pasarla al frente) */
  const [edicion, setEdicion] = useState<(Datos & { id: string }) | null>(null);
  const [abierta, setAbierta] = useState(false);
  const [guardando, setGuardando] = useState(false);
  /** Sin elegir todavía (`null`), enfrente va la última tarjeta creada */
  const [elegida, setElegida] = useState<string | null>(null);

  const hayLugar = tarjetas.length < MAX_TARJETAS;
  const ids = hayLugar
    ? [NUEVA, ...tarjetas.map((t) => t.id)]
    : tarjetas.map((t) => t.id);
  // La última creada, o la nueva si aún no hay ninguna
  const masReciente = tarjetas.at(-1)?.id ?? NUEVA;
  // Si la elegida ya no está (se borró, o se llenaron las cinco), la más reciente
  const indice = Math.max(
    ids.indexOf(elegida && ids.includes(elegida) ? elegida : masReciente),
    0,
  );
  const idFrente = ids[indice];
  const esNueva = idFrente === NUEVA;
  const guardada = tarjetas.find((t) => t.id === idFrente);
  // Los campos: el borrador de la nueva, o lo que se edita de la guardada de enfrente
  const datos: Datos = esNueva
    ? borrador
    : edicion?.id === idFrente
      ? edicion
      : guardada
        ? datosDe(guardada)
        : VACIA;
  const cambiar = (cambio: Partial<Datos>) => {
    if (esNueva) setBorrador((actual) => ({ ...actual, ...cambio }));
    else if (guardada) setEdicion({ ...datos, ...cambio, id: guardada.id });
  };

  // Todas como se ven ahora (la de enfrente, con lo que se va escribiendo)
  const vista = (id: string): TarjetaVista => {
    // La de enfrente con lo que se va escribiendo; la nueva, con su borrador aunque vaya atrás
    const fuente =
      id === idFrente ? datos : id === NUEVA ? borrador : undefined;
    if (fuente) return { ...fuente, id, clave: soloDigitos(fuente.clave) };
    return tarjetas.find((t) => t.id === id) ?? { ...VACIA, id };
  };
  // La elegida enfrente y las demás detrás, en el orden en que siguen
  const ordenadas = [...ids.slice(indice), ...ids.slice(0, indice)].map(vista);

  const faltante =
    faltanteTarjeta(datos) ??
    (datos.color === "gris" ? "Elige un diseño para la tarjeta." : null);
  const sinCambios =
    !esNueva && guardada !== undefined && igual(datos, datosDe(guardada));
  const escala = Math.min(ESCALA_MAX, (width - MARGEN * 2) / 300);
  const anchoColor = Math.floor(
    (width - MARGEN * 2 - HUECO_COLORES * (COLORES_TARJETA.length - 1)) /
      COLORES_TARJETA.length,
  );
  const tinta = isDark ? "#F1F5F9" : "#101010";

  function pasarALaDeAtras() {
    if (ids.length < 2) return;
    Haptics.selectionAsync().catch(() => undefined);
    const siguiente = ids[(indice + 1) % ids.length];
    const tarjeta = tarjetas.find((t) => t.id === siguiente);
    setEdicion(tarjeta ? { ...datosDe(tarjeta), id: tarjeta.id } : null);
    setElegida(siguiente);
  }

  function alternarAbierta() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
      () => undefined,
    );
    // Si se abre estando más abajo, sube para ver bien la tarjeta
    if (!abierta && desplazado.get() > 0) {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    }
    setAbierta((valor) => !valor);
  }

  async function guardar() {
    if (faltante || guardando || sinCambios || datos.color === "gris") return;
    const limpios = {
      institucion: datos.institucion.trim(),
      clave: soloDigitos(datos.clave),
      beneficiario: datos.beneficiario.trim(),
      color: datos.color,
    };
    setGuardando(true);
    try {
      if (esNueva) {
        const id = await guardarTarjeta(uid, limpios);
        setBorrador(VACIA);
        setEdicion({ ...datosDe({ ...limpios, id }), id });
        setElegida(id);
      } else if (guardada) {
        await actualizarTarjeta(uid, guardada.id, limpios);
      }
      mostrar({
        tipo: "exito",
        titulo: esNueva ? "Tarjeta guardada" : "Cambios guardados",
        descripcion: "Ya puedes mandarla desde la billetera del chat.",
      });
    } catch (error) {
      showErrorAlert("No se pudo guardar la tarjeta", error);
    }
    setGuardando(false);
  }

  /** Sin pantalla de confirmación: se quita en el momento y avisa arriba */
  function eliminar() {
    if (!guardada) return;
    const { id } = guardada;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
      () => undefined,
    );
    setAbierta(false);
    eliminarTarjeta(uid, id).then(
      () =>
        mostrar({
          tipo: "eliminada",
          titulo: "Tarjeta eliminada",
          descripcion: "Se quitó de tu billetera.",
        }),
      (error) => showErrorAlert("No se pudo eliminar la tarjeta", error),
    );
  }

  return (
    <View style={tema.fill}>
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
        onScroll={alHacerScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{
          paddingTop: altoCabecera,
          paddingHorizontal: MARGEN,
          paddingBottom: insets.bottom + 30,
        }}
      >
        {/* Al alzarse, la tarjeta queda justo debajo del título (sin tocarlo) */}
        <View
          className="items-center"
          style={{ marginTop: ALZADO * escala - ARRIBA }}
        >
          <View>
            <Billetera
              tarjetas={ordenadas}
              escala={escala}
              abierta={abierta}
              onAlternarAbierta={alternarAbierta}
              onTocar={pasarALaDeAtras}
              etiquetaTocar="Pasar a la tarjeta de atrás"
              onEliminar={guardada ? eliminar : undefined}
            />
          </View>
        </View>

        <View className="mt-[18px] gap-4">
          <Campo
            etiqueta="Institución financiera"
            value={datos.institucion}
            onChangeText={(texto) =>
              cambiar({ institucion: formatearInstitucion(texto) })
            }
            placeholder="BBVA, BANORTE, NU..."
            autoCapitalize="characters"
          />
          <Campo
            etiqueta={`Clave (CLABE de ${DIGITOS_CLAVE} dígitos)`}
            value={datos.clave}
            onChangeText={(texto) => cambiar({ clave: formatearClave(texto) })}
            placeholder="0000 0000 0000 0000 00"
            keyboardType="number-pad"
            maxLength={22}
          />
          <Campo
            etiqueta="Beneficiario"
            value={datos.beneficiario}
            onChangeText={(texto) =>
              cambiar({ beneficiario: formatearBeneficiario(texto) })
            }
            placeholder="NOMBRE COMPLETO"
            autoCapitalize="characters"
          />

          <View className="gap-2">
            <Text
              className={`text-[13px] font-medium ${
                isDark ? "text-[#C4C7CC]" : "text-[#6B6B70]"
              }`}
            >
              Diseño
            </Text>
            <View className="flex-row" style={{ gap: HUECO_COLORES }}>
              {COLORES_TARJETA.map((opcion) => (
                <PressableScale
                  key={opcion}
                  accessibilityRole="radio"
                  accessibilityLabel={NOMBRES_COLOR[opcion]}
                  accessibilityState={{ selected: opcion === datos.color }}
                  onPress={() => cambiar({ color: opcion })}
                  scaleTo={0.94}
                  // La elegida se ve completa; las demás, atenuadas (sin elegir, todas igual)
                  className={
                    datos.color === "gris" || opcion === datos.color
                      ? "opacity-100"
                      : "opacity-[0.38]"
                  }
                >
                  <TarjetaBancaria
                    color={opcion}
                    ancho={anchoColor}
                    soloDiseno
                  />
                </PressableScale>
              ))}
            </View>
          </View>

          {!hayLugar && esNueva === false ? (
            <Text className="text-center text-[11.5px] text-[#8A8A8F]">
              Llegaste al máximo de {MAX_TARJETAS} tarjetas.
            </Text>
          ) : null}

          <PressableScale
            accessibilityRole="button"
            accessibilityState={{
              disabled: Boolean(faltante) || guardando || sinCambios,
            }}
            disabled={guardando || sinCambios}
            onPress={() => {
              if (faltante) showAlert("Falta un dato", faltante);
              else void guardar();
            }}
            scaleTo={0.97}
            className={`mt-1 h-[52px] items-center justify-center rounded-full ${
              isDark ? "bg-[#F1F5F9]" : "bg-[#101010]"
            } ${faltante || guardando || sinCambios ? "opacity-45" : "opacity-100"}`}
          >
            <Text
              className={`top-px text-[15.5px] font-semibold ${
                isDark ? "text-[#101010]" : "text-white"
              }`}
            >
              {guardando
                ? "Guardando…"
                : esNueva
                  ? "Guardar tarjeta"
                  : "Guardar cambios"}
            </Text>
          </PressableScale>
        </View>
      </ScrollView>

      {/* Como en el inicio: flota sobre el contenido y, al hacer scroll, lo nubla detrás */}
      <CabeceraFlotante
        paddingTop={insets.top + 8}
        desplazado={desplazado}
        onAlto={setAltoCabecera}
      >
        <View className="flex-row items-center justify-between px-[15px] pb-1">
          <BotonBarra etiqueta="Volver" onPress={volver}>
            <View className="-translate-x-[1.5px]">
              <BackArrowIcon size={28} color={tinta} />
            </View>
          </BotonBarra>
          <Text
            accessibilityRole="header"
            pointerEvents="none"
            className={`flex-1 text-center text-[18px] font-semibold ${
              isDark ? "text-[#F1F5F9]" : "text-[#101010]"
            }`}
          >
            {esNueva ? "Nueva tarjeta" : "Tarjetas"}
          </Text>
          {/* Del ancho del botón de volver, para que el título quede centrado */}
          <Text
            accessibilityLabel={`${tarjetas.length} de ${MAX_TARJETAS} tarjetas`}
            className={`text-right text-[15.5px] ${
              isDark ? "text-[#C4C7CC]" : "text-[#6B6B70]"
            }`}
            style={{ width: LADO_BOTON_BARRA, fontFamily: "Inter_400Regular" }}
          >
            {tarjetas.length}/{MAX_TARJETAS}
          </Text>
        </View>
      </CabeceraFlotante>
    </View>
  );
}
