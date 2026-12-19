import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { twoFactor } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { db } from "./db/client";
import * as adminSchema from "./db/schema-admin";
import { env } from "./env";
import { mfaAdminObligatorio } from "./modules/ajustes-panel";

export const ROLES = ["admin", "soporte", "lectura"] as const;
export type Rol = (typeof ROLES)[number];

/**
 * Instancia separada para el equipo.
 *
 * Es deliberadamente otra instancia, no un campo de rol sobre la cuenta de
 * usuario: tablas propias, cookie propia y ruta propia. Así una sesión de la
 * app nunca sirve en /admin, ni la del panel en la app, que es justo lo que
 * pide el documento. Si se filtra la sesión de un usuario, el panel sigue
 * cerrado.
 *
 * Hay dos con la misma configuración: una con el plugin de segundo factor y
 * otra sin él. Si el segundo factor se exige o no es un ajuste de la base de
 * datos que se puede cambiar en caliente, y un plugin no se puede quitar de una
 * instancia ya creada. Comparten tablas y cookie, así que una sesión sirve con
 * cualquiera de las dos; `authAdminActual()` elige la que toca.
 */
function crearAuth(conSegundoFactor: boolean) {
  return betterAuth({
    appName: "Intimate Panel",
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    basePath: "/api/admin-auth",

    database: drizzleAdapter(db, {
      provider: "pg",
      schema: adminSchema,
    }),

    emailAndPassword: {
      enabled: true,
      minPasswordLength: 12,
      // Nadie se registra por su cuenta: las cuentas las crea el script de
      // seed o un admin desde el panel. Sin esto, /api/admin-auth/sign-up/email
      // quedaría abierto a internet.
      disableSignUp: true,
    },

    user: {
      modelName: "adminUser",
      additionalFields: {
        rol: {
          type: "string",
          required: false,
          defaultValue: "lectura",
          // No se acepta desde la petición: el rol no se elige a sí mismo.
          input: false,
        },
      },
    },
    session: {
      modelName: "adminSession",
      // 8 horas, como define el documento para el panel.
      expiresIn: 60 * 60 * 8,
      updateAge: 60 * 60,
    },
    account: { modelName: "adminAccount" },
    verification: { modelName: "adminVerification" },

    plugins: [
      // Sin segundo factor el plugin ni se registra, para que tampoco se pida
      // el código a quien ya lo tenía activado. Al volver a encenderlo, esas
      // cuentas siguen con su configuración.
      ...(conSegundoFactor
        ? [
            twoFactor({
              issuer: "Intimate Panel",
              schema: { twoFactor: { modelName: "adminTwoFactor" } },
            }),
          ]
        : []),
      nextCookies(),
    ],

    advanced: {
      cookiePrefix: "intimate_admin",
    },
  });
}

const authSinSegundoFactor = crearAuth(false);
const authConSegundoFactor = crearAuth(true);

export type AuthAdmin = typeof authSinSegundoFactor;
export type AdminSession = AuthAdmin["$Infer"]["Session"];

/**
 * La instancia que corresponde según el ajuste de Configuración. La de segundo
 * factor es un superconjunto de la otra, por eso se puede devolver con el mismo
 * tipo: quien la usa solo necesita sesión, manejador y contexto.
 */
export async function authAdminActual(): Promise<AuthAdmin> {
  return (await mfaAdminObligatorio())
    ? (authConSegundoFactor as AuthAdmin)
    : authSinSegundoFactor;
}

// El CLI de Better Auth solo reconoce un export por defecto o uno llamado
// `auth`. Se exporta la que lleva todos los plugins, para que regenerar el
// esquema del panel incluya las tablas del segundo factor.
export default authConSegundoFactor;
