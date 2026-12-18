import { useCallback, useEffect, useRef, useState } from "react";
import { esColumna, type ColumnaId } from "@/lib/tablero";

export type Destino = { columna: ColumnaId; indice: number };

/** Lo que hay que mover el puntero antes de contarlo como arrastre y no como clic. */
const UMBRAL = 6;
/** Hasta dónde fuera de las columnas todavía cuenta como "sobre el tablero". */
const MARGEN = 40;
/** Franja junto al borde de la ventana donde la página se desplaza sola. */
const BORDE = 80;
/** Píxeles por fotograma al desplazarse, como máximo. */
const VELOCIDAD = 20;

const mismoDestino = (a: Destino | null, b: Destino | null) =>
  a === b ||
  (a !== null && b !== null && a.columna === b.columna && a.indice === b.indice);

/**
 * Dónde caería una tarjeta soltada en (x, y): la columna más cercana y el
 * lugar entre sus tarjetas. `null` si el puntero está lejos del tablero.
 *
 * Lee la posición real de las columnas (`[data-columna]`) y de las tarjetas
 * (`[data-tarjeta]`), así sirve igual con las tres columnas lado a lado que
 * apiladas en el móvil.
 */
function destinoEn(x: number, y: number, id: string): Destino | null {
  const zonas = Array.from(
    document.querySelectorAll<HTMLElement>("[data-columna]"),
  );
  if (zonas.length === 0) return null;
  const cajas = zonas.map((z) => z.getBoundingClientRect());

  const ladoALado =
    cajas.length > 1 && Math.abs(cajas[0].top - cajas[1].top) < 2;

  // Eje en el que se elige la columna, y eje transversal que solo se vigila.
  const distancia = (c: DOMRect) =>
    ladoALado
      ? Math.max(c.left - x, 0, x - c.right)
      : Math.max(c.top - y, 0, y - c.bottom);

  let mejor = 0;
  cajas.forEach((c, i) => {
    if (distancia(c) < distancia(cajas[mejor])) mejor = i;
  });
  if (distancia(cajas[mejor]) > MARGEN) return null;

  if (ladoALado) {
    // Columnas de distinta altura: el tablero acaba donde acaba la más alta.
    const arriba = Math.min(...cajas.map((c) => c.top));
    const abajo = Math.max(...cajas.map((c) => c.bottom));
    if (y < arriba - MARGEN || y > abajo + MARGEN) return null;
  } else {
    const izquierda = Math.min(...cajas.map((c) => c.left));
    const derecha = Math.max(...cajas.map((c) => c.right));
    if (x < izquierda - MARGEN || x > derecha + MARGEN) return null;
  }

  const zona = zonas[mejor];
  const columna = zona.dataset.columna;
  if (!columna || !esColumna(columna)) return null;

  const otras = Array.from(
    zona.querySelectorAll<HTMLElement>("[data-tarjeta]"),
  ).filter((el) => el.dataset.tarjeta !== id);

  let indice = 0;
  for (const el of otras) {
    const caja = el.getBoundingClientRect();
    if (y > caja.top + caja.height / 2) indice += 1;
    else break;
  }
  return { columna, indice };
}

/**
 * Arrastre de tarjetas con eventos de puntero: funciona con ratón, dedo y
 * lápiz. El arrastre nativo del navegador (HTML5) no funciona en pantallas
 * táctiles y no permite desplazar la página mientras se arrastra.
 *
 *  - Ratón: se arrastra desde cualquier punto de la tarjeta. Un clic sin
 *    mover sigue abriendo la tarea.
 *  - Táctil y lápiz: solo desde el asa (`[data-asa]`). El resto de la tarjeta
 *    deja pasar el gesto para poder desplazar la página con el dedo.
 *
 * Mientras se arrastra, una copia de la tarjeta sigue al puntero, la original
 * queda atenuada, y cerca del borde de la ventana la página se desplaza sola.
 * Escape cancela. Esta función solo decide el destino; guardar el movimiento
 * es cosa de `alSoltar`.
 */
