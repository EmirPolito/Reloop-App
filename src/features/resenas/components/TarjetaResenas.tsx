import { StyleSheet, View } from "react-native";

import { UserAvatar } from "@/components/ui/UserAvatar";
import { IconoEstrellaDetalle } from "@/features/marketplace/components/IconosDetalle";
import { coloresPedido } from "@/features/pedidos/colores";
import { INTER } from "@/features/perfil/editar/editarTema";
import { usePerfilDe } from "@/features/perfil/hooks/usePerfilDe";
import { useAppTheme } from "@/features/shared/AppThemeProvider";
import { Text } from "@/features/shared/Text";
import type { Resena } from "../formatoResena";

const AMARILLO = "#FFB800";
const LADO_AVATAR = 40;

/** Cinco estrellas con el icono de la app: amarillas las que alcanza, grises las demás */
function EstrellasIcono({
  valor,
  tamano,
  apagada,
}: {
  valor: number;
  tamano: number;
  apagada: string;
}) {
  const llenas = Math.round(valor);
  return (
    <View
      accessibilityLabel={`${valor.toFixed(1)} de 5 estrellas`}
      style={styles.estrellasFila}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <IconoEstrellaDetalle
          key={n}
          size={tamano}
          color={n <= llenas ? AMARILLO : apagada}
        />
      ))}
    </View>
  );
}

/**
 * Resumen: el promedio grande, sus estrellas y cuántas reseñas hay; debajo, una barra por
 * cada número de estrellas (5 a 1) con cuántas reseñas lo dieron.
 */
function ResumenResenas({
  resenas,
  promedio,
  total,
}: {
  resenas: readonly Resena[];
  promedio: number;
  total: number;
}) {
  const { isDark } = useAppTheme();
  const c = coloresPedido(isDark);
  const apagada = isDark ? "#4A4A4A" : "#D4D4D4";
  const pista = isDark ? "#2A2A2A" : "#EDEDED";
  // El reparto sale de las reseñas cargadas
  const conteo = [5, 4, 3, 2, 1].map((estrellas) => ({
    estrellas,
    cantidad: resenas.filter((r) => Math.round(r.estrellas) === estrellas)
      .length,
  }));
  return (
    <View
      accessibilityLabel={`${promedio.toFixed(1)} de 5 estrellas, ${total} ${total === 1 ? "reseña" : "reseñas"}`}
      style={styles.resumen}
    >
      <View style={styles.resumenArriba}>
        <Text style={[INTER.semibold, styles.promedio, { color: c.texto }]}>
          {promedio.toFixed(1)}
        </Text>
        <EstrellasIcono valor={promedio} tamano={16} apagada={apagada} />
        <Text style={[INTER.regular, styles.basado, { color: c.suave }]}>
          Basado en {total} {total === 1 ? "reseña" : "reseñas"}
        </Text>
      </View>
      <View style={[styles.separador, { backgroundColor: c.linea }]} />
      <View style={styles.barras}>
        {conteo.map((fila) => (
          <View key={fila.estrellas} style={styles.filaBarra}>
            <Text
              style={[INTER.regular, styles.numeroBarra, { color: c.suave }]}
            >
              {fila.estrellas}
            </Text>
            <View style={[styles.pista, { backgroundColor: pista }]}>
              <View
                style={[
                  styles.relleno,
                  {
                    width: `${resenas.length > 0 ? (fila.cantidad / resenas.length) * 100 : 0}%`,
                  },
                ]}
              />
            </View>
            <Text
              style={[INTER.regular, styles.cantidadBarra, { color: c.suave }]}
            >
              {fila.cantidad}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Una reseña: avatar, nombre, estrellas y fecha; debajo, lo que escribió */
function FilaResena({ resena }: { resena: Resena }) {
  const { isDark } = useAppTheme();
  const c = coloresPedido(isDark);
  const perfil = usePerfilDe(resena.autorId);
  const fecha = new Date(resena.creadaEn).toLocaleDateString([], {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return (
    <View style={styles.resena}>
      <UserAvatar
        photo={perfil?.photo ?? null}
        orb={perfil?.orb ?? null}
        name={perfil?.name ?? resena.autor}
        size={LADO_AVATAR}
      />
      <View style={styles.resenaTextos}>
        <Text
          numberOfLines={1}
          style={[INTER.semibold, styles.autor, { color: c.texto }]}
        >
          {perfil?.name ?? resena.autor}
        </Text>
        <View style={styles.estrellasFecha}>
          <EstrellasIcono
            valor={resena.estrellas}
            tamano={13}
            apagada={isDark ? "#4A4A4A" : "#D4D4D4"}
          />
          <Text style={[INTER.regular, styles.fecha, { color: c.suave }]}>
            {resena.estrellas} de 5 · {fecha}
          </Text>
        </View>
        {resena.texto ? (
          <Text style={[INTER.regular, styles.texto, { color: c.texto }]}>
            {resena.texto}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/**
 * Las reseñas de una publicación de venta o comida: el resumen con el reparto por estrellas y,
 * debajo, cada reseña (avatar, nombre, estrellas, fecha y lo que escribió).
 */
export function TarjetaResenas({
  resenas,
  promedio,
  total: totalGuardado,
}: {
  resenas: readonly Resena[];
  /** Promedio de la publicación (puede venir antes que las reseñas) */
  promedio?: number;
  /** Cuántas reseñas tiene la publicación (puede venir antes que las reseñas) */
  total?: number;
}) {
  const { isDark } = useAppTheme();
  const c = coloresPedido(isDark);
  const total = Math.max(totalGuardado ?? 0, resenas.length);

  return (
    <View style={styles.seccion}>
      <ResumenResenas
        resenas={resenas}
        promedio={total > 0 ? (promedio ?? 0) : 0}
        total={total}
      />

      {resenas.length > 0 ? (
        <View>
          {resenas.map((resena, i) => (
            <View key={resena.autorId}>
              {i > 0 ? (
                <View
                  style={[styles.separador, { backgroundColor: c.linea }]}
                />
              ) : null}
              <FilaResena resena={resena} />
            </View>
          ))}
        </View>
      ) : (
        <Text style={[INTER.regular, styles.vacio, { color: c.suave }]}>
          Aún no hay reseñas. Cuando alguien compre y califique, aquí verás su
          opinión.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  seccion: { gap: 16 },
  estrellasFila: { flexDirection: "row", gap: 3 },
  resumen: { gap: 14 },
  resumenArriba: { alignItems: "center", gap: 6 },
  promedio: { fontSize: 30, lineHeight: 36 },
  basado: { fontSize: 12 },
  separador: { height: StyleSheet.hairlineWidth },
  barras: { gap: 8 },
  filaBarra: { flexDirection: "row", alignItems: "center", gap: 12 },
  numeroBarra: { width: 10, fontSize: 12, textAlign: "right" },
  pista: { flex: 1, height: 6, borderRadius: 3, overflow: "hidden" },
  relleno: { height: "100%", borderRadius: 3, backgroundColor: "#FACC15" },
  cantidadBarra: { width: 28, fontSize: 12, textAlign: "right" },
  resena: { flexDirection: "row", gap: 12, paddingVertical: 14 },
  resenaTextos: { flex: 1, gap: 4 },
  autor: { fontSize: 14.5 },
  estrellasFecha: { flexDirection: "row", alignItems: "center", gap: 8 },
  fecha: { fontSize: 11.5 },
  texto: { fontSize: 13.5, lineHeight: 20, marginTop: 2 },
  vacio: { fontSize: 13.5, lineHeight: 20, textAlign: "center" },
});
