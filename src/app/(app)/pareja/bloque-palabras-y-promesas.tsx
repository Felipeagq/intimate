"use client";

import { BloqueAfirmaciones } from "./bloque-afirmaciones";
import { BloquePromesas } from "./bloque-promesas";
import { BloquePromesasDePareja } from "./bloque-promesas-de-pareja";
import type { Afirmacion, Correr, Promesa } from "./tipos";

/** Separa una sección de la anterior sin añadir otra capa de pestañas. */
const SECCION =
  "border-ink-700/10 border-t pt-8 dark:border-white/10";

/**
 * "Palabras y promesas": lo que se dicen los dos y lo que Dios le ha dicho a
 * cada uno, en una sola vista y sin selectores. Primero las palabras (de los
 * dos, mezcladas), luego las promesas propias y, solo si la pareja compartió
 * alguna, las suyas en una sección aparte.
 */
export function BloquePalabrasYPromesas({
  afirmaciones,
  nombrePareja,
  promesas,
  totalPromesas,
  promesasCumplidas,
  promesasDeLaPareja,
  promesasNuevas,
  pendiente,
  correr,
}: {
  afirmaciones: Afirmacion[];
  nombrePareja: string;
  promesas: Promesa[];
  totalPromesas: number;
  promesasCumplidas: number;
  promesasDeLaPareja: Promesa[];
  promesasNuevas: number;
  pendiente: boolean;
  correr: Correr;
}) {
  return (
    <div className="space-y-8">
      <BloqueAfirmaciones
        afirmaciones={afirmaciones}
        nombrePareja={nombrePareja}
        pendiente={pendiente}
        correr={correr}
      />

      {/* El ancla permite enlazar directo a las promesas desde Inicio. */}
      <section id="promesas" className={`${SECCION} scroll-mt-32`}>
        <BloquePromesas
          promesas={promesas}
          total={totalPromesas}
          cumplidas={promesasCumplidas}
          nombrePareja={nombrePareja}
        />
      </section>

      {promesasDeLaPareja.length > 0 && (
        <section className={SECCION}>
          <BloquePromesasDePareja
            nombrePareja={nombrePareja}
            promesas={promesasDeLaPareja}
            nuevas={promesasNuevas}
          />
        </section>
      )}
    </div>
  );
}
