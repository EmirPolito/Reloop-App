import * as ImagePicker from "expo-image-picker";
import { useCallback, useState } from "react";
import { Linking, Platform } from "react-native";

import { showAlert } from "@/utils/alertas";

const SQUARE_IMAGE_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ["images"],
  allowsEditing: true,
  aspect: [1, 1],
  quality: 0.85,
};

const COVER_IMAGE_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ["images"],
  allowsEditing: true,
  aspect: [4, 3],
  quality: 0.85,
};

const SQUARE_CAMERA_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ["images"],
  allowsEditing: true,
  aspect: [1, 1],
  quality: 0.85,
};

const GALLERY_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ["images"],
  allowsMultipleSelection: true,
  quality: 0.8,
};

/**
 * Fotos de una publicación: varias a la vez, sin recortar y sin volver a comprimir aquí
 * (al subirlas, `shrinkImage` ya las reduce). Así se eligen en un solo paso y rápido.
 */
const POST_GALLERY_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ["images"],
  allowsMultipleSelection: true,
  orderedSelection: true,
  quality: 1,
};

const SINGLE_GALLERY_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ["images"],
  quality: 0.8,
};

async function ensureLibraryPermission(): Promise<boolean> {
  if (Platform.OS === "web") return true;
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    avisarPermiso(
      "Permite el acceso a tus fotos para elegir una imagen.",
      permission.canAskAgain,
    );
  }
  return permission.granted;
}

async function ensureCameraPermission(): Promise<boolean> {
  if (Platform.OS === "web") return true;
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    avisarPermiso(
      "Permite el acceso a la cámara para tomar una foto.",
      permission.canAskAgain,
    );
  }
  return permission.granted;
}

/** Aviso de permiso negado: si el sistema ya no vuelve a preguntar, ofrece abrir los ajustes */
function avisarPermiso(mensaje: string, puedePreguntar: boolean): void {
  showAlert(
    "Permiso necesario",
    puedePreguntar
      ? mensaje
      : `${mensaje} Actívalo en los ajustes de tu teléfono.`,
    puedePreguntar
      ? undefined
      : [
          { text: "Cancelar", style: "cancel" },
          { text: "Abrir ajustes", onPress: () => void Linking.openSettings() },
        ],
  );
}

function showGalleryError(error: unknown): void {
  showAlert("No se pudo abrir la galería", String(error));
}

/**
 * Acceso a la galería (y a la cámara, para la portada) del dispositivo. Centraliza permisos, opciones y errores
 * para que las pantallas solo pidan "una foto cuadrada" o "varias fotos".
 */
export function useImagePicker() {
  const [isPicking, setIsPicking] = useState(false);

  /** Una foto recortada en 1:1 (perfil y publicaciones). `null` si se cancela. */
  const pickSquareImage = useCallback(async (): Promise<string | null> => {
    setIsPicking(true);
    try {
      if (!(await ensureLibraryPermission())) return null;
      const result =
        await ImagePicker.launchImageLibraryAsync(SQUARE_IMAGE_OPTIONS);
      return result.canceled ? null : (result.assets[0]?.uri ?? null);
    } catch (error) {
      showGalleryError(error);
      return null;
    } finally {
      setIsPicking(false);
    }
  }, []);

  /**
   * Hasta `limite` fotos de la galería para una publicación, en el orden en que se tocaron.
   * La galería del sistema no pide permiso para elegir fotos, así que se abre directo.
   */
  const pickPostImages = useCallback(
    async (limite: number): Promise<string[]> => {
      setIsPicking(true);
      try {
        const result = await ImagePicker.launchImageLibraryAsync({
          ...POST_GALLERY_OPTIONS,
          allowsMultipleSelection: limite > 1,
          selectionLimit: limite,
        });
        return result.canceled
          ? []
          : result.assets
              .map((asset) => asset.uri)
              .filter(Boolean)
              .slice(0, limite);
      } catch (error) {
        showGalleryError(error);
        return [];
      } finally {
        setIsPicking(false);
      }
    },
    [],
  );

  /** Una foto horizontal (4:3) para la portada del perfil. `null` si se cancela. */
  const pickCoverImage = useCallback(async (): Promise<string | null> => {
    setIsPicking(true);
    try {
      if (!(await ensureLibraryPermission())) return null;
      const result =
        await ImagePicker.launchImageLibraryAsync(COVER_IMAGE_OPTIONS);
      return result.canceled ? null : (result.assets[0]?.uri ?? null);
    } catch (error) {
      showGalleryError(error);
      return null;
    } finally {
      setIsPicking(false);
    }
  }, []);

  /** Foto horizontal (4:3) tomada con la cámara, para la portada. `null` si se cancela. */
  const takeCoverPhoto = useCallback(async (): Promise<string | null> => {
    setIsPicking(true);
    try {
      if (!(await ensureCameraPermission())) return null;
      const result = await ImagePicker.launchCameraAsync(COVER_IMAGE_OPTIONS);
      return result.canceled ? null : (result.assets[0]?.uri ?? null);
    } catch (error) {
      showAlert("No se pudo abrir la cámara", String(error));
      return null;
    } finally {
      setIsPicking(false);
    }
  }, []);

  /** Una foto cuadrada tomada con la cámara, para una publicación. */
  const takeSquarePhoto = useCallback(async (): Promise<string | null> => {
    setIsPicking(true);
    try {
      if (!(await ensureCameraPermission())) return null;
      const result = await ImagePicker.launchCameraAsync(SQUARE_CAMERA_OPTIONS);
      return result.canceled ? null : (result.assets[0]?.uri ?? null);
    } catch (error) {
      showAlert("No se pudo abrir la cámara", String(error));
      return null;
    } finally {
      setIsPicking(false);
    }
  }, []);

  /** Una foto sin recortar, con sus medidas, para ajustarla después en la app. `null` si se cancela. */
  const pickImageWithSize = useCallback(async (): Promise<{
    uri: string;
    width: number;
    height: number;
  } | null> => {
    setIsPicking(true);
    try {
      if (!(await ensureLibraryPermission())) return null;
      const result = await ImagePicker.launchImageLibraryAsync(
        SINGLE_GALLERY_OPTIONS,
      );
      const asset = result.canceled ? undefined : result.assets[0];
      return asset
        ? { uri: asset.uri, width: asset.width, height: asset.height }
        : null;
    } catch (error) {
      showGalleryError(error);
      return null;
    } finally {
      setIsPicking(false);
    }
  }, []);

  /** Varias fotos sin recortar (chat). Si la selección múltiple falla, pide una sola. */
  const pickImages = useCallback(async (): Promise<string[]> => {
    setIsPicking(true);
    try {
      if (!(await ensureLibraryPermission())) return [];
      try {
        const result =
          await ImagePicker.launchImageLibraryAsync(GALLERY_OPTIONS);
        return result.canceled
          ? []
          : result.assets.map((asset) => asset.uri).filter(Boolean);
      } catch (error) {
        console.warn("No se pudo abrir la selección múltiple:", error);
        const result = await ImagePicker.launchImageLibraryAsync(
          SINGLE_GALLERY_OPTIONS,
        );
        return result.canceled
          ? []
          : result.assets.slice(0, 1).map((asset) => asset.uri);
      }
    } catch (error) {
      showGalleryError(error);
      return [];
    } finally {
      setIsPicking(false);
    }
  }, []);

  return {
    isPicking,
    pickSquareImage,
    pickPostImages,
    pickCoverImage,
    takeCoverPhoto,
    takeSquarePhoto,
    pickImageWithSize,
    pickImages,
  };
}
