import type { ReactNode } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import type { SharedValue } from "react-native-reanimated";

import { PressableScale } from "@/components/PresionableEscala";
import { PremiumBadge } from "@/components/ui/InsigniaPremium";
import { UserAvatar } from "@/components/ui/AvatarUsuario";
import { IconoEstrella } from "@/components/iconos/iconosPublicacion";
import { Text } from "@/components/ui/Texto";
import { PerfilAvatar } from "./components/PerfilAvatar";
import { LADO_AVATAR, fondoPerfil } from "./logica/estilos";
import { usePerfilesDe } from "./hooks/usePerfilDe";
import { IconoPerfil, IconoPublicaciones } from "@/components/iconos/iconosApp";
import { DESCRIPCION_POR_DEFECTO, type DatosPerfil } from "./logica/temasPerfil";

/** Cuánto sube el avatar sobre la portada (menos = más abajo) */
export const SOLAPE_AVATAR = 108;
/** Borde del color de la pantalla alrededor del avatar */
export const BORDE_AVATAR = 4;
/** Cuántos círculos caben en las fotos encimadas de seguidores */
const CIRCULOS_SEGUIDORES = 4;
const LADO_SEGUIDOR = 34;

/** Formatea números grandes estilo red social: 12.6k, 1.2M */
export function formatearNumero(valor: number): string {
  if (valor >= 1_000_000) {
    const v = (valor / 1_000_000).toFixed(1);
    return `${v.endsWith(".0") ? v.slice(0, -2) : v}M`;
  }
  if (valor >= 1_000) {
    const v = (valor / 1_000).toFixed(1);
    return `${v.endsWith(".0") ? v.slice(0, -2) : v}k`;
  }
  return String(valor);
}

/** Avatar, nombre y descripción, centrados (también la vista previa de Editar perfil) */
export function IdentidadPerfil({
  profile,
  isDark,
  placeholder,
  premium,
  onLayoutNombre,
}: {
  profile: DatosPerfil;
  isDark: boolean;
  placeholder: "icono" | "iniciales";
  premium: boolean;
  onLayoutNombre?: (e: LayoutChangeEvent) => void;
}) {
  const colorTexto = isDark ? "#F1F5F9" : "#101010";
  const ladoMarco = LADO_AVATAR + BORDE_AVATAR * 2;

  return (
    <View style={estilos.identidad}>
      <View
        style={{
          width: ladoMarco,
          height: ladoMarco,
          borderRadius: ladoMarco / 2,
          padding: BORDE_AVATAR,
          backgroundColor: fondoPerfil(isDark),
        }}
      >
        <View style={estilos.avatar}>
          <PerfilAvatar
            photo={profile.photo}
            orb={profile.orb}
            color={profile.color}
            name={profile.name}
            placeholder={placeholder}
          />
        </View>
      </View>

      <View style={estilos.filaNombre} onLayout={onLayoutNombre}>
        <Text numberOfLines={2} style={[estilos.nombre, { color: colorTexto }]}>
          {profile.name}
        </Text>
        {premium ? (
          <PremiumBadge size={24} style={estilos.insigniaNombre} />
        ) : null}
      </View>

      <Text style={[estilos.descripcion, { color: colorTexto }]}>
        {profile.description.trim() || DESCRIPCION_POR_DEFECTO}
      </Text>
    </View>
  );
}

/**
 * Debajo de la portada: avatar, nombre, descripción, las tres píldoras (posts, valoración y
 * seguidores), las fotos de los seguidores y las acciones. Avisa dónde termina el nombre para
 * que el título pequeño del header entre justo cuando el grande pasa por debajo.
 */
export function InformacionPerfil({
  profile,
  isDark,
  placeholder,
  premium,
  stats,
  acciones,
  onSeguidores,
  altoPortada,
  finNombre,
}: {
  profile: DatosPerfil;
  isDark: boolean;
  placeholder: "icono" | "iniciales";
  premium: boolean;
  stats: {
    publicaciones: number;
    seguidores: number;
    seguidoresIds: string[];
    seguidosIds: string[];
    reputacion: string;
  };
  acciones?: ReactNode;
  onSeguidores?: () => void;
  altoPortada: number;
  finNombre: SharedValue<number>;
}) {
  const colorTexto = isDark ? "#F1F5F9" : "#101010";
  const fondoPildora = { backgroundColor: isDark ? "#ffffff17" : "#EDEDEF" };
  const textoPildora = [estilos.textoPildora, { color: colorTexto }];

  return (
    <>
      <IdentidadPerfil
        profile={profile}
        isDark={isDark}
        placeholder={placeholder}
        premium={premium}
        onLayoutNombre={(e) => {
          const { y, height } = e.nativeEvent.layout;
          // La identidad empieza antes de que termine la portada
          finNombre.set(
            altoPortada - SOLAPE_AVATAR - BORDE_AVATAR + y + height,
          );
        }}
      />

      <View style={estilos.stats}>
        <View style={[estilos.pildora, fondoPildora]}>
          <IconoPublicaciones size={15} color={colorTexto} />
          <Text style={textoPildora}>
            {formatearNumero(stats.publicaciones)}{" "}
            {stats.publicaciones === 1 ? "post" : "posts"}
          </Text>
        </View>
        <View style={[estilos.pildora, fondoPildora]}>
          <IconoEstrella size={14} color={colorTexto} />
          <Text style={textoPildora}>{stats.reputacion} valoración</Text>
        </View>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Ver seguidores y seguidos"
          disabled={!onSeguidores}
          onPress={onSeguidores}
          scaleTo={0.96}
          hitSlop={8}
          style={[estilos.pildora, fondoPildora]}
        >
          <IconoPerfil size={15} color={colorTexto} />
          <Text style={textoPildora}>
            {formatearNumero(stats.seguidores)}{" "}
            {stats.seguidores === 1 ? "seguidor" : "seguidores"}
          </Text>
        </PressableScale>
      </View>

      <View style={estilos.grupos}>
        <GrupoPersonas
          titulo="Seguidores"
          ids={stats.seguidoresIds}
          isDark={isDark}
          onPress={onSeguidores}
        />
        <GrupoPersonas
          titulo="Seguidos"
          ids={stats.seguidosIds}
          isDark={isDark}
          onPress={onSeguidores}
        />
      </View>

      {acciones ? <View style={estilos.acciones}>{acciones}</View> : null}
    </>
  );
}

