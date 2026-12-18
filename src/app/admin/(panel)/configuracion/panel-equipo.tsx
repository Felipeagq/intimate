"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  Dices,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  Plus,
  UserPlus,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { formatDate } from "@/lib/utils";
import { generarContrasena } from "@/lib/contrasena";
import {
  cambiarContrasenaEquipo,
  crearCuentaEquipo,
  crearInvitacionEquipo,
  revocarInvitacionEquipo,
} from "@/actions/admin";
import type { Rol } from "@/server/auth-admin";

const TONO_ROL = { admin: "honey", soporte: "info", lectura: "neutral" } as const;

type Miembro = {
  id: string;
  email: string;
  rol: string;
  mfa: boolean;
  creada: string;
};

type Invitacion = { id: string; email: string; rol: string; expiraEn: string };

/**
 * Contraseña con lo que hace falta para dársela a alguien: generar una
 * aleatoria, verla (por defecto oculta) y copiarla. Lo comparten el formulario
 * de crear una cuenta y el de cambiar la contraseña de un miembro.
 */
function CampoContrasena({
  id,
  valor,
  alCambiar,
  etiqueta = "Contraseña de ingreso",
  ayuda,
  alFallar,
}: {
  id: string;
  valor: string;
  alCambiar: (valor: string) => void;
  etiqueta?: string;
  ayuda: React.ReactNode;
  alFallar: (mensaje: string) => void;
}) {
  const [ver, setVer] = useState(false);
  const [copiada, setCopiada] = useState(false);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(valor);
      setCopiada(true);
      setTimeout(() => setCopiada(false), 2000);
    } catch {
      alFallar("No pudimos copiarla. Selecciónala y cópiala a mano.");
    }
  };

  return (
    <Field htmlFor={id} label={etiqueta} hint="Mínimo 12 caracteres">
      <Input
        id={id}
        type={ver ? "text" : "password"}
        required
        minLength={12}
        maxLength={128}
        autoComplete="new-password"
        spellCheck={false}
        value={valor}
        onChange={(e) => alCambiar(e.target.value)}
        className="font-mono"
      />
      <div className="mt-2 flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => {
            alCambiar(generarContrasena());
            setVer(true);
          }}
        >
          <Dices className="size-4" aria-hidden />
          Generar
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => setVer((v) => !v)}
          aria-pressed={ver}
        >
          {ver ? (
            <EyeOff className="size-4" aria-hidden />
          ) : (
            <Eye className="size-4" aria-hidden />
          )}
          {ver ? "Ocultar" : "Mostrar"}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={!valor}
          onClick={copiar}
        >
          {copiada ? (
            <Check className="size-4" aria-hidden />
          ) : (
            <Copy className="size-4" aria-hidden />
          )}
          {copiada ? "Copiada" : "Copiar"}
        </Button>
      </div>
      <p className="text-muted mt-2 text-xs leading-relaxed">{ayuda}</p>
    </Field>
  );
}

