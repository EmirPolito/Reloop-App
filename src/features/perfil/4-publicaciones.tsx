import { Skeleton } from "heroui-native";
import { useMemo, useState } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { IllustratedEmptyState } from "@/components/ui/EstadoVacioIlustrado";
import type { FeedStatus } from "@/features/marketplace/hooks/useDatosPublicaciones";
import { MIN_PARA_TARJETA } from "@/features/marketplace/logica/agrupacionVendedores";
import type { Product } from "@/features/marketplace/logica/tipos";
import { useDuenosPremium } from "@/features/premium/hooks/useMembresia";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { showErrorAlert } from "@/utils/alertas";
import { ListaPublicaciones } from "./components/ListaPublicaciones";
import { TarjetaVendedor } from "./components/TarjetaVendedor";
import { SheetTarjeta } from "./editar/SheetTarjeta";
import { IconoPublicaciones } from "@/components/iconos/iconosApp";
import { useProfile } from "./logica/ProveedorPerfil";
import type { DatosPerfil, DisenoTarjeta } from "./logica/temasPerfil";

/** Textos del estado vacío según si el perfil es propio o ajeno */
const VACIO: Record<"propio" | "ajeno", { title: string; message: string }> = {
  propio: {
    title: "Aún no tienes publicaciones",
    message: "Lo que publiques aparecerá aquí automáticamente.",
  },
  ajeno: {
    title: "Aún no hay publicaciones",
    message: "Las publicaciones de esta persona aparecerán aquí.",
  },
};

/** Las publicaciones del perfil, o su estado vacío (sin pestañas: solo publicaciones) */
export function PublicacionesPerfil({
  publicaciones,
  perfil,
  status,
  isOwn,
  isDark,
  onOpen,
  style,
}: {
  publicaciones: Product[];
  /** Perfil de quien publica: su nombre, avatar y el diseño de la tarjeta */
  perfil: DatosPerfil;
  status: FeedStatus;
  isOwn: boolean;
  isDark: boolean;
  onOpen: (productId: string) => void;
  /** Avisa de dónde empieza la sección (px dentro del scroll) cada vez que se mide */
  style?: StyleProp<ViewStyle>;
}) {
  const { profile: propio, saveProfile } = useProfile();
  // La hoja solo se abre en el perfil propio: el dueño es quien tiene la sesión (aunque aún no publique nada)
  const { uid } = useSessionUser();
  const [disenando, setDisenando] = useState(false);
  const guardarDiseno = async (tarjeta: DisenoTarjeta) => {
    try {
      await saveProfile({ ...propio, tarjeta });
    } catch (error) {
      showErrorAlert("No se pudo guardar el diseño", error);
      throw error;
    }
  };
  const colorIconoVacio = isDark ? "#475569" : "#e4e4e4ff";
  // La tarjeta grande solo es para quien tiene insignia (Premium)
  const dueno = publicaciones[0]?.ownerId;
  const duenos = useMemo(() => (dueno ? [dueno] : []), [dueno]);
  const conInsignia = useDuenosPremium(duenos).has(dueno ?? "");

  const vacio = VACIO[isOwn ? "propio" : "ajeno"];
  let contenido;
  if (publicaciones.length) {
    contenido = (
      <>
        {/* Con insignia y 4 o más, arriba la tarjeta grande; debajo siempre las publicaciones una por
            una (en el perfil propio, con republicar, editar y eliminar) */}
        {conInsignia && publicaciones.length >= MIN_PARA_TARJETA ? (
          <View style={styles.tarjetaGrande}>
            <TarjetaVendedor
              items={publicaciones}
              profile={perfil}
              ownerId={publicaciones[0].ownerId}
              isOwn={isOwn}
              isDark={isDark}
              onOpen={onOpen}
              onPersonalizar={() => setDisenando(true)}
              enPerfil
            />
          </View>
        ) : null}
        <ListaPublicaciones items={publicaciones} isOwn={isOwn} onOpen={onOpen} />
      </>
    );
  } else if (status === "loading") {
    contenido = <EsqueletoPublicaciones />;
  } else {
    contenido = (
      <IllustratedEmptyState
        icon={<IconoPublicaciones size={80} color={colorIconoVacio} />}
        title={vacio.title}
        message={vacio.message}
        style={{ paddingTop: 60, paddingBottom: 80 }}
      />
    );
  }

  return (
    <View style={style}>
      {contenido}

      {isOwn ? (
        <SheetTarjeta
          visible={disenando}
          diseno={propio.tarjeta}
          items={publicaciones}
          perfil={perfil}
          ownerId={uid}
          isDark={isDark}
          onClose={() => setDisenando(false)}
          onGuardar={guardarDiseno}
        />
      ) : null}
    </View>
  );
}

/** Mientras cargan: tarjetas de carga (el `Skeleton` de HeroUI) de dos en dos */
export function EsqueletoPublicaciones() {
  return (
    <View
      accessibilityLabel="Cargando publicaciones"
      accessibilityRole="progressbar"
      style={styles.esqueleto}
    >
      {[0, 1].map((fila) => (
        <View key={fila} style={styles.esqueletoFila}>
          {[0, 1].map((i) => (
            <View key={i} style={styles.esqueletoTarjeta}>
              <Skeleton
                className="w-full rounded-3xl"
                style={styles.esqueletoFoto}
              />
              <Skeleton className="h-2.5 w-3/4 rounded-md" />
              <Skeleton className="h-2.5 w-2/5 rounded-md" />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  esqueleto: { marginTop: 14, gap: 18 },
  esqueletoFila: { flexDirection: "row", gap: 14 },
  esqueletoTarjeta: { flex: 1, gap: 8 },
  esqueletoFoto: { aspectRatio: 1 },
  /** Separación entre la tarjeta grande y las publicaciones de abajo */
  tarjetaGrande: { marginBottom: 22 },
});