/**
 * Fotos encimadas con su nombre debajo (Seguidores o Seguidos): hasta cuatro; si hay más, el
 * último círculo dice cuántos faltan ("+5"). Sin nadie, un círculo vacío. Al tocarlas abre la
 * lista completa.
 */
function GrupoPersonas({
  titulo,
  ids,
  isDark,
  onPress,
}: {
  titulo: string;
  ids: string[];
  isDark: boolean;
  onPress?: () => void;
}) {
  const visibles = ids.slice(
    0,
    ids.length > CIRCULOS_SEGUIDORES
      ? CIRCULOS_SEGUIDORES - 1
      : CIRCULOS_SEGUIDORES,
  );
  const restantes = ids.length - visibles.length;
  const perfiles = usePerfilesDe(visibles);
  const borde = { borderColor: fondoPerfil(isDark) };
  const relleno = { backgroundColor: isDark ? "#2A2A2A" : "#EDEDEF" };

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${titulo}: ${ids.length}`}
      disabled={!onPress}
      onPress={onPress}
      scaleTo={0.96}
      style={estilos.grupo}
    >
      <View style={estilos.apilados}>
        {ids.length === 0 ? (
          <View style={[estilos.seguidor, estilos.circulo, borde, relleno]}>
            <IconoPerfil size={18} color="#9CA3AF" />
          </View>
        ) : null}
        {visibles.map((id, i) => {
          const perfil = perfiles.get(id);
          return (
            <View
              key={id}
              style={[estilos.seguidor, borde, i > 0 && estilos.encimado]}
            >
              <UserAvatar
                photo={perfil?.photo ?? null}
                orb={perfil?.orb ?? null}
                name={perfil?.name ?? "Usuario"}
                size={LADO_SEGUIDOR}
              />
            </View>
          );
        })}
        {restantes > 0 ? (
          <View
            style={[
              estilos.seguidor,
              estilos.encimado,
              estilos.circulo,
              borde,
              relleno,
            ]}
          >
            <Text
              style={[
                estilos.textoRestantes,
                { color: isDark ? "#F1F5F9" : "#101010" },
              ]}
            >
              +{formatearNumero(restantes)}
            </Text>
          </View>
        ) : null}
      </View>
      <Text
        style={[estilos.tituloGrupo, { color: isDark ? "#F1F5F9" : "#101010" }]}
      >
        {titulo}
      </Text>
    </PressableScale>
  );
}

const estilos = StyleSheet.create({
  identidad: {
    marginTop: -SOLAPE_AVATAR - BORDE_AVATAR,
    alignItems: "center",
    paddingHorizontal: 32,
  },
  avatar: {
    width: LADO_AVATAR,
    height: LADO_AVATAR,
    borderRadius: LADO_AVATAR / 2,
    overflow: "hidden",
  },
  filaNombre: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 4,
  },
  nombre: {
    flexShrink: 1,
    textAlign: "center",
    fontFamily: "Inter_600SemiBold",
    fontSize: 19,
    letterSpacing: -0.4,
    lineHeight: 26,
  },
  insigniaNombre: { marginTop: 1.55, marginLeft: -4 },
  descripcion: {
    textAlign: "center",
    fontFamily: "Inter_400Regular",
    fontSize: 14.5,
    lineHeight: 20,
    marginTop: 4,
  },
  stats: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
    marginTop: 14,
    paddingHorizontal: 12,
  },
  pildora: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    height: 26,
    paddingHorizontal: 10,
    borderRadius: 13,
  },
  textoPildora: { fontFamily: "Inter_500Medium", fontSize: 12 },
  grupos: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 32,
    marginTop: 16,
  },
  grupo: { alignItems: "center", gap: 6 },
  apilados: { flexDirection: "row", alignItems: "center" },
  tituloGrupo: { fontFamily: "Inter_500Medium", fontSize: 13 },
  seguidor: { borderWidth: 2, borderRadius: LADO_SEGUIDOR },
  encimado: { marginLeft: -11 },
  circulo: {
    width: LADO_SEGUIDOR + 4,
    height: LADO_SEGUIDOR + 4,
    alignItems: "center",
    justifyContent: "center",
  },
  textoRestantes: { fontFamily: "Inter_600SemiBold", fontSize: 12 },
  // Mensaje y Seguir: uno junto al otro y del mismo ancho
  acciones: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
    paddingHorizontal: 16,
  },
});
