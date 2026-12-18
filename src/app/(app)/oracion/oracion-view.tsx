import { PageHeader } from "@/components/ui/page-header";
import { PanelConstancia, type MetricasConstancia } from "./panel-constancia";
import { PanelPeticiones } from "./panel-peticiones";
import { RegistrarOracion } from "./registrar-oracion";

type Props = {
  hoyRegistrado: boolean;
  metricas: MetricasConstancia;
  nombrePareja: string | null;
  propias: React.ComponentProps<typeof PanelPeticiones>["propias"];
  compartidas: React.ComponentProps<typeof PanelPeticiones>["compartidas"];
};

/**
 * Oración. El orden sigue a lo que se hace cada día: registrar la oración,
 * las peticiones por las que se ora y, al final, la constancia.
 */
export function OracionView({
  hoyRegistrado,
  metricas,
  nombrePareja,
  propias,
  compartidas,
}: Props) {
  return (
    <div>
      <PageHeader
        title="Oración"
        description="Tus peticiones y tu constancia. La racha se calcula con tu zona horaria y tienes un día de gracia por semana que no la rompe."
      />

      <div className="space-y-4">
        <RegistrarOracion yaRegistrado={hoyRegistrado} />

        <PanelPeticiones
          propias={propias}
          compartidas={compartidas}
          nombrePareja={nombrePareja}
        />

        <PanelConstancia metricas={metricas} />
      </div>
    </div>
  );
}
