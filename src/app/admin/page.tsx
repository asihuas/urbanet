"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/components/auth/AuthProvider";

const notificationMatrix = [
  { label: "Nuevo anuncio", email: true, inApp: true },
  { label: "Reserva aprobada", email: false, inApp: true },
  { label: "Cargo emitido", email: true, inApp: true },
  { label: "Pago registrado", email: true, inApp: false },
  { label: "Incidencia creada", email: false, inApp: true },
];

export default function AdminPage() {
  const { user, users } = useAuth();

  if (!user) {
    return (
      <div className="py-10">
        <section className="mx-auto max-w-3xl space-y-4 rounded-3xl border bg-white p-8 text-center shadow-card dark:border-slate-800 dark:bg-slate-900">
          <h1 className="text-3xl font-semibold text-gray-900 dark:text-gray-100">Backoffice UrbaNet</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Inicia sesion como administrador para evaluar la experiencia completa del panel.
          </p>
          <Button asChild className="h-11">
            <Link href="/auth">Iniciar sesion</Link>
          </Button>
        </section>
      </div>
    );
  }

  if (user.role !== "ADMIN" && user.role !== "SUPERADMIN") {
    return (
      <div className="py-10">
        <section className="mx-auto max-w-3xl space-y-4 rounded-3xl border bg-white p-8 text-center shadow-card dark:border-slate-800 dark:bg-slate-900">
          <h1 className="text-3xl font-semibold text-gray-900 dark:text-gray-100">Acceso solo para administradores</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Usa el portal de residente para revisar tus reservas, anuncios y pagos simulados.
          </p>
          <Button asChild variant="outline" className="h-11">
            <Link href="/residente">Ir al portal residente</Link>
          </Button>
        </section>
      </div>
    );
  }

  const managedUsers = [...users].reverse();

  return (
    <div className="space-y-8 py-4">
      <section className="rounded-3xl border bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
        <p className="text-xs uppercase tracking-[0.4em] text-gray-400 dark:text-gray-500">Administrador</p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900 dark:text-gray-100">Backoffice UrbaNet</h1>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          Configura comunidad, usuarios, reservas, anuncios y finanzas desde un solo panel. La informacion es de
          referencia para validar la experiencia sin depender de un backend real.
        </p>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-3xl border bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">1. Comunidad y usuarios</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Edita datos maestros, invita administradores y lleva control de altas y bajas.
          </p>
          <div className="mt-4 space-y-3 text-sm text-gray-600 dark:text-gray-300">
            <label className="block">
              Nombre
              <input className="mt-1 w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" />
            </label>
            <label className="block">
              Direccion
              <input className="mt-1 w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" />
            </label>
            <Button type="button" className="w-full">
              Guardar cambios
            </Button>
          </div>
          <div className="mt-6">
            <p className="text-xs uppercase tracking-[0.3em] text-gray-400 dark:text-gray-500">Usuarios registrados</p>
            <ul className="mt-3 space-y-2 text-sm">
              {managedUsers.map((member) => (
                <li key={member.id} className="rounded-xl border px-3 py-2 dark:border-slate-700">
                  <p className="font-medium text-gray-900 dark:text-gray-100">{member.name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {member.email} - {member.role} - {member.status ?? "Activo"}
                  </p>
                </li>
              ))}
              {managedUsers.length === 0 && (
                <li className="rounded-xl border px-3 py-2 text-sm text-gray-500 dark:border-slate-700 dark:text-gray-400">
                  Aun no hay usuarios. Crea al primer administrador usando el formulario de acceso.
                </li>
              )}
            </ul>
          </div>
        </article>

        <article className="rounded-3xl border bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">2. Areas comunes</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Define reglas de uso, horarios y buffers entre reservas.
          </p>
          <div className="mt-4 grid gap-3 text-sm text-gray-600 dark:text-gray-300">
            <label className="block">
              Area
              <input className="mt-1 w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" placeholder="Zona BBQ" />
            </label>
            <label className="block">
              Horario disponible
              <input className="mt-1 w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" placeholder="09:00 - 22:00" />
            </label>
            <label className="block">
              Buffer (min)
              <input type="number" className="mt-1 w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" defaultValue={30} />
            </label>
            <Button type="button">Agregar area</Button>
          </div>
        </article>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-3xl border bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">3. Anuncios</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Publica avisos y define audiencias especificas.
          </p>
          <div className="mt-4 space-y-3 text-sm text-gray-600 dark:text-gray-300">
            <label className="block">
              Titulo
              <input className="mt-1 w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" />
            </label>
            <label className="block">
              Audiencia
              <select className="mt-1 w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900">
                <option>Toda la comunidad</option>
                <option>Torre A</option>
                <option>Unidad especifica</option>
              </select>
            </label>
            <label className="block">
              Contenido
              <textarea rows={3} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" />
            </label>
            <Button type="button">Publicar</Button>
          </div>
        </article>

        <article className="rounded-3xl border bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">4. Reservas</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Controla aprobaciones y bloqueos por deuda.
          </p>
          <div className="mt-4 grid gap-3 text-sm text-gray-600 dark:text-gray-300">
            <label className="block">
              Aprobacion
              <select className="mt-1 w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900">
                <option>Automatica</option>
                <option>Manual</option>
              </select>
            </label>
            <label className="block">
              Bloquear por deuda
              <select className="mt-1 w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900">
                <option>No</option>
                <option>15 dias</option>
                <option>30 dias</option>
              </select>
            </label>
            <label className="block">
              Buffer de limpieza (min)
              <input type="number" defaultValue={30} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" />
            </label>
          </div>
        </article>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-3xl border bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">5. Cobros y pagos</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Emite cargos con montos, vencimientos y periodicidad.
          </p>
          <div className="mt-4 grid gap-3 text-sm text-gray-600 dark:text-gray-300">
            <input placeholder="Concepto" className="rounded-xl border px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
            <input placeholder="Monto" type="number" className="rounded-xl border px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
            <input placeholder="Vencimiento" type="date" className="rounded-xl border px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
            <Button type="button">Emitir cargo</Button>
          </div>
        </article>

        <article className="rounded-3xl border bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">6. Reclamos e incidencias</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Asigna responsables y da seguimiento.
          </p>
          <div className="mt-4 space-y-3 text-sm text-gray-600 dark:text-gray-300">
            <input placeholder="Categoria" className="w-full rounded-xl border px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
            <textarea rows={3} placeholder="Descripcion" className="w-full rounded-xl border px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
            <Button type="button">Registrar reclamo</Button>
          </div>
        </article>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-3xl border bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">7. Auditoria y seguridad</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Registra eventos criticos para revisar acciones relevantes de usuarios.
          </p>
          <div className="mt-4 space-y-3 text-sm text-gray-600 dark:text-gray-300">
            <div className="rounded-xl border px-3 py-2 dark:border-slate-700">
              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">Bitacora del dia</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">4 acciones registradas, todo en orden.</p>
            </div>
            <div className="rounded-xl border px-3 py-2 dark:border-slate-700">
              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">Intentos fallidos</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">No se detectaron accesos sospechosos.</p>
            </div>
            <Button type="button">Descargar log</Button>
          </div>
        </article>

        <article className="rounded-3xl border bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">8. Matriz de notificaciones</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Define los canales por defecto para cada evento operativo.
          </p>
          <div className="mt-4 overflow-hidden rounded-2xl border dark:border-slate-700">
            <div className="grid grid-cols-3 bg-gray-50 px-4 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-gray-400 dark:bg-slate-800 dark:text-slate-400">
              <span>Evento</span>
              <span>Correo</span>
              <span>In App</span>
            </div>
            {notificationMatrix.map((item) => (
              <div
                key={item.label}
                className="grid grid-cols-3 items-center gap-4 border-b px-4 py-3 text-sm text-gray-600 last:border-b-0 dark:border-slate-800 dark:text-gray-300"
              >
                <span>{item.label}</span>
                <span>{item.email ? "Activado" : "Desactivado"}</span>
                <span>{item.inApp ? "Activado" : "Desactivado"}</span>
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}

