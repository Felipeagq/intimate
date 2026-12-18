/**
 * Prueba las funciones puras de las estadísticas del panel: no toca la base.
 *
 *   pnpm test:estadisticas
 */
import {
  actividadDePareja,
  agruparDias,
  bucketDeRacha,
  calcularCohortes,
  escaparLike,
  esRango,
  rangoDeFechas,
  resumirRacha,
  variacion,
} from "../src/server/modules/estadisticas";

let fallos = 0;
function comprobar(nombre: string, ok: boolean, detalle?: unknown) {
  console.log(`${ok ? "  ✓" : "  ✗"} ${nombre}`);
  if (!ok) {
    fallos++;
    if (detalle !== undefined) console.log("    ", JSON.stringify(detalle));
  }
}

const HOY = "2026-11-20";

console.log("\n— Actividad de una pareja —");
comprobar("coincidieron hoy: al día", actividadDePareja("2026-11-20", HOY) === "al_dia");
comprobar("coincidieron ayer: al día", actividadDePareja("2026-11-19", HOY) === "al_dia");
comprobar("hace 2 días: en riesgo", actividadDePareja("2026-11-18", HOY) === "en_riesgo");
comprobar("hace 6 días: en riesgo", actividadDePareja("2026-11-14", HOY) === "en_riesgo");
comprobar("hace 7 días: sin actividad", actividadDePareja("2026-11-13", HOY) === "inactiva");
comprobar("nunca coincidieron: sin actividad", actividadDePareja(null, HOY) === "inactiva");

console.log("\n— Racha de una pareja —");
const r = resumirRacha(["2026-11-18", "2026-11-19", "2026-11-20"], HOY);
comprobar("tres días seguidos: racha 3", r.racha === 3, r);
comprobar("último día y días juntos", r.ultimoDia === "2026-11-20" && r.diasJuntos === 3, r);
const sin = resumirRacha(undefined, HOY);
comprobar(
  "sin días: racha 0, nunca, sin actividad",
  sin.racha === 0 && sin.ultimoDia === null && sin.actividad === "inactiva",
  sin,
);
comprobar(
  "fechas repetidas no inflan los días juntos",
  resumirRacha(["2026-11-20", "2026-11-20"], HOY).diasJuntos === 1,
);

console.log("\n— Tramos de racha —");
comprobar(
  "los límites caen en el tramo correcto",
  [0, 1, 3, 4, 7, 8, 14, 15, 30, 31].map(bucketDeRacha).join() ===
    "0,1-3,1-3,4-7,4-7,8-14,8-14,15-30,15-30,30+",
);

console.log("\n— Serie por día —");
const dias = rangoDeFechas("2026-11-28", "2026-12-02");
comprobar(
  "el rango cruza el fin de mes sin saltarse días",
  dias.join() === "2026-11-28,2026-11-29,2026-11-30,2026-12-01,2026-12-02",
  dias,
);
comprobar("un solo día", rangoDeFechas("2026-11-20", "2026-11-20").length === 1);
comprobar("30 días exactos", rangoDeFechas("2026-10-22", "2026-11-20").length === 30);

console.log("\n— Variación —");
comprobar("sube 50 %", variacion(3, 2) === 50);
comprobar("baja 25 %", variacion(3, 4) === -25);
comprobar("sin periodo anterior no hay variación", variacion(3, 0) === null);
comprobar("redondea a un decimal", variacion(1, 3) === -66.7);

console.log("\n— Periodos y búsqueda —");
comprobar("solo 7, 30 y 90 son periodos válidos", esRango(7) && esRango(30) && esRango(90) && !esRango(14));
comprobar("escapa los comodines de LIKE", escaparLike("a_b%c\\d") === "a\\_b\\%c\\\\d");

console.log("\n— Agrupar días por pareja —");
const mapa = agruparDias([
  { pareja_id: "a", fecha: "2026-11-19" },
  { pareja_id: "b", fecha: "2026-11-20" },
  { pareja_id: "a", fecha: "2026-11-20" },
]);
comprobar("agrupa por pareja", mapa.get("a")?.length === 2 && mapa.get("b")?.length === 1);

console.log("\n— Retención por cohorte —");
// Hoy es 2026-11-20. La cohorte de la semana que empezó el 2026-11-06 cubre 06..12.
const pareja = (id: string, vinculada: string) => ({
  id,
  vinculadaEn: new Date(`${vinculada}T12:00:00Z`),
  miembroA: `${id}a`,
  miembroB: `${id}b`,
});
const oraciones = new Map<string, string[]>([
  // p1: los dos oran en la semana 1 (06..12); solo uno en la semana 2 (13..19).
  ["p1a", ["2026-11-07", "2026-11-14"]],
  ["p1b", ["2026-11-08"]],
  // p2: los dos oran en las semanas 1 y 2.
  ["p2a", ["2026-11-09", "2026-11-15"]],
  ["p2b", ["2026-11-10", "2026-11-16"]],
]);
const cohortes = calcularCohortes(
  [pareja("p1", "2026-11-08"), pareja("p2", "2026-11-09")],
  oraciones,
  HOY,
  8,
);
const fila = cohortes.find((c) => c.tamano > 0);
comprobar("hay una cohorte con dos parejas", fila?.tamano === 2, cohortes);
comprobar("semana 1: las dos activas (100 %)", fila?.semanas[0] === 100, fila);
comprobar("semana 2: una de dos activas (50 %)", fila?.semanas[1] === 50, fila);
comprobar(
  "semanas que aún no terminan quedan en null, no en 0",
  fila?.semanas[2] === null && fila?.semanas[3] === null,
  fila,
);
comprobar("devuelve ocho filas", cohortes.length === 8);
comprobar(
  "las filas sin parejas traen cuatro nulos",
  cohortes
    .filter((c) => c.tamano === 0)
    .every((c) => c.semanas.length === 4 && c.semanas.every((s) => s === null)),
);

console.log(fallos === 0 ? "\nTodo bien.\n" : `\n${fallos} comprobaciones fallaron.\n`);
process.exit(fallos === 0 ? 0 : 1);
