import { Lock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { TextoEnriquecido } from "@/components/texto-enriquecido";

type Personal = {
  pasaje: string;
  textoPasaje: string | null;
  observacion: string | null;
  aplicacion: string | null;
  oracion: string | null;
  completado: boolean;
};

const SECCIONES = [
  { clave: "observacion", titulo: "Observación" },
  { clave: "aplicacion", titulo: "Aplicación" },
  { clave: "oracion", titulo: "Oración" },
] as const;

/**
 * Un devocional personal de antes, solo para leerlo. El devocional ya solo se
 * hace en pareja, así que no hay nada que escribir aquí: se conserva lo que la
 * persona ya había escrito, y solo ella lo ve.
 */
export function DevocionalPersonalLectura({ devocional: d }: { devocional: Personal }) {
  const conTexto = SECCIONES.filter((s) => d[s.clave]?.trim());

  return (
    <div className="space-y-4">
      <Card className="p-6">
        <p className="text-muted flex items-center gap-1.5 text-xs">
          <Lock className="size-3 shrink-0" aria-hidden />
          Solo tú lo ves. Ya no se crean devocionales personales.
        </p>
        <h2 className="mt-4 text-2xl">{d.pasaje}</h2>
        {d.textoPasaje && (
          <blockquote className="font-display mt-3 text-lg leading-relaxed">
            {d.textoPasaje}
          </blockquote>
        )}
        {!d.completado && (
          <p className="text-muted mt-3 text-sm">Quedó sin terminar.</p>
        )}
      </Card>

      {conTexto.map((s) => (
        <Card key={s.clave} className="p-6">
          <h3 className="text-muted text-xs font-medium tracking-wide uppercase">
            {s.titulo}
          </h3>
          <TextoEnriquecido className="mt-2" markdown={d[s.clave] ?? ""} />
        </Card>
      ))}
    </div>
  );
}