export function useArrastre(
  alSoltar: (id: string, destino: Destino) => void,
) {
  const [arrastrando, setArrastrando] = useState<string | null>(null);
  const [destino, setDestino] = useState<Destino | null>(null);
  const soltar = useRef(alSoltar);
  const abortar = useRef<(() => void) | null>(null);

  useEffect(() => {
    soltar.current = alSoltar;
  });
  // Si la pantalla se cierra a mitad de un arrastre, se deshace todo.
  useEffect(() => () => abortar.current?.(), []);

  const iniciar = useCallback(
    (e: React.PointerEvent<HTMLElement>, id: string) => {
      if (e.button !== 0 || !e.isPrimary) return;

      const objetivo = e.target as HTMLElement;
      const desdeAsa = objetivo.closest("[data-asa]") !== null;
      if (e.pointerType !== "mouse" && !desdeAsa) return;
      // Los botones de la tarjeta (mover con flechas) son suyos, no del arrastre.
      if (!desdeAsa && objetivo.closest("button, input, select, textarea")) {
        return;
      }

      const tarjeta = e.currentTarget;
      const pointerId = e.pointerId;
      const caja = tarjeta.getBoundingClientRect();
      const desfase = { x: e.clientX - caja.left, y: e.clientY - caja.top };
      const origen = { x: e.clientX, y: e.clientY };

      let ultimo = { ...origen };
      let activo = false;
      let actual: Destino | null = null;
      let fantasma: HTMLElement | null = null;
      let cuadro = 0;
      let cursorPrevio = "";
      let seleccionPrevia = "";

      const pintar = () => {
        if (!fantasma) return;
        fantasma.style.transform = `translate3d(${ultimo.x - desfase.x}px, ${ultimo.y - desfase.y}px, 0) rotate(1.5deg)`;
      };

      const calcular = () => {
        const d = destinoEn(ultimo.x, ultimo.y, id);
        actual = d;
        setDestino((previo) => (mismoDestino(previo, d) ? previo : d));
      };

      // Cada fotograma: si el puntero está junto al borde, desplaza la página
      // y vuelve a calcular el destino (el puntero no se mueve, el tablero sí).
      const bucle = () => {
        const alto = window.innerHeight;
        let v = 0;
        if (ultimo.y < BORDE) {
          v = -VELOCIDAD * Math.min(1, (BORDE - ultimo.y) / BORDE);
        } else if (ultimo.y > alto - BORDE) {
          v = VELOCIDAD * Math.min(1, (ultimo.y - (alto - BORDE)) / BORDE);
        }
        v = Math.round(v);
        if (v !== 0) {
          window.scrollBy(0, v);
          calcular();
        }
        cuadro = requestAnimationFrame(bucle);
      };

      const empezar = () => {
        activo = true;

        // La copia se hace antes de atenuar la original, y sin el atributo
        // que usa el cálculo del destino para no contarse a sí misma.
        fantasma = tarjeta.cloneNode(true) as HTMLElement;
        fantasma.removeAttribute("data-tarjeta");
        fantasma.setAttribute("aria-hidden", "true");
        Object.assign(fantasma.style, {
          position: "fixed",
          left: "0",
          top: "0",
          width: `${caja.width}px`,
          margin: "0",
          zIndex: "60",
          pointerEvents: "none",
          opacity: "0.95",
          transition: "none",
          boxShadow: "0 18px 40px -12px rgb(0 0 0 / 0.45)",
          willChange: "transform",
        });
        document.body.appendChild(fantasma);

        cursorPrevio = document.body.style.cursor;
        seleccionPrevia = document.body.style.userSelect;
        document.body.style.cursor = "grabbing";
        document.body.style.userSelect = "none";
        window.getSelection()?.removeAllRanges();

        // Con captura, el puntero sigue llegando aunque salga de la ventana.
        try {
          tarjeta.setPointerCapture(pointerId);
        } catch {
          // El puntero ya terminó: el siguiente evento lo cancelará.
        }

        setArrastrando(id);
        cuadro = requestAnimationFrame(bucle);
      };

      const alMover = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        ultimo = { x: ev.clientX, y: ev.clientY };
        if (!activo) {
          if (Math.hypot(ultimo.x - origen.x, ultimo.y - origen.y) < UMBRAL) {
            return;
          }
          empezar();
        }
        pintar();
        calcular();
      };

      const terminar = (confirmar: boolean) => {
        window.removeEventListener("pointermove", alMover);
        window.removeEventListener("pointerup", alSoltarPuntero);
        window.removeEventListener("pointercancel", alCancelar);
        window.removeEventListener("keydown", alTeclear);
        cancelAnimationFrame(cuadro);
        abortar.current = null;
        if (!activo) return;

        fantasma?.remove();
        document.body.style.cursor = cursorPrevio;
        document.body.style.userSelect = seleccionPrevia;
        try {
          tarjeta.releasePointerCapture(pointerId);
        } catch {
          // Ya se había soltado.
        }
        setArrastrando(null);
        setDestino(null);

        // El navegador dispara un clic tras soltar: no debe abrir la tarea.
        const bloquear = (ev: Event) => {
          ev.stopPropagation();
          ev.preventDefault();
        };
        window.addEventListener("click", bloquear, { capture: true, once: true });
        setTimeout(
          () => window.removeEventListener("click", bloquear, { capture: true }),
          0,
        );

        if (confirmar && actual) soltar.current(id, actual);
      };

      function alSoltarPuntero(ev: PointerEvent) {
        if (ev.pointerId !== pointerId) return;
        if (activo) {
          ultimo = { x: ev.clientX, y: ev.clientY };
          actual = destinoEn(ultimo.x, ultimo.y, id);
        }
        terminar(true);
      }
      function alCancelar(ev: PointerEvent) {
        if (ev.pointerId === pointerId) terminar(false);
      }
      function alTeclear(ev: KeyboardEvent) {
        if (ev.key === "Escape") terminar(false);
      }

      window.addEventListener("pointermove", alMover);
      window.addEventListener("pointerup", alSoltarPuntero);
      window.addEventListener("pointercancel", alCancelar);
      window.addEventListener("keydown", alTeclear);
      abortar.current = () => terminar(false);
    },
    [],
  );

  return { arrastrando, destino, iniciar };
}
