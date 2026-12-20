import { memo } from "react";
import { View } from "react-native";

import { PortadaPerfil } from "../1-portada";
import { IdentidadPerfil } from "../3-informacion";
import type { DatosPerfil } from "../logica/temasPerfil";

/**
 * Vista previa del perfil en tiempo real: la misma cabecera del perfil (portada, avatar,
 * nombre y descripción), sin scroll. Recibe los datos ya con los cambios en curso.
 */
export const VistaPreviaPerfil = memo(function VistaPreviaPerfil({
  profile,
  isDark,
  premium,
}: {
  profile: DatosPerfil;
  isDark: boolean;
  /** Membresía Premium vigente: muestra la insignia junto al nombre */
  premium: boolean;
}) {
  return (
    <View>
      <PortadaPerfil cover={profile.cover} isDark={isDark} />
      <IdentidadPerfil
        profile={profile}
        isDark={isDark}
        placeholder="icono"
        premium={premium}
      />
    </View>
  );
});
