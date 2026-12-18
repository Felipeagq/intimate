import { Cliente } from "./cliente";

export const dynamic = "force-dynamic";

const dia = (delta: number) => {
  const d = new Date();
  d.setDate(d.getDate() + delta);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export default function Pagina() {
  return <Cliente hoyMas={{ ayer: dia(-2), hoy: dia(0), pronto: dia(2), luego: dia(20) }} />;
}