export function PanelEquipo({
  miCorreo,
  equipo,
  invitaciones,
}: {
  miCorreo: string;
  equipo: Miembro[];
  invitaciones: Invitacion[];
}) {
  const router = useRouter();
  // Dos maneras de dar de alta a alguien: invitarla por correo (ella elige su
  // contraseña) o crearle la cuenta aquí con una contraseña que se le da aparte.
  const [modo, setModo] = useState<"invitar" | "crear" | null>(null);
  const [email, setEmail] = useState("");
  const [nombre, setNombre] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [rol, setRol] = useState<Rol>("lectura");
  // Cambio de contraseña de un miembro: uno a la vez, con su propio error
  // para que aparezca junto a su fila y no al fondo de la lista.
  const [cambiando, setCambiando] = useState<string | null>(null);
  const [nueva, setNueva] = useState("");
  const [errorFila, setErrorFila] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();

  const limpiar = () => {
    setModo(null);
    setEmail("");
    setNombre("");
    setContrasena("");
    setRol("lectura");
  };

  const abrirCambio = (id: string) => {
    setAviso(null);
    setError(null);
    setErrorFila(null);
    setNueva("");
    setCambiando(id);
  };

  const cerrarCambio = () => {
    setCambiando(null);
    setNueva("");
    setErrorFila(null);
  };

  const guardarContrasena = (e: React.FormEvent, m: Miembro) => {
    e.preventDefault();
    iniciar(async () => {
      setErrorFila(null);
      const r = await cambiarContrasenaEquipo(m.id, nueva);
      if (!r.ok) {
        setErrorFila(r.error);
        return;
      }
      setAviso(
        m.email === miCorreo
          ? "Tu contraseña cambió. Se cerraron tus otras sesiones; esta sigue abierta."
          : `Contraseña de ${m.email} cambiada y sus sesiones abiertas se cerraron. Pásasela por un canal seguro: aquí no se vuelve a mostrar.`,
      );
      cerrarCambio();
      router.refresh();
    });
  };

  const abrir = (nuevo: "invitar" | "crear") => {
    setError(null);
    setAviso(null);
    setModo(nuevo);
  };

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    iniciar(async () => {
      setError(null);
      setAviso(null);

      const r =
        modo === "crear"
          ? await crearCuentaEquipo(email, nombre, rol, contrasena)
          : await crearInvitacionEquipo(email, rol);

      if (!r.ok) {
        setError(r.error);
        return;
      }

      setAviso(
        modo === "crear"
          ? `Cuenta creada para ${email.trim().toLowerCase()}. Pásale la contraseña por un canal seguro: aquí no se vuelve a mostrar.`
          : `Invitación enviada a ${email.trim().toLowerCase()}.`,
      );
      limpiar();
      router.refresh();
    });
  };

  const revocar = (id: string) =>
    iniciar(async () => {
      setError(null);
      const r = await revocarInvitacionEquipo(id);
      if (r.ok) router.refresh();
      else setError(r.error);
    });

  return (
    <div className="mt-4">
      <ul className="space-y-1">
        {equipo.map((m) => (
          <li
            key={m.id}
            className="border-ink-700/8 flex flex-wrap items-center justify-between gap-3 border-b py-3 last:border-0 dark:border-white/8"
          >
            <div className="min-w-0">
              <p className="text-sm font-medium">
                {m.email}
                {m.email === miCorreo && (
                  <span className="text-muted ml-1.5 text-xs">(tú)</span>
                )}
              </p>
              <p className="text-muted flex items-center gap-1.5 text-xs">
                <KeyRound className="size-3" aria-hidden />
                {m.mfa ? "segundo factor activo" : "sin segundo factor"} ·
                desde el {formatDate(m.creada)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={TONO_ROL[m.rol as keyof typeof TONO_ROL] ?? "neutral"}>
                {m.rol}
              </Badge>
              {cambiando !== m.id && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => abrirCambio(m.id)}
                  aria-label={`Cambiar la contraseña de ${m.email}`}
                >
                  <KeyRound className="size-4" aria-hidden />
                  Contraseña
                </Button>
              )}
            </div>

            {cambiando === m.id && (
              <form
                onSubmit={(e) => guardarContrasena(e, m)}
                className="bg-ink-700/5 min-w-0 basis-full space-y-3 rounded-2xl p-4 dark:bg-white/5"
              >
                <CampoContrasena
                  id={`contrasena-${m.id}`}
                  etiqueta={`Nueva contraseña para ${m.email}`}
                  valor={nueva}
                  alCambiar={setNueva}
                  alFallar={setErrorFila}
                  ayuda={
                    m.email === miCorreo
                      ? "Se cierran tus otras sesiones abiertas; esta sigue activa. Aquí no se vuelve a mostrar."
                      : "Se cierran las sesiones abiertas de esta cuenta. Pásasela por un canal seguro: tú la conoces al cambiarla y aquí no se vuelve a mostrar."
                  }
                />

                <div aria-live="polite" className="[&:not(:empty)]:pt-1">
                  {errorFila && (
                    <p
                      role="alert"
                      className="flex items-start gap-2 text-sm text-red-700 dark:text-red-400"
                    >
                      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                      {errorFila}
                    </p>
                  )}
                </div>

                <div className="flex gap-2">
                  <Button
                    type="submit"
                    size="sm"
                    loading={pendiente}
                    disabled={nueva.length < 12}
                  >
                    <KeyRound className="size-4" aria-hidden />
                    Guardar contraseña
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={pendiente}
                    onClick={cerrarCambio}
                  >
                    Cancelar
                  </Button>
                </div>
              </form>
            )}
          </li>
        ))}
      </ul>

      {invitaciones.length > 0 && (
        <div className="mt-4">
          <p className="text-muted text-xs font-medium tracking-wide uppercase">
            Invitaciones pendientes
          </p>
          <ul className="mt-2 space-y-1">
            {invitaciones.map((i) => (
              <li
                key={i.id}
                className="border-ink-700/8 flex flex-wrap items-center justify-between gap-3 border-b py-3 last:border-0 dark:border-white/8"
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-sm font-medium">
                    <Mail className="text-muted size-3.5" aria-hidden />
                    {i.email}
                  </p>
                  <p className="text-muted flex items-center gap-1.5 text-xs">
                    <Clock className="size-3" aria-hidden />
                    caduca el {formatDate(i.expiraEn, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={TONO_ROL[i.rol as keyof typeof TONO_ROL] ?? "neutral"}>
                    {i.rol}
                  </Badge>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={pendiente}
                    onClick={() => revocar(i.id)}
                    aria-label={`Revocar invitación a ${i.email}`}
                  >
                    <XCircle className="size-4" aria-hidden />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div aria-live="polite" className="[&:not(:empty)]:mt-4">
        {aviso && (
          <p className="flex items-start gap-2 rounded-2xl bg-emerald-600/12 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200">
            <Check className="mt-0.5 size-4 shrink-0" aria-hidden />
            {aviso}
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="flex items-start gap-2 text-sm text-red-700 dark:text-red-400"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
            {error}
          </p>
        )}
      </div>

      {modo ? (
        <form
          onSubmit={enviar}
          className="border-ink-700/10 mt-5 space-y-4 border-t pt-5 dark:border-white/10"
        >
          <p className="text-sm font-medium">
            {modo === "crear" ? "Crear cuenta con contraseña" : "Invitar por correo"}
          </p>

          <Field htmlFor="equipo-email" label="Correo de la persona">
            <Input
              id="equipo-email"
              type="email"
              required
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nombre@feanware.com"
            />
          </Field>

          {modo === "crear" && (
            <>
              <Field htmlFor="equipo-nombre" label="Nombre" hint="Opcional">
                <Input
                  id="equipo-nombre"
                  autoComplete="off"
                  maxLength={80}
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Cómo se verá en el panel"
                />
              </Field>

              <CampoContrasena
                id="equipo-contrasena"
                valor={contrasena}
                alCambiar={setContrasena}
                alFallar={setError}
                ayuda="Tú la conoces al crearla: pásasela por un canal seguro y que la cambie cuando pueda. Esta pantalla no la vuelve a mostrar y en auditoría solo queda quién creó la cuenta."
              />
            </>
          )}

          <div>
            <p className="mb-1.5 text-sm font-medium">Rol</p>
            <div className="flex flex-wrap gap-2">
              {(["admin", "soporte", "lectura"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRol(r)}
                  aria-pressed={rol === r}
                  className={
                    rol === r
                      ? "bg-honey-300 text-ink-700 min-h-11 cursor-pointer rounded-full px-4 text-sm font-medium"
                      : "border-ink-700/15 text-muted hover:text-foreground min-h-11 cursor-pointer rounded-full border px-4 text-sm font-medium transition-colors duration-200 dark:border-white/15"
                  }
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              type="submit"
              size="sm"
              loading={pendiente}
              disabled={modo === "crear" && contrasena.length < 12}
            >
              <UserPlus className="size-4" aria-hidden />
              {modo === "crear" ? "Crear cuenta" : "Enviar invitación"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={pendiente}
              onClick={limpiar}
            >
              Cancelar
            </Button>
          </div>
        </form>
      ) : (
        <div className="mt-5 flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => abrir("crear")}>
            <KeyRound className="size-4" aria-hidden />
            Crear con contraseña
          </Button>
          <Button size="sm" variant="secondary" onClick={() => abrir("invitar")}>
            <Plus className="size-4" aria-hidden />
            Invitar por correo
          </Button>
        </div>
      )}
    </div>
  );
}
