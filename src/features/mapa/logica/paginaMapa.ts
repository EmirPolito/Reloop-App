import { ORBES } from "@/constants/orbes";
import { optimizedImageUrl } from "@/lib/urlImagen";
import { getInitials } from "@/utils/texto";
import { LIMITES_VISTA } from "./campus";
import type { Coordenada } from "./geometria";
import { estiloCampus, FONDO_MAPA } from "../estiloCampus";
import { GIRO } from "./maqueta";
import type { PersonaMapa, PropsVistaMapa } from "./tiposVista";

export { FONDO_MAPA };

/** Lo que la página del mapa le avisa a la app */
export type MensajeMapa =
  | { tipo: "listo" }
  | { tipo: "error" }
  | { tipo: "persona"; uid: string }
  | { tipo: "mapa" };

type LngLat = [number, number];

export function lngLat(c: Coordenada): LngLat {
  return [c.longitude, c.latitude];
}

/** Lado de la foto: el mismo para todos, chico para que quepan muchos */
const LADO_AVATAR = 32;

function marcadorDe(persona: PersonaMapa, tipo: "persona" | "yo", elegida = false) {
  return {
    id: `${tipo}-${persona.uid}`,
    tipo,
    uid: persona.uid,
    lngLat: lngLat(persona.coordenada),
    nombre: persona.nombre,
    foto: optimizedImageUrl(persona.foto, LADO_AVATAR * 3),
    iniciales: getInitials(persona.nombre),
    orbe: persona.orbe === null ? null : (ORBES[persona.orbe] ?? ORBES[0]),
    elegida,
  };
}

/** Todo lo que se dibuja, listo para mandarlo a la página */
export function estadoDePagina({
  personas,
  yo,
  miPosicion,
  seleccionada,
  rutas,
  zona,
  margenSuperior,
  margenInferior,
  isDark,
}: Omit<PropsVistaMapa, "onSeleccionar" | "controlRef">) {
  return {
    oscuro: isDark,
    arriba: margenSuperior,
    abajo: margenInferior,
    foco: miPosicion ? lngLat(miPosicion) : null,
    zona: zona ? lngLat(zona) : null,
    rutas: rutas.map((r) => ({ uid: r.uid, puntos: r.puntos.map(lngLat), marcada: r.marcada })),
    marcadores: [
      ...personas.map((p) => marcadorDe(p, "persona", p.uid === seleccionada)),
      ...(yo ? [marcadorDe(yo, "yo")] : []),
    ],
  };
}

/** Toda la escuela a lo ancho de la pantalla */
const ZOOM_CAMPUS = 16.8;
const ZOOM_MINIMO = 16.6;
const ZOOM_MAXIMO = 19.8;

const CONFIG = {
  centro: [-94.40198, 18.04765],
  lado: LADO_AVATAR,
  zoomCampus: ZOOM_CAMPUS,
  zoomMaximo: ZOOM_MAXIMO,
  zoomMinimo: ZOOM_MINIMO,
  campus: { claro: estiloCampus("claro"), oscuro: estiloCampus("oscuro") },
  /** Zona de prueba: unos 200 m a los lados y más a lo alto, para que quepan los dos sobre la tarjeta */
  zoomZona: 16.6,
  zonaLng: 0.0018,
  zonaLat: 0.004,
  /** La escuela sale derecha con la pantalla */
  giro: GIRO,
  /** Zoom sobre mí: unos 90 m de ancho */
  zoomYo: 18.3,
  /** Con alguien a quien ir: lo que haga falta para ver el camino, entre estos dos */
  zoomRuta: [17.6, 19],
  /** Aquí el límite es de lo que se ve, no del centro */
  limites: [
    [LIMITES_VISTA.oeste, LIMITES_VISTA.sur],
    [LIMITES_VISTA.este, LIMITES_VISTA.norte],
  ],
};

/**
 * La página con el mapa (MapLibre, gratis y sin clave), con el estilo de `estiloCampus.ts`.
 * Recibe datos por `actualizar(estado)` y avisa con `MensajeMapa`. Los textos de las
 * personas se ponen siempre con `textContent`: nunca se interpretan como HTML.
 */
