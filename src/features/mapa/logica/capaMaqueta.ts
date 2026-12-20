/**
 * Dibuja la maqueta (`maqueta.ts`) en 3D dentro de MapLibre, con WebGL 2 y sin librerías: cada
 * material tiene su textura calculada (pasto, concreto, lámina, teja, ladrillo, vidrio) y el sol
 * proyecta sombras de verdad. Es el código que corre en la página del mapa: define
 * `capaMaqueta(datos, oscuro)`.
 */
export const CODIGO_MAQUETA = `
  // La luz viene del sureste y de arriba (en la cuadrícula de la escuela)
  var LUZ = [0.5, -0.55, 0.67];
  var PASTO = 1, ASFALTO = 2, CONCRETO = 3, APLANADO = 4, LADRILLO = 5, LAMINA = 6, TEJA = 7, VIDRIO = 8, TIERRA = 9, CANCHA = 10, SETO = 11, PANEL = 12;

  var VERTICES = [
    '#version 300 es',
    'in vec3 a_pos, a_normal, a_color; in vec2 a_tex; in float a_mat;',
    'uniform mat4 u_matriz, u_sol;',
    'out vec3 v_pos, v_normal, v_color; out vec2 v_tex; out float v_mat; out vec4 v_sol;',
    'void main() {',
    '  v_pos = a_pos; v_normal = a_normal; v_color = a_color; v_tex = a_tex; v_mat = a_mat;',
    '  v_sol = u_sol * vec4(a_pos + a_normal * 0.12, 1.0);',
    '  gl_Position = u_matriz * vec4(a_pos, 1.0);',
    '}'
  ].join(String.fromCharCode(10));

  var PIXELES = [
    '#version 300 es',
    'precision highp float; precision highp sampler2DShadow;',
    'in vec3 v_pos, v_normal, v_color; in vec2 v_tex; in float v_mat; in vec4 v_sol;',
    'uniform sampler2DShadow u_sombra; uniform vec3 u_luz; uniform float u_brillo, u_suelo, u_giro;',
    'uniform vec4 u_edif[12]; uniform float u_edifGiro[12];',
    'out vec4 salida;',
    'float azar(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float ruido(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(azar(i), azar(i + vec2(1, 0)), f.x), mix(azar(i + vec2(0, 1)), azar(i + vec2(1, 1)), f.x), f.y); }',
    // Grano que se apaga cuando ya no cabe en un píxel: así nunca parpadea ni se pixela
    'float grano(vec2 p, float tam) { float f = max(fwidth(p.x), fwidth(p.y)) / tam;',
    '  return (ruido(p / tam) - 0.5) * (1.0 - smoothstep(0.35, 0.9, f)); }',
    // Líneas cada tanto (juntas, nervaduras), también con orillas suaves
    'float raya(float x, float cada, float ancho) { float d = abs(fract(x / cada - 0.5) - 0.5) * cada; float f = fwidth(x);',
    '  return (1.0 - smoothstep(ancho * 0.5 - f, ancho * 0.5 + f, d)) * (1.0 - smoothstep(cada * 0.12, cada * 0.45, f)); }',
    'void main() {',
    '  int m = int(v_mat + 0.5);',
    '  vec3 c = v_color, n = normalize(v_normal);',
    '  vec2 t = v_tex;',
    // Metros en la cuadrícula de la escuela
    '  vec2 g = vec2(v_pos.x * cos(u_giro) - v_pos.y * sin(u_giro), v_pos.x * sin(u_giro) + v_pos.y * cos(u_giro));',
    // Colores parejos, con variaciones amplias y suaves: se lee como ilustración, sin grano
    '  if (m == 1) { c *= 1.0 + grano(g, 26.0) * 0.12; }',
    '  else if (m == 3) { c *= 1.0 - max(raya(g.x, 3.0, 0.05), raya(g.y, 3.0, 0.05)) * 0.07; }',
    '  else if (m == 5) { c = mix(c, vec3(0.96, 0.9, 0.82), raya(v_pos.z, 0.36, 0.04) * 0.45); }',
    '  else if (m == 6) { c *= 1.0 + raya(t.x, 1.4, 0.16) * 0.12; }',
    '  else if (m == 7) { c *= 1.0 - raya(t.y, 0.9, 0.09) * 0.1; }',
    // Vidrio azul con un brillo en diagonal y marcos blancos
    '  else if (m == 8) { c = mix(c, vec3(0.72, 0.9, 1.0), smoothstep(0.42, 0.58, fract((t.x + v_pos.z) / 3.2)) * 0.35);',
    '    c = mix(c, vec3(0.98, 0.98, 0.96), max(raya(t.x, 0.9, 0.08), raya(v_pos.z - 0.2, 1.1, 0.08))); }',
    '  else if (m == 12) { c = mix(c, vec3(0.2, 0.72, 0.46), max(raya(t.x, 3.4, 0.1), raya(v_pos.z, 3.4, 0.1))); }',
    // La sombra del sol, suavizada tomando varios puntos
    '  vec3 s = v_sol.xyz * 0.5 + 0.5; float sol = 1.0;',
    '  if (s.x > 0.0 && s.x < 1.0 && s.y > 0.0 && s.y < 1.0) { sol = 0.0; vec2 px = 1.3 / vec2(textureSize(u_sombra, 0));',
    '    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) sol += texture(u_sombra, vec3(s.xy + vec2(i, j) * px, s.z - 0.0009));',
    '    sol /= 9.0; }',
    '  float directa = max(dot(n, u_luz), 0.0) * sol;',
    // El cielo ilumina más lo que mira hacia arriba; al pie de los muros llega menos luz
    '  vec3 ambiente = mix(vec3(0.6, 0.61, 0.69), vec3(0.68, 0.71, 0.79), n.z * 0.5 + 0.5);',
    '  float oclusion = 1.0;',
    '  if (u_suelo > 0.5) { for (int i = 0; i < 12; i++) { if (u_edif[i].z <= 0.0) continue;',
    '      float a = u_edifGiro[i]; vec2 d = g - u_edif[i].xy; d = vec2(d.x * cos(a) + d.y * sin(a), d.y * cos(a) - d.x * sin(a));',
    '      float fuera = length(max(abs(d) - u_edif[i].zw, 0.0)); oclusion *= 1.0 - 0.16 * (1.0 - smoothstep(0.0, 3.0, fuera)); } }',
    '  else { oclusion = mix(0.86, 1.0, smoothstep(0.0, 2.2, v_pos.z)); }',
    '  vec3 luz = (ambiente + vec3(1.0, 0.94, 0.82) * directa * 0.38) * oclusion;',
    '  salida = vec4(c * luz * u_brillo, 1.0);',
    '}'
  ].join(String.fromCharCode(10));

  function color(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  function armar(D) {
    var giro = D.giro * Math.PI / 180, gc = Math.cos(giro), gs = Math.sin(giro);
    var suelo = [], solidos = [];
    // De la cuadrícula de la escuela a metros al este y al norte; la textura corre sobre cada cara
    function cara(lista, puntos, c, n, mat) {
      var tx = 1, ty = 0, l = Math.hypot(n[0], n[1]);
      if (l > 0.02) { tx = -n[1] / l; ty = n[0] / l; }
      var bx = -n[2] * ty, by = n[2] * tx, bz = n[0] * ty - n[1] * tx;
      var este = n[0] * gc + n[1] * gs, norte = n[1] * gc - n[0] * gs;
      for (var i = 1; i < puntos.length - 1; i++) {
        [puntos[0], puntos[i], puntos[i + 1]].forEach(function (p) {
          lista.push(p[0] * gc + p[1] * gs, p[1] * gc - p[0] * gs, p[2], este, norte, n[2], c[0], c[1], c[2],
            p[0] * tx + p[1] * ty, p[0] * bx + p[1] * by + p[2] * bz, mat);
        });
      }
    }
    var ARRIBA = [0, 0, 1];
    function plano(puntos, c, mat) { cara(suelo, puntos.map(function (p) { return [p[0], p[1], 0]; }), c, ARRIBA, mat); }
    function circulo(centro, r, c, mat) {
      var puntos = [];
      for (var i = 0; i < 20; i++) puntos.push([centro[0] + r * Math.cos(i / 10 * Math.PI), centro[1] + r * Math.sin(i / 10 * Math.PI)]);
      plano(puntos, c, mat);
    }
    function banda(puntos, ancho, c, mat) {
      for (var i = 0; i < puntos.length - 1; i++) {
        var a = puntos[i], b = puntos[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
        var nx = -dy / l * ancho / 2, ny = dx / l * ancho / 2;
        plano([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], c, mat);
      }
      for (var j = 1; j < puntos.length - 1; j++) circulo(puntos[j], ancho / 2, c, mat);
    }

    // Cajas y caras en las medidas propias de un edificio (p a lo largo, q a lo ancho)
    function marco(u, v, angulo) {
      var a = (angulo || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      function en(p, q, z) { return [u + p * c - q * s, v + p * s + q * c, z]; }
      function dir(p, q, z) { var l = Math.hypot(p, q, z || 0); return [(p * c - q * s) / l, (p * s + q * c) / l, (z || 0) / l]; }
      function caja(p0, q0, p1, q1, z0, z1, col, mat) {
        var a0 = Math.min(p0, p1), a1 = Math.max(p0, p1), b0 = Math.min(q0, q1), b1 = Math.max(q0, q1);
        cara(solidos, [en(a0, b0, z1), en(a1, b0, z1), en(a1, b1, z1), en(a0, b1, z1)], col, ARRIBA, mat);
        cara(solidos, [en(a0, b0, z0), en(a1, b0, z0), en(a1, b0, z1), en(a0, b0, z1)], col, dir(0, -1), mat);
        cara(solidos, [en(a0, b1, z0), en(a1, b1, z0), en(a1, b1, z1), en(a0, b1, z1)], col, dir(0, 1), mat);
        cara(solidos, [en(a0, b0, z0), en(a0, b1, z0), en(a0, b1, z1), en(a0, b0, z1)], col, dir(-1, 0), mat);
        cara(solidos, [en(a1, b0, z0), en(a1, b1, z0), en(a1, b1, z1), en(a1, b0, z1)], col, dir(1, 0), mat);
      }
      return { en: en, dir: dir, caja: caja };
    }

    var CREMA = color('#F6E3AE'), CREMA2 = color('#FFF1C9'), VERDE = color('#2EC47A'), VERDE2 = color('#22A565');
    var BARRO = color('#DE8058'), CRISTAL = color('#4E9BD0'), BLANCO = color('#FBFBF6'), METAL = color('#8D9AA8');

    // Muros largos con columnas, y entre ellas ventanas con repisón y toldos
    function fachada(m, medio, q, s, alto, pisos, paso, toldos) {
      var huecos = Math.max(1, Math.round(medio * 2 / paso)), ancho = medio * 2 / huecos;
      for (var i = 0; i <= huecos; i++) {
        var p = -medio + i * ancho;
        m.caja(p - 0.38, q, p + 0.38, q + s * 0.8, 0, alto, CREMA2, APLANADO);
      }
      for (var h = 0; h < huecos; h++) {
        var a = -medio + h * ancho + 0.38, b = a + ancho - 0.76;
        for (var piso = 0; piso < pisos; piso++) {
          var z = piso * 3.6;
          cara(solidos, [m.en(a + 0.1, q + s * 0.03, z + 1.25), m.en(b - 0.1, q + s * 0.03, z + 1.25), m.en(b - 0.1, q + s * 0.03, z + 3.15), m.en(a + 0.1, q + s * 0.03, z + 3.15)], CRISTAL, m.dir(0, s), VIDRIO);
          m.caja(a, q, b, q + s * 0.22, z + 1.1, z + 1.25, BLANCO, APLANADO);
          if (toldos) toldo(m, a, b, q, s, z);
        }
      }
    }

    // El toldo verde, en dos paños y con sus costados
    function toldo(m, a, b, q, s, z) {
      var y1 = q + s * 0.75, y2 = q + s * 1.25;
      cara(solidos, [m.en(a, q + s * 0.05, z + 3.4), m.en(b, q + s * 0.05, z + 3.4), m.en(b, y1, z + 3.1), m.en(a, y1, z + 3.1)], VERDE, m.dir(0, s * 0.37, 0.93), APLANADO);
      cara(solidos, [m.en(a, y1, z + 3.1), m.en(b, y1, z + 3.1), m.en(b, y2, z + 2.25), m.en(a, y2, z + 2.25)], VERDE, m.dir(0, s * 0.86, 0.5), APLANADO);
      [a, b].forEach(function (x) {
        cara(solidos, [m.en(x, q, z + 3.4), m.en(x, y1, z + 3.1), m.en(x, y2, z + 2.25), m.en(x, q, z + 2.25)], VERDE2, m.dir(x === a ? -1 : 1, 0), APLANADO);
      });
    }

    // Techo a dos aguas a lo largo, con aleros, canalón y frontones
    function dosAguas(m, mp, mq, alero, cumbre, techo, muro, mat) {
      var vp = mp + 0.6, vq = mq + 1, caida = (cumbre - alero) / mq, bajo = alero - caida;
      [-1, 1].forEach(function (s) {
        cara(solidos, [m.en(-vp, s * vq, bajo), m.en(vp, s * vq, bajo), m.en(vp, 0, cumbre), m.en(-vp, 0, cumbre)], techo, m.dir(0, s * (cumbre - alero), mq), mat);
        m.caja(-vp, s * vq, vp, s * (vq + 0.18), bajo - 0.25, bajo, METAL, 0);
        [-vp, vp].forEach(function (p) {
          cara(solidos, [m.en(p, s * vq, bajo - 0.28), m.en(p, 0, cumbre - 0.28), m.en(p, 0, cumbre), m.en(p, s * vq, bajo)], BLANCO, m.dir(p > 0 ? 1 : -1, 0), 0);
        });
      });
      [-1, 1].forEach(function (s) {
        cara(solidos, [m.en(s * mp, -mq, alero), m.en(s * mp, mq, alero), m.en(s * mp, 0, cumbre)], muro, m.dir(s, 0), PANEL);
      });
    }

    // Escalones, puerta y marquesina de una entrada por el costado
    function entrada(m, mp, s) {
      for (var i = 0; i < 3; i++) m.caja(s * mp, -3 + i * 0.2, s * (mp + 2.4 - i * 0.6), 3 - i * 0.2, i * 0.2, (i + 1) * 0.2, color('#E6E2D6'), CONCRETO);
      m.caja(s * mp, -1.7, s * (mp + 0.12), 1.7, 0.6, 3.3, CRISTAL, VIDRIO);
      m.caja(s * mp, -2.3, s * (mp + 1.5), 2.3, 3.5, 3.8, VERDE, APLANADO);
    }

    // La segunda entrada: en el costado largo, cerca del fondo
    function entradaAtras(m, p, mq) {
      var q = -mq - 0.15;
      for (var i = 0; i < 3; i++) m.caja(p - 2.6 + i * 0.2, q, p + 2.6 - i * 0.2, q - 2.1 + i * 0.55, i * 0.2, (i + 1) * 0.2, color('#E6E2D6'), CONCRETO);
      m.caja(p - 1.9, q, p + 1.9, q - 0.12, 0.6, 3.3, CRISTAL, VIDRIO);
      m.caja(p - 2.5, q, p + 2.5, q - 1.5, 3.4, 3.75, VERDE, APLANADO);
    }

    function edificio(e) {
      var m = marco(e.u, e.v, e.angulo), mp = e.largo / 2, mq = e.ancho / 2;
      if (e.tipo === 'aulas') {
        m.caja(-mp, -mq + 0.9, mp, mq - 0.9, 0, 7.4, CREMA, APLANADO);
        [-1, 1].forEach(function (s) {
          fachada(m, mp, s * (mq - 0.9), s, 7.4, 2, 5.4, true);
          // Zoclo de ladrillo, losa del entrepiso y la cornisa verde
          m.caja(-mp, s * (mq - 0.86), mp, s * (mq - 0.62), 0, 1.1, BARRO, LADRILLO);
          m.caja(-mp, s * (mq - 0.9), mp, s * (mq - 0.55), 3.5, 3.85, CREMA2, APLANADO);
          m.caja(-mp, s * (mq - 0.9), mp, s * (mq + 0.15), 7.05, 7.8, VERDE, APLANADO);
          // Los costados: dos paños con juntas verdes y el cuerpo central
          m.caja(s * (mp - 0.6), -mq, s * mp, -2.4, 0, 7.8, CREMA, PANEL);
          m.caja(s * (mp - 0.6), 2.4, s * mp, mq, 0, 7.8, CREMA, PANEL);
          m.caja(s * (mp - 0.5), -2.4, s * (mp + 0.3), 2.4, 3.3, 8.8, VERDE, APLANADO);
          m.caja(s * (mp + 0.3), -1.9, s * (mp + 0.34), 1.9, 4.6, 6.4, CRISTAL, VIDRIO);
        });
        entrada(m, mp, -1);
        entradaAtras(m, mp - 8, mq);
        dosAguas(m, mp, mq - 0.4, 7.8, 10.2, color('#93A9C2'), CREMA, LAMINA);
        m.caja(-mp - 0.3, -1, mp + 0.3, 1, 9.95, 10.5, color('#E4EDF4'), LAMINA);
      } else if (e.tipo === 'losa') {
        var rojo = color('#E8694F');
        m.caja(-mp + 0.8, -mq + 0.8, mp - 0.8, mq - 0.8, 0, 4.6, CREMA, APLANADO);
        [-1, 1].forEach(function (s) {
          fachada(m, mp - 0.8, s * (mq - 0.8), s, 4.4, 1, 5, false);
          m.caja(-mp + 0.8, s * (mq - 0.76), mp - 0.8, s * (mq - 0.55), 0, 1.1, BARRO, LADRILLO);
          // Ventanas de los costados
          for (var q = -mq + 3; q < mq - 4; q += 5) m.caja(s * (mp - 0.8), q, s * (mp - 0.74), q + 2.6, 1.4, 3.2, CRISTAL, VIDRIO);
        });
        m.caja(-mp, -mq, mp, mq, 4.2, 5, VERDE, APLANADO);
        m.caja(-mp + 0.5, -mq + 0.5, mp - 0.5, mq - 0.5, 5, 5.12, rojo, TEJA);
        // El pretil alrededor de la azotea
        [-1, 1].forEach(function (s) {
          m.caja(-mp, s * (mq - 0.35), mp, s * mq, 5, 5.55, CREMA2, APLANADO);
          m.caja(s * (mp - 0.35), -mq, s * mp, mq, 5, 5.55, CREMA2, APLANADO);
        });
        var lp = mp * 0.66, lq = mq * 0.17;
        m.caja(-lp, -lq, lp, lq, 5.12, 6.4, VERDE2, APLANADO);
        m.caja(-lp - 0.3, -lq - 0.3, lp + 0.3, lq + 0.3, 6.4, 6.65, rojo, TEJA);
        // Los equipos sobre la azotea
        [[-0.7, -0.62], [-0.15, -0.66], [0.45, -0.6], [0.72, 0.6], [-0.45, 0.62]].forEach(function (p) {
          m.caja(p[0] * mp, p[1] * mq, p[0] * mp + 1.4, p[1] * mq + 1.1, 5.12, 5.85, color('#DCE3E8'), LAMINA);
        });
      } else if (e.tipo === 'nave') {
        m.caja(-mp, -mq, mp, mq, 0, 5, CREMA, APLANADO);
        [-1, 1].forEach(function (s) {
          fachada(m, mp, s * mq, s, 4.6, 1, 6, false);
          m.caja(-mp, s * mq, mp, s * (mq + 0.3), 4.3, 5.1, VERDE, APLANADO);
        });
        dosAguas(m, mp, mq, 5.1, 7.6, color(e.techo), CREMA, TEJA);
        m.caja(-mp, -0.4, mp, 0.4, 7.45, 7.85, color('#C9523C'), TEJA);
      } else {
        m.caja(-mp, -mq, mp, mq, 0, 2.7, CREMA, APLANADO);
        m.caja(-mp * 0.4, -mq - 0.04, mp * 0.4, -mq, 0.2, 2, CRISTAL, VIDRIO);
        m.caja(-mp - 0.35, -mq - 0.35, mp + 0.35, mq + 0.35, 2.7, 3, color(e.techo), LAMINA);
      }
    }

    function cancha(k) {
      var mp = k.largo / 2, mq = k.ancho / 2;
      function rect(p0, q0, p1, q1, c, mat) { plano([[k.u + p0, k.v + q0], [k.u + p1, k.v + q0], [k.u + p1, k.v + q1], [k.u + p0, k.v + q1]], c, mat === undefined ? CANCHA : mat); }
      function marcoDe(p0, q0, p1, q1) {
        rect(p0, q0, p1, q0 + 0.18, BLANCO); rect(p0, q1 - 0.18, p1, q1, BLANCO);
        rect(p0, q0, p0 + 0.18, q1, BLANCO); rect(p1 - 0.18, q0, p1, q1, BLANCO);
      }
      var m = marco(k.u, k.v, 0);
      rect(-mp - 1.8, -mq - 1.8, mp + 1.8, mq + 1.8, color('#DDD9CD'), CONCRETO);
      if (k.tipo === 'basquet') {
        var azul = color('#3FB3AE');
        rect(-mp, -mq, mp, mq, azul);
        marcoDe(-mp, -mq, mp, mq);
        circulo([k.u, k.v], 2.6, BLANCO, CANCHA); circulo([k.u, k.v], 2.42, azul, CANCHA);
        rect(-0.09, -mq, 0.09, mq, BLANCO);
        [-1, 1].forEach(function (s) {
          var p0 = Math.min(s * mp, s * (mp - 5.8)), p1 = Math.max(s * mp, s * (mp - 5.8));
          rect(p0, -2.45, p1, 2.45, color('#2D918F'));
          marcoDe(p0, -2.45, p1, 2.45);
          m.caja(s * (mp + 0.4), -0.14, s * (mp + 0.68), 0.14, 0, 3.6, METAL, 0);
          m.caja(s * (mp - 0.46), -0.9, s * (mp - 0.34), 0.9, 2.9, 4, BLANCO, 0);
          m.caja(s * (mp - 0.4), -0.07, s * (mp + 0.5), 0.07, 3.35, 3.48, METAL, 0);
          m.caja(s * (mp - 0.95), -0.28, s * (mp - 0.46), 0.28, 3.02, 3.08, color('#FF8A3D'), 0);
        });
      } else {
        rect(-mp, -mq, mp, mq, color('#5FA992'));
        marcoDe(-mp + 1, -mq + 0.8, mp - 1, mq - 0.8);
        rect(-0.09, -mq + 0.8, 0.09, mq - 0.8, BLANCO);
        [-1, 1].forEach(function (s) { m.caja(-0.1, s * mq - 0.1, 0.1, s * mq + 0.1, 0, 2.55, METAL, 0); });
        m.caja(-0.02, -mq, 0.02, mq, 2.35, 2.45, BLANCO, 0);
        for (var z = 1.5; z < 2.3; z += 0.25) m.caja(-0.012, -mq, 0.012, mq, z, z + 0.03, METAL, 0);
      }
    }

    // El pasto y lo que va encima
    plano([[-600, -500], [600, -500], [600, 600], [-600, 600]], color('#8CC465'), PASTO);
    var SUELOS = {
      tierra: [color('#E3CB9C'), TIERRA], pavimento: [color('#B9BFC9'), CONCRETO],
      anden: [color('#E4DDCB'), CONCRETO]
    };
    D.suelo.forEach(function (s) {
      var tipo = SUELOS[s.color];
      if (!s.ancho) plano(s.puntos, tipo[0], tipo[1]);
      else {
        // La guarnición alrededor del andador
        if (s.color === 'anden') banda(s.puntos, s.ancho + 0.7, color('#CBC4B0'), CONCRETO);
        banda(s.puntos, s.ancho, tipo[0], tipo[1]);
      }
    });
    // La guarnición amarilla del estacionamiento y sus cajones, junto al Edificio A
    banda([[-55, 6.8], [6.8, 6.8], [6.8, 36.5]], 0.35, color('#FFC93C'), 0);
    for (var x = -50; x <= 0; x += 2.8) banda([[x, 7.2], [x, 12.4]], 0.14, BLANCO, 0);
    // Los cajones junto a la cocina
    for (var y = 45; y <= 62; y += 2.8) banda([[-35, y], [-30, y]], 0.14, BLANCO, 0);

    D.canchas.forEach(cancha);
    D.edificios.forEach(edificio);
    // Una media esfera suave: las matas de los setos
    function mata(u, v, r, c) {
      function punto(i, j) {
        var a = i / 12 * 2 * Math.PI, b = j / 4 * Math.PI / 2;
        var n = [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)];
        return { p: [u + n[0] * r, v + n[1] * r, n[2] * r], n: n };
      }
      for (var i = 0; i < 12; i++) {
        for (var j = 0; j < 4; j++) {
          var a = punto(i, j), b = punto(i + 1, j), d = punto(i + 1, j + 1), e = punto(i, j + 1);
          var medio = punto(i + 0.5, j + 0.5).n;
          cara(solidos, [a.p, b.p, d.p, e.p], c, medio, SETO);
        }
      }
    }
    D.setos.forEach(function (s) {
      var a = s[0], b = s[1];
      for (var x = a[0] + 0.5, i = 0; x < b[0]; x += 0.95, i++) mata(x, a[1], i % 2 ? 0.72 : 0.62, color(i % 2 ? '#F2645A' : '#4FB05A'));
    });
    return { suelo: suelo, solidos: solidos };
  }

  var mallas = null;
  function capaMaqueta(D, oscuro) {
    var programa, partes, origen, escala, sombra, luz, sol = new Float32Array(16);
    var edificios = new Float32Array(48), giros = new Float32Array(12);

    // El sol mira la escuela una sola vez (nada se mueve) y guarda hasta dónde llega su luz
    function matrizSol() {
      var g = D.giro * Math.PI / 180, l = Math.hypot(LUZ[0], LUZ[1], LUZ[2]);
      luz = [(LUZ[0] * Math.cos(g) + LUZ[1] * Math.sin(g)) / l, (LUZ[1] * Math.cos(g) - LUZ[0] * Math.sin(g)) / l, LUZ[2] / l];
      var rl = Math.hypot(luz[0], luz[1]), r = [-luz[1] / rl, luz[0] / rl, 0];
      var a = [luz[1] * r[2] - luz[2] * r[1], luz[2] * r[0] - luz[0] * r[2], luz[0] * r[1] - luz[1] * r[0]];
      var centro = [-40, 0, 0];
      [[r, 150], [a, 120], [[-luz[0], -luz[1], -luz[2]], 220]].forEach(function (eje, fila) {
        var e = eje[0], mitad = eje[1];
        sol[fila] = e[0] / mitad; sol[4 + fila] = e[1] / mitad; sol[8 + fila] = e[2] / mitad;
        sol[12 + fila] = -(e[0] * centro[0] + e[1] * centro[1] + e[2] * centro[2]) / mitad;
      });
      sol[15] = 1;
    }

    return {
      id: 'maqueta', type: 'custom', renderingMode: '3d',
      onAdd: function (mapa, gl) {
        mallas = mallas || armar(D);
        function sombreador(tipo, fuente) {
          var s = gl.createShader(tipo);
          gl.shaderSource(s, fuente);
          gl.compileShader(s);
          return s;
        }
        programa = gl.createProgram();
        gl.attachShader(programa, sombreador(gl.VERTEX_SHADER, VERTICES));
        gl.attachShader(programa, sombreador(gl.FRAGMENT_SHADER, PIXELES));
        gl.linkProgram(programa);
        if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) {
          throw new Error(gl.getProgramInfoLog(programa) + gl.getShaderInfoLog(gl.getAttachedShaders(programa)[1]));
        }
        partes = {};
        Object.keys(mallas).forEach(function (nombre) {
          var vao = gl.createVertexArray(), datos = gl.createBuffer();
          gl.bindVertexArray(vao);
          gl.bindBuffer(gl.ARRAY_BUFFER, datos);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mallas[nombre]), gl.STATIC_DRAW);
          [['a_pos', 3, 0], ['a_normal', 3, 12], ['a_color', 3, 24], ['a_tex', 2, 36], ['a_mat', 1, 44]].forEach(function (atributo) {
            var lugar = gl.getAttribLocation(programa, atributo[0]);
            if (lugar < 0) return;
            gl.enableVertexAttribArray(lugar);
            gl.vertexAttribPointer(lugar, atributo[1], gl.FLOAT, false, 48, atributo[2]);
          });
          partes[nombre] = { vao: vao, total: mallas[nombre].length / 12 };
        });
        gl.bindVertexArray(null);
        D.edificios.slice(0, 12).forEach(function (e, i) {
          edificios.set([e.u, e.v, e.largo / 2, e.ancho / 2], i * 4);
          giros[i] = (e.angulo || 0) * Math.PI / 180;
        });
        matrizSol();
        var m = maplibregl.MercatorCoordinate.fromLngLat(D.origen, 0);
        origen = [m.x, m.y];
        escala = m.meterInMercatorCoordinateUnits();
        sombra = null;
      },
      render: function (gl, args) {
        var m = args.defaultProjectionData.mainMatrix, r = new Float32Array(16);
        // De metros alrededor de la escuela a la pantalla
        for (var i = 0; i < 4; i++) {
          r[i] = m[i] * escala;
          r[4 + i] = -m[4 + i] * escala;
          r[8 + i] = m[8 + i] * escala;
          r[12 + i] = m[i] * origen[0] + m[4 + i] * origen[1] + m[12 + i];
        }
        function uniforme(nombre) { return gl.getUniformLocation(programa, nombre); }
        function pintar(parte) {
          gl.bindVertexArray(parte.vao);
          gl.drawArrays(gl.TRIANGLES, 0, parte.total);
        }
        gl.useProgram(programa);
        gl.disable(gl.CULL_FACE);
        gl.disable(gl.STENCIL_TEST);
        gl.disable(gl.BLEND);
        gl.activeTexture(gl.TEXTURE0);

        if (!sombra) {
          var lado = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE));
          var antes = gl.getParameter(gl.FRAMEBUFFER_BINDING), vista = gl.getParameter(gl.VIEWPORT), tijera = gl.isEnabled(gl.SCISSOR_TEST);
          sombra = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, sombra);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, lado, lado, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
          var lienzo = gl.createFramebuffer();
          gl.bindTexture(gl.TEXTURE_2D, null);
          gl.bindFramebuffer(gl.FRAMEBUFFER, lienzo);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, sombra, 0);
          gl.disable(gl.SCISSOR_TEST);
          gl.viewport(0, 0, lado, lado);
          gl.enable(gl.DEPTH_TEST);
          gl.depthMask(true);
          gl.depthRange(0, 1);
          gl.depthFunc(gl.LESS);
          gl.clearDepth(1);
          gl.clear(gl.DEPTH_BUFFER_BIT);
          gl.uniformMatrix4fv(uniforme('u_matriz'), false, sol);
          gl.uniformMatrix4fv(uniforme('u_sol'), false, sol);
          pintar(partes.solidos);
          gl.bindFramebuffer(gl.FRAMEBUFFER, antes);
          gl.deleteFramebuffer(lienzo);
          gl.viewport(vista[0], vista[1], vista[2], vista[3]);
          if (tijera) gl.enable(gl.SCISSOR_TEST);
        }

        gl.bindTexture(gl.TEXTURE_2D, sombra);
        gl.uniform1i(uniforme('u_sombra'), 0);
        gl.uniformMatrix4fv(uniforme('u_matriz'), false, r);
        gl.uniformMatrix4fv(uniforme('u_sol'), false, sol);
        gl.uniform3f(uniforme('u_luz'), luz[0], luz[1], luz[2]);
        gl.uniform1f(uniforme('u_brillo'), oscuro ? 0.5 : 1);
        gl.uniform1f(uniforme('u_giro'), D.giro * Math.PI / 180);
        gl.uniform4fv(uniforme('u_edif'), edificios);
        gl.uniform1fv(uniforme('u_edifGiro'), giros);
        // El suelo se pinta en orden, sin profundidad
        gl.disable(gl.DEPTH_TEST);
        gl.uniform1f(uniforme('u_suelo'), 1);
        pintar(partes.suelo);
        gl.enable(gl.DEPTH_TEST);
        gl.depthMask(true);
        gl.depthRange(0, 1);
        gl.depthFunc(gl.LESS);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.uniform1f(uniforme('u_suelo'), 0);
        pintar(partes.solidos);
        gl.bindVertexArray(null);
        gl.bindTexture(gl.TEXTURE_2D, null);
      }
    };
  }
`;