export const PAGINA_MAPA = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/maplibre-gl@5.6.0/dist/maplibre-gl.css" integrity="sha384-Nq6PQ+9vJPvw7U/VfDELyrWoGQMsy0gi6QShhaSrGzkpF5KkM40csg2leky+YMTd" crossorigin="anonymous">
<style>
  html, body, #mapa { margin: 0; width: 100%; height: 100%; overflow: hidden; background: transparent; }
  * { -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
  .persona { width: 38px; height: 38px; z-index: 2; }
  .persona.elegida { z-index: 3; }
  .yo { width: 38px; height: 38px; z-index: 4; pointer-events: none; }
  .pin { position: absolute; inset: 0; transition: transform .32s cubic-bezier(.3,1.4,.5,1), opacity .32s; animation: caer .42s cubic-bezier(.3,1.3,.5,1); }
  .elegida .pin { transform: scale(1.18); }
  /* Con alguien a quien ir, los demás se apartan: siguen ahí, en chico */
  .chico .pin { transform: scale(.46); opacity: .8; }
  .chico .cara span { display: none; }
  .chico[data-mas]::after { display: none; }
  @keyframes caer { from { transform: translateY(-14px) scale(.6); opacity: 0; } }
  .avatar { position: absolute; left: 0; top: 0; box-sizing: border-box; width: 38px; height: 38px; border-radius: 50%; border: 2.5px solid #fff; background: #fff; box-shadow: 0 1px 2px rgba(20,30,45,.12), 0 4px 12px rgba(20,30,45,.16); }
  .yo::before, .yo::after { content: ''; position: absolute; inset: -7px; border-radius: 50%; background: rgba(28,119,255,.14); }
  .yo::after { animation: pulso 2.4s ease-out infinite; }
  @keyframes pulso { from { transform: scale(.7); opacity: 1; } to { transform: scale(1.6); opacity: 0; } }
  .yo .pin { z-index: 1; }
  /* Varios en el mismo sitio: se ve uno con cuántos más hay */
  .oculto { visibility: hidden; }
  .persona[data-mas]::after { content: attr(data-mas); position: absolute; right: -8px; top: -7px; min-width: 18px; height: 18px; padding: 0 3px; box-sizing: border-box; border-radius: 999px; border: 1.5px solid #fff; background: #1F2937; color: #fff; font: 700 10px/15px -apple-system, Roboto, sans-serif; text-align: center; }
  .cara { position: relative; display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; border-radius: 50%; overflow: hidden; background: #E5E7EB; color: #101010; font-family: -apple-system, Roboto, sans-serif; font-weight: 600; }
  .cara img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  @media (prefers-reduced-motion: reduce) { .pin, .yo::after { animation: none; transition: none; } }
  /* Los créditos van bajo los botones de arriba: abajo los taparían las tarjetas */
  .maplibregl-ctrl-top-left { top: var(--arriba, 0); left: 6px; opacity: .6; font-size: 10px; }
</style>
</head>
<body>
<div id="mapa"></div>
<script>
  function avisar(m) { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(m)); }
</script>
<script src="https://unpkg.com/maplibre-gl@5.6.0/dist/maplibre-gl.js" integrity="sha384-GfxBM9x46BaAFxtCq39Fxir8fNZ4VDnwgfi6Kzi5/F1tAFsm0amuuV8kd+Pxzuf/" crossorigin="anonymous" onerror="avisar({tipo:'error'})"></script>
<script>
(function () {
  var C = ${JSON.stringify(CONFIG)};
  var mapa = null, estado = null, oscuro = null, zona = null, marcadores = {}, espera = null, cuadro = 0, rutaEn = 0, abajo = 0;
  // Lo mínimo que tarda un avatar en llegar a su nueva posición: algo más que un paso, para no detenerse
  var PASO_MS = 1100;

  // Quien pide menos movimiento ve las líneas quietas
  var quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function marcadorYo() {
    var m = estado.marcadores.find(function (m) { return m.tipo === 'yo'; });
    return m && marcadores[m.id];
  }

  // Junto a mí, un avatar queda pegado al mío y no encima: se calcula en la pantalla, a cualquier zoom
  var PEGADOS_PX = C.lado + 8;
  function separar() {
    var mio = marcadorYo();
    estado.rutas.forEach(function (r) {
      var suyo = marcadores['persona-' + r.uid];
      if (!mio || !suyo) return;
      var a = mio.marcador.getLngLat(), b = suyo.marcador.getLngLat();
      var pa = mapa.project(a), pb = mapa.project(b);
      var dx = pb.x - pa.x, dy = pb.y - pa.y, d = Math.hypot(dx, dy);
      // Bajo el margen de error del GPS ya están juntos: se van pegando entre los 10 y los 5 m
      var metros = a.distanceTo(b);
      var k = Math.min(1, Math.max(0, (metros - 5) / 5));
      var meta = r.marcada ? PEGADOS_PX + Math.max(0, d - PEGADOS_PX) * k : Math.max(d, PEGADOS_PX);
      var ux = d > 0.5 ? dx / d : 1, uy = d > 0.5 ? dy / d : 0;
      var empuje = Math.abs(meta - d) < 0.5 ? 0 : meta - d;
      suyo.marcador.setOffset([ux * empuje, uy * empuje]);
      suyo.cerca = r.marcada && metros < 10;
      var v = mapa.unproject([pa.x + ux * meta, pa.y + uy * meta]);
      suyo.visto = [v.lng, v.lat];
    });
    // Quien ya no tiene línea vuelve a su lugar exacto
    Object.keys(marcadores).forEach(function (id) {
      var m = marcadores[id];
      if (m.visto && !estado.rutas.some(function (r) { return 'persona-' + r.uid === id; })) {
        m.visto = null; m.cerca = false; m.marcador.setOffset([0, 0]);
      }
    });
  }

  // Dobla las esquinas en curva, como una ruta de navegación
  var CURVA_M = 5;
  function curvar(puntos) {
    var salida = [puntos[0]];
    for (var i = 1; i < puntos.length - 1; i++) {
      var p = puntos[i], a = puntos[i - 1], b = puntos[i + 1];
      var da = metrosEntre(p, a), db = metrosEntre(p, b);
      if (!da || !db) continue;
      var ka = Math.min(CURVA_M, da / 2) / da, kb = Math.min(CURVA_M, db / 2) / db;
      for (var j = 0; j <= 6; j++) {
        var t = j / 6, x = (1 - t) * (1 - t) * ka, y = t * t * kb;
        salida.push([p[0] + (a[0] - p[0]) * x + (b[0] - p[0]) * y, p[1] + (a[1] - p[1]) * x + (b[1] - p[1]) * y]);
      }
    }
    if (puntos.length > 1) salida.push(puntos[puntos.length - 1]);
    return salida;
  }

  function datosRuta() {
    var mio = marcadorYo();
    return {
      type: 'FeatureCollection',
      features: estado.rutas.map(function (r) {
        var suyo = marcadores['persona-' + r.uid];
        var puntos = r.puntos.slice();
        // Las dos puntas siguen a los avatares mientras se mueven
        if (mio) {
          var p = mio.marcador.getLngLat();
          if (suyo && suyo.cerca) puntos = [];
          puntos.unshift([p.lng, p.lat]);
        }
        if (suyo) {
          var q = suyo.marcador.getLngLat();
          puntos.push(suyo.cerca ? suyo.visto : [q.lng, q.lat]);
        }
        return { type: 'Feature', properties: { marcada: r.marcada }, geometry: { type: 'LineString', coordinates: dibujada(curvar(puntos)) } };
      })
    };
  }

  function estilo() { return C.campus[oscuro ? 'oscuro' : 'claro']; }

  // Se repite al cambiar entre claro y oscuro: cada estilo llega sin nuestras capas
  function ponerCapas() {
    if (mapa.getSource('ruta')) return;
    mapa.addSource('ruta', { type: 'geojson', tolerance: 0, data: datosRuta() });
    // Delgada y punteada: azul claro al elegir a alguien y azul cuando ya van a encontrarse
    [['ruta-previa', false], ['ruta-linea', true]].forEach(function (capa) {
      mapa.addLayer({ id: capa[0], type: 'line', source: 'ruta', filter: ['==', ['get', 'marcada'], capa[1]], layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-width': 3, 'line-dasharray': [1.5, 2.6], 'line-color': tinta(capa[1]) } }, 'nombres-calles');
    });
  }

  function tinta(marcada) {
    if (marcada) return 'rgb(28,119,255)';
    return oscuro ? 'rgb(62,104,168)' : 'rgb(138,184,255)';
  }

  // Una ruta nueva se dibuja de mí hacia la otra persona
  var DIBUJO_MS = 750, claveRuta = '', rutaDesde = 0;
  function dibujada(puntos) {
    var k = quieto ? 1 : Math.min(1, (performance.now() - rutaDesde) / DIBUJO_MS);
    if (k === 1 || puntos.length < 2) return puntos;
    var quedan = puntos.reduce(function (t, p, i) { return i ? t + metrosEntre(puntos[i - 1], p) : 0; }, 0) * (1 - Math.pow(1 - k, 3));
    var salida = [puntos[0]];
    for (var i = 1; i < puntos.length; i++) {
      var d = metrosEntre(puntos[i - 1], puntos[i]);
      if (quedan <= d) break;
      quedan -= d;
      salida.push(puntos[i]);
    }
    salida.push(masAdelante(puntos.slice(i - 1), quedan));
    return salida;
  }
  function dibujarRuta() {
    ponerRuta();
    if (performance.now() - rutaDesde < DIBUJO_MS) requestAnimationFrame(dibujarRuta);
    else ponerRuta();
  }
  function revisarRutas() {
    var clave = estado.rutas.map(function (r) { return r.uid + r.marcada; }).join();
    if (clave === claveRuta) return false;
    claveRuta = clave; rutaDesde = performance.now();
    // Con alguien a quien ir, la cámara vuelve conmigo
    if (estado.rutas.length) siguiendo = true;
    return true;
  }

  // Arranca y frena suave
  function suave(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function parejo(t) { return t; }
  function metrosEntre(a, b) { return new maplibregl.LngLat(a[0], a[1]).distanceTo(new maplibregl.LngLat(b[0], b[1])); }

  // El punto del camino a tantos metros de su inicio
  function masAdelante(puntos, metros) {
    for (var i = 1; i < puntos.length; i++) {
      var a = puntos[i - 1], b = puntos[i], d = metrosEntre(a, b);
      if (metros <= d && d > 0) return [a[0] + (b[0] - a[0]) * metros / d, a[1] + (b[1] - a[1]) * metros / d];
      metros -= d;
    }
    return puntos[puntos.length - 1];
  }

  // La cámara va conmigo, como al navegar: yo abajo y el camino hacia el frente. Sin nadie a quien
  // ir, quedo al centro. Mover el mapa con el dedo la suelta; el botón de ubicarme la regresa.
  var siguiendo = true, rumbo = null, vista = '';
  function seguir(dura, ritmo) {
    var yo = estado.foco;
    if (!siguiendo || !yo) return;
    if (!zona && (yo[0] < C.limites[0][0] || yo[0] > C.limites[1][0] || yo[1] < C.limites[0][1] || yo[1] > C.limites[1][1])) return;
    var elegida = estado.marcadores.find(function (m) { return m.elegida; });
    var ruta = (elegida && estado.rutas.find(function (r) { return r.uid === elegida.uid; })) || estado.rutas[0];
    var alto = mapa.getContainer().clientHeight, libre = alto - estado.arriba - estado.abajo;
    var zoom = C.zoomYo, y = estado.arriba + libre / 2;
    if (ruta) {
      var lejos = metrosEntre(yo, ruta.puntos[ruta.puntos.length - 1]);
      var largo = ruta.puntos.reduce(function (t, p, i) { return i ? t + metrosEntre(ruta.puntos[i - 1], p) : 0; }, 0);
      // Ya juntos no se gira más; y solo con una vuelta de verdad, para que no tiemble
      if (lejos > 8) {
        var f = masAdelante(ruta.puntos, Math.max(25, largo * 0.35));
        var nuevo = Math.atan2((f[0] - yo[0]) * Math.cos(yo[1] * Math.PI / 180), f[1] - yo[1]) * 180 / Math.PI;
        if (rumbo === null || Math.abs((nuevo - rumbo + 540) % 360 - 180) > 15) rumbo = nuevo;
      }
      zoom = Math.max(C.zoomRuta[0], Math.min(C.zoomRuta[1], Math.log2(Math.max(80, libre - 150) / Math.max(1, lejos) * 74420)));
      y = alto - estado.abajo - 75;
    } else rumbo = null;
    var giro = rumbo === null ? (zona ? 0 : C.giro) : rumbo;
    var clave = [yo, zoom.toFixed(2), giro.toFixed(1), Math.round(y)].join();
    if (clave === vista) return;
    vista = clave;
    mapa.easeTo({ center: yo, zoom: zoom, bearing: giro, offset: [0, y - alto / 2], duration: quieto ? 0 : dura, easing: ritmo });
  }

  // Los vendedores que se taparían se juntan en uno; muy de cerca se abren en abanico.
  // Quien está elegido o viene en camino se ve siempre.
  function agrupar() {
    var grupos = [];
    var abanico = mapa.getZoom() > C.zoomMaximo - 1;
    estado.marcadores.forEach(function (m) {
      var suyo = marcadores[m.id];
      if (!suyo || m.tipo !== 'persona' || m.elegida || estado.rutas.some(function (r) { return r.uid === m.uid; })) return;
      var p = mapa.project(suyo.marcador.getLngLat());
      var grupo = grupos.find(function (g) { return Math.hypot(g.p.x - p.x, g.p.y - p.y) < C.lado; });
      if (grupo) grupo.otros.push(suyo); else grupos.push({ p: p, primero: suyo, otros: [] });
    });
    grupos.forEach(function (g) {
      var el = g.primero.marcador.getElement();
      if (g.otros.length && !abanico) el.setAttribute('data-mas', '+' + g.otros.length); else el.removeAttribute('data-mas');
      el.classList.remove('oculto');
      g.primero.marcador.setOffset([0, 0]);
      g.otros.forEach(function (m, i) {
        var suyo = m.marcador.getElement();
        suyo.removeAttribute('data-mas');
        suyo.classList.toggle('oculto', !abanico);
        // Anillos de seis, doce... alrededor del primero
        var anillo = 1, lugar = i;
        while (lugar >= anillo * 6) { lugar -= anillo * 6; anillo++; }
        var giro = lugar / (anillo * 6) * 2 * Math.PI;
        var radio = abanico ? anillo * (C.lado + 8) : 0;
        m.marcador.setOffset([Math.cos(giro) * radio, Math.sin(giro) * radio]);
      });
    });
  }

  function avatar(m) {
    var el = document.createElement('div');
    el.className = m.tipo;
    el.setAttribute('aria-label', m.tipo === 'yo' ? 'Tu ubicación' : m.nombre);
    var pin = document.createElement('div'), foto = document.createElement('div');
    pin.className = 'pin';
    foto.className = 'avatar';
    pin.appendChild(foto);
    var cara = document.createElement('div');
    cara.className = 'cara';
    cara.style.fontSize = (C.lado * (m.orbe ? 0.4 : 0.36)) + 'px';
    var letra = document.createElement('span');
    letra.textContent = m.orbe ? m.iniciales.charAt(0) : m.iniciales;
    cara.appendChild(letra);
    if (m.orbe) {
      cara.style.color = m.orbe.texto;
      cara.style.background = 'radial-gradient(circle at 28% 22%, rgba(255,255,255,.28), transparent 46%), radial-gradient(circle at 54% 58%, ' + m.orbe.profundo + ', ' + m.orbe.medio + ' 42%, ' + m.orbe.claro + ' 88%)';
    }
    if (m.foto) {
      var img = document.createElement('img');
      img.onerror = function () { img.remove(); };
      img.src = m.foto;
      cara.appendChild(img);
    }
    foto.appendChild(cara);
    el.appendChild(pin);
    if (m.tipo === 'persona') {
      el.addEventListener('click', function (e) {
        e.stopPropagation();
        // Un grupo se abre acercándose
        if (el.hasAttribute('data-mas')) { siguiendo = false; mapa.easeTo({ center: marcadores[m.id].marcador.getLngLat(), zoom: mapa.getZoom() + 1.4, duration: 450 }); }
        else avisar({ tipo: 'persona', uid: m.uid });
      });
    }
    return el;
  }

  function soltar(uid) {
    var m = marcadores['persona-' + uid];
    if (!m) return;
    m.marcador.getElement().classList.remove('oculto');
    m.marcador.getElement().removeAttribute('data-mas');
    m.marcador.setOffset([0, 0]);
  }

  function ponerRuta() {
    var fuente = mapa.getSource('ruta');
    if (fuente) fuente.setData(datosRuta());
  }

  // Un solo bucle mueve todos los avatares, y solo mientras alguno avanza
  function animar(ahora) {
    var sigue = false;
    Object.keys(marcadores).forEach(function (id) {
      var m = marcadores[id];
      if (!m.hacia) return;
      var k = Math.min(1, Math.max(0, (ahora - m.inicio) / m.dura));
      m.marcador.setLngLat([m.desde[0] + (m.hacia[0] - m.desde[0]) * k, m.desde[1] + (m.hacia[1] - m.desde[1]) * k]);
      if (k < 1) sigue = true; else m.hacia = null;
    });
    agrupar();
    separar();
    if (estado.rutas.length && (!sigue || ahora - rutaEn > 60)) { rutaEn = ahora; ponerRuta(); }
    cuadro = sigue ? requestAnimationFrame(animar) : 0;
  }

  function mover(m, posicion) {
    if (m.hacia && m.hacia[0] === posicion[0] && m.hacia[1] === posicion[1]) return;
    var p = m.marcador.getLngLat();
    var lejos = Math.abs(p.lng - posicion[0]) + Math.abs(p.lat - posicion[1]);
    // Un salto grande (cambió de lugar, no caminó) no se anima
    if (lejos === 0 || lejos > 0.003) { m.hacia = null; m.marcador.setLngLat(posicion); return; }
    m.desde = [p.lng, p.lat];
    m.hacia = posicion;
    // Con el GPS real pasan varios segundos entre lecturas: se reparte el avance entre ellas
    var ahora = performance.now();
    m.dura = Math.min(3500, Math.max(PASO_MS, ahora - (m.inicio || ahora)));
    m.inicio = ahora;
    if (!cuadro) cuadro = requestAnimationFrame(animar);
  }

  function ponerMarcadores() {
    var vistos = {};
    function poner(id, posicion, firma, crear) {
      vistos[id] = true;
      var previo = marcadores[id];
      if (previo && previo.firma === firma) { mover(previo, posicion); return; }
      if (previo) previo.marcador.remove();
      marcadores[id] = { firma: firma, marcador: new maplibregl.Marker({ element: crear(), subpixelPositioning: true }).setLngLat(posicion).addTo(mapa) };
    }
    estado.marcadores.forEach(function (m) {
      var firma = JSON.stringify([m.nombre, m.foto, m.orbe]);
      poner(m.id, m.lngLat, firma, function () { return avatar(m); });
      var el = marcadores[m.id].marcador.getElement();
      el.classList.toggle('elegida', m.elegida);
      el.classList.toggle('chico', m.tipo === 'persona' && estado.rutas.length > 0 && !m.elegida && !estado.rutas.some(function (r) { return r.uid === m.uid; }));
    });
    Object.keys(marcadores).forEach(function (id) {
      if (!vistos[id]) { marcadores[id].marcador.remove(); delete marcadores[id]; }
    });
  }

  // Se leen unos segundos y se pliegan en su botón
  function plegarCreditos() {
    var creditos = document.querySelector('.maplibregl-ctrl-attrib');
    if (creditos) { creditos.classList.remove('maplibregl-compact-show'); creditos.removeAttribute('open'); }
  }

  function crearMapa() {
    mapa = new maplibregl.Map({
      container: 'mapa',
      style: estilo(),
      center: C.centro, zoom: C.zoomCampus, minZoom: C.zoomMinimo, maxZoom: C.zoomMaximo, maxBounds: C.limites,
      // Plano y derecho con la cuadrícula de la escuela; se gira con dos dedos
      bearing: estado.zona ? 0 : C.giro,
      maxPitch: 0, touchPitch: false, pitchWithRotate: false,
      attributionControl: false
    });
    mapa.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: estado.zona ? '' : 'Campus trazado sobre imágenes © Esri, Vantor' }), 'top-left');
    mapa.on('style.load', ponerCapas);
    mapa.once('load', function () {
      clearTimeout(espera);
      avisar({ tipo: 'listo' });
      setTimeout(plegarCreditos, 5000);
    });
    mapa.on('move', function () {
      agrupar();
      separar();
      // La punta de la línea sigue al avatar pegado
      if (Object.keys(marcadores).some(function (id) { return marcadores[id].cerca; })) ponerRuta();
    });
    ['dragstart', 'zoomstart', 'rotatestart'].forEach(function (gesto) {
      mapa.on(gesto, function (e) { if (e.originalEvent) siguiendo = false; });
    });
    mapa.on('click', function () { avisar({ tipo: 'mapa' }); });
    espera = setTimeout(function () { avisar({ tipo: 'error' }); }, 20000);
  }

  // Cambia el mapa del campus a la zona de prueba
  function ponerZona() {
    var z = estado.zona;
    if (!z || (zona && zona[0] === z[0] && zona[1] === z[1])) return;
    zona = z;
    mapa.setMaxBounds(null);
    mapa.setMinZoom(C.zoomZona);
    mapa.jumpTo({ center: z, zoom: C.zoomZona + 0.6 });
    mapa.setMaxBounds([[z[0] - C.zonaLng, z[1] - C.zonaLat], [z[0] + C.zonaLng, z[1] + C.zonaLat]]);
  }

  window.actualizar = function (nuevo) {
    if (!window.maplibregl) return;
    estado = nuevo;
    var primera = !mapa, abajoAntes = abajo;
    abajo = nuevo.abajo;
    var cambioTema = oscuro !== nuevo.oscuro;
    oscuro = nuevo.oscuro;
    try {
      if (!mapa) crearMapa();
      else if (cambioTema) mapa.setStyle(estilo(), { diff: false });
      document.documentElement.style.setProperty('--arriba', nuevo.arriba + 'px');
      ponerZona();
      var otraRuta = revisarRutas();
      ponerMarcadores();
      estado.rutas.forEach(function (r) { soltar(r.uid); });
      agrupar();
      separar();
      if (otraRuta) dibujarRuta();
      else if (!cambioTema) ponerRuta();
      // Al caminar, la cámara avanza al mismo paso que mi avatar
      var mio = marcadorYo();
      if (primera) seguir(0);
      else if (otraRuta || abajo !== abajoAntes) seguir(1000, suave);
      else seguir(mio && mio.hacia ? mio.dura : PASO_MS, parejo);
    } catch (e) { avisar({ tipo: 'error' }); }
  };
  window.seguirme = function () { if (!mapa) return; siguiendo = true; vista = ''; seguir(800, suave); };
  window.verCampus = function () { if (!mapa) return; siguiendo = false; mapa.easeTo({ center: zona || C.centro, zoom: zona ? C.zoomZona : C.zoomCampus, bearing: zona ? 0 : C.giro, duration: 900, easing: suave }); };
  window.encuadrar = function (caja, margen) { if (!mapa) return; siguiendo = false; mapa.fitBounds(caja, { padding: margen, bearing: mapa.getBearing(), maxZoom: C.zoomRuta[1], duration: 1000, easing: suave }); };
})();
</script>
</body>
</html>`;
