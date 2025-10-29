"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/components/auth/AuthProvider";

const residentAnnouncements = [
  { title: "Actualizacion reglamento", audience: "Toda la comunidad", date: "Hace 2 horas" },
  { title: "Cierre estacionamientos", audience: "Torre B", date: "Ayer" },
];

const residentReservations = [
  { area: "Zona BBQ", date: "01 Ago 16:00 - 20:00", status: "Aprobada" },
  { area: "Cowork", date: "Hoy 10:00 - 12:00", status: "Pendiente" },
];

const residentCharges = [
  { concept: "Mantenimiento Agosto", due: "05 Ago", amount: "S/ 150.50", status: "Pendiente" },
  { concept: "Fondo de reserva", due: "10 Ago", amount: "S/ 80.00", status: "Pagado" },
];

const residentDocuments = [
  { name: "Reglamento 2025.pdf", category: "Reglamento", audience: "Comunidad completa" },
  { name: "Acta junio.pdf", category: "Acta", audience: "Torre A" },
];

const notificationPrefs = [
  { label: "Anuncio nuevo", email: true, inApp: true },
  { label: "Reserva aprobada", email: false, inApp: true },
  { label: "Cargo emitido", email: true, inApp: true },
  { label: "Pago registrado", email: true, inApp: false },
  { label: "Reclamo actualizado", email: false, inApp: true },
];

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4 rounded-3xl border bg-white p-6 shadow-card">
      <header className="space-y-1">
        <h2 className="text-2xl font-semibold text-gray-900">{title}</h2>
        <p className="text-sm text-gray-500">{description}</p>
      </header>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export default function ResidentPage() {
  const { user, initializing } = useAuth();

  if (initializing) {
    return (
      <div className="rounded-3xl border bg-white p-8 text-center shadow-card">
        <h1 className="text-2xl font-semibold text-gray-900">Portal residente</h1>
        <p className="mt-2 text-sm text-gray-500">Cargando tu informacion...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="rounded-3xl border bg-white p-8 text-center shadow-card">
        <h1 className="text-2xl font-semibold text-gray-900">Portal residente</h1>
        <p className="mt-2 text-sm text-gray-500">Inicia sesion para ver tus datos y reservas.</p>
        <Button asChild className="mt-6">
          <Link href="/auth">Ir a login</Link>
        </Button>
      </div>
    );
  }

  if (user.role !== "RESIDENT") {
    return (
      <div className="rounded-3xl border bg-white p-8 text-center shadow-card">
        <h1 className="text-2xl font-semibold text-gray-900">Solo residentes</h1>
        <p className="mt-2 text-sm text-gray-500">
          Usa la vista de admin para gestionar la comunidad.
        </p>
        <Button asChild className="mt-6" variant="outline">
          <Link href="/admin">Ir al backoffice</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8 py-4">
      <header className="rounded-3xl border bg-gradient-to-r from-blue-900 to-indigo-700 p-6 text-white shadow-card">
        <p className="text-xs uppercase tracking-[0.3em] text-white/60">Residente</p>
        <h1 className="mt-2 text-3xl font-semibold">Tu espacio en UrbaNet</h1>
        <p className="mt-2 text-sm text-white/80">
          Consulta tus anuncios, reservas, pagos y documentos. La informacion es solo de referencia.
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-white/30 bg-white/10 p-4">
            <p className="text-xs uppercase tracking-[0.3em] text-white/70">Unidad</p>
            <p className="mt-2 text-2xl font-semibold">
              {user.unitCode ?? "Sin unidad asignada"}
            </p>
            <p className="text-xs text-white/70">Codigo interno</p>
          </div>
          <div className="rounded-2xl border border-white/30 bg-white/10 p-4">
            <p className="text-xs uppercase tracking-[0.3em] text-white/70">Estado de cuenta</p>
            <p className="mt-2 text-2xl font-semibold">1 cargo pendiente</p>
            <p className="text-xs text-white/70">Manten al dia tus pagos.</p>
          </div>
          <div className="rounded-2xl border border-white/30 bg-white/10 p-4">
            <p className="text-xs uppercase tracking-[0.3em] text-white/70">Reservas activas</p>
            <p className="mt-2 text-2xl font-semibold">2</p>
            <p className="text-xs text-white/70">Puedes editar o cancelar desde aqui.</p>
          </div>
        </div>
      </header>

      <Section
        title="1. Perfil"
        description="Actualiza tu informacion y revisa tu unidad asignada."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm font-medium text-gray-700">
            Nombre
            <input
              type="text"
              defaultValue={user.name}
              className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
            />
          </label>
          <label className="text-sm font-medium text-gray-700">
            Correo
            <input
              type="email"
              defaultValue={user.email}
              className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
            />
          </label>
          <label className="text-sm font-medium text-gray-700">
            Telefono
            <input type="tel" placeholder="+51 900 000 000" className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" />
          </label>
          <label className="text-sm font-medium text-gray-700">
            Foto (opcional)
            <input type="file" className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" />
          </label>
        </div>
        <div className="rounded-2xl border bg-gray-50 p-4 text-sm text-gray-600">
          <p className="font-semibold text-gray-900">Unidad asignada</p>
          <p>{user.unitCode ?? "Aun no asignado"}</p>
          <p className="text-xs text-gray-500">Las actualizaciones requieren aprobacion del admin.</p>
        </div>
      </Section>

      <Section
        title="2. Muro y anuncios"
        description="Visualiza los comunicados dirigidos a ti."
      >
        <div className="space-y-3">
          {residentAnnouncements.map((item) => (
            <article
              key={item.title}
              className="rounded-2xl border bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-lg font-semibold text-gray-900">{item.title}</p>
                  <p className="text-xs uppercase tracking-[0.3em] text-gray-400">
                    {item.audience}
                  </p>
                </div>
                <span className="text-xs text-gray-500">{item.date}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-sm text-gray-600">
                <button
                  type="button"
                  className="rounded-full border px-3 py-1 text-xs font-semibold text-gray-700"
                >
                  Marcar como leido
                </button>
                <button
                  type="button"
                  className="rounded-full border px-3 py-1 text-xs font-semibold text-gray-700"
                >
                  Descargar adjunto
                </button>
              </div>
            </article>
          ))}
        </div>
      </Section>

      <Section
        title="3. Reservas"
        description="Crea, edita o cancela reservas segun las reglas vigentes."
      >
        <div className="overflow-hidden rounded-2xl border">
          <div className="grid grid-cols-3 bg-gray-50 px-4 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">
            <span>Area</span>
            <span>Horario</span>
            <span>Estado</span>
          </div>
          {residentReservations.map((item) => (
            <div
              key={item.area}
              className="grid grid-cols-3 items-center border-t px-4 py-3 text-sm text-gray-600"
            >
              <span className="font-semibold text-gray-900">{item.area}</span>
              <span>{item.date}</span>
              <span>
                <span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-700">
                  {item.status}
                </span>
              </span>
            </div>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <label className="text-sm font-medium text-gray-700">
            Area
            <select className="mt-1 w-full rounded-xl border px-3 py-2 text-sm">
              <option>Zona BBQ</option>
              <option>Salon comunal</option>
              <option>Cowork</option>
            </select>
          </label>
          <label className="text-sm font-medium text-gray-700">
            Fecha
            <input type="date" className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" />
          </label>
          <label className="text-sm font-medium text-gray-700">
            Desde
            <input type="time" className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" />
          </label>
          <label className="text-sm font-medium text-gray-700">
            Hasta
            <input type="time" className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" />
          </label>
          <label className="md:col-span-2 text-sm font-medium text-gray-700">
            Notas
            <textarea rows={2} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" />
          </label>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button type="button">Crear reserva</Button>
          <Button type="button" variant="outline">
            Ver reglas del area
          </Button>
        </div>
        <div className="rounded-2xl border bg-gray-50 p-4 text-sm text-gray-600">
          <p className="font-semibold text-gray-900">Reglas compartidas</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Sin solapamientos por area.</li>
            <li>Tope 2 reservas activas por unidad.</li>
            <li>Antelacion minima 48h, maxima 30 dias.</li>
            <li>Respeta buffer de limpieza de 30 minutos.</li>
            <li>Reservas bloqueadas si existen deudas mayores a 30 dias.</li>
          </ul>
        </div>
      </Section>

      <Section
        title="4. Pagos"
        description="Consulta tus cargos, registra comprobantes y revisa historico."
      >
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border bg-gray-50 p-4">
            <p className="text-xs uppercase tracking-[0.3em] text-gray-400">Pendiente</p>
            <p className="mt-2 text-3xl font-semibold text-gray-900">S/ 150.50</p>
            <p className="text-xs text-gray-500">Vence 05 Ago</p>
          </div>
          <div className="rounded-2xl border bg-gray-50 p-4">
            <p className="text-xs uppercase tracking-[0.3em] text-gray-400">Pagado</p>
            <p className="mt-2 text-3xl font-semibold text-gray-900">S/ 80.00</p>
            <p className="text-xs text-gray-500">Ultimo pago 10 Jul</p>
          </div>
          <div className="rounded-2xl border bg-gray-50 p-4">
            <p className="text-xs uppercase tracking-[0.3em] text-gray-400">Historial</p>
            <p className="mt-2 text-3xl font-semibold text-gray-900">12 pagos</p>
            <p className="text-xs text-gray-500">Descarga tus recibos.</p>
          </div>
        </div>
        <div className="overflow-hidden rounded-2xl border">
          <div className="grid grid-cols-4 bg-gray-50 px-4 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">
            <span>Concepto</span>
            <span>Vence</span>
            <span>Monto</span>
            <span>Estado</span>
          </div>
          {residentCharges.map((charge) => (
            <div
              key={charge.concept}
              className="grid grid-cols-4 items-center border-t px-4 py-3 text-sm text-gray-600"
            >
              <span className="font-semibold text-gray-900">{charge.concept}</span>
              <span>{charge.due}</span>
              <span>{charge.amount}</span>
              <span>
                <span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-700">
                  {charge.status}
                </span>
              </span>
            </div>
          ))}
        </div>
        <label className="text-sm font-medium text-gray-700">
          Registrar pago
          <div className="mt-1 grid gap-3 md:grid-cols-3">
            <input type="number" placeholder="Monto" className="rounded-xl border px-3 py-2 text-sm" />
            <input type="text" placeholder="Metodo" className="rounded-xl border px-3 py-2 text-sm" />
            <input type="file" className="rounded-xl border px-3 py-2 text-sm" />
          </div>
        </label>
        <Button type="button" variant="outline">
          Subir comprobante
        </Button>
      </Section>

      <Section
        title="5. Reclamos"
        description="Reporta incidencias y revisa el seguimiento."
      >
        <div className="grid gap-4 md:grid-cols-3">
          <label className="text-sm font-medium text-gray-700">
            Categoria
            <select className="mt-1 w-full rounded-xl border px-3 py-2 text-sm">
              <option>Servicios generales</option>
              <option>Seguridad</option>
              <option>Convivencia</option>
            </select>
          </label>
          <label className="text-sm font-medium text-gray-700">
            Prioridad
            <select className="mt-1 w-full rounded-xl border px-3 py-2 text-sm">
              <option>Normal</option>
              <option>Alta</option>
            </select>
          </label>
          <label className="text-sm font-medium text-gray-700">
            Adjuntar fotos
            <input type="file" multiple className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" />
          </label>
        </div>
        <label className="text-sm font-medium text-gray-700">
          Descripcion
          <textarea rows={3} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" />
        </label>
        <Button type="button">Enviar reclamo</Button>
      </Section>

      <Section
        title="6. Documentos"
        description="Consulta los archivos publicados para tu audiencia."
      >
        <div className="overflow-hidden rounded-2xl border">
          <div className="grid grid-cols-3 bg-gray-50 px-4 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">
            <span>Documento</span>
            <span>Categoria</span>
            <span>Audiencia</span>
          </div>
          {residentDocuments.map((doc) => (
            <div
              key={doc.name}
              className="grid grid-cols-3 items-center border-t px-4 py-3 text-sm text-gray-600"
            >
              <span className="font-semibold text-gray-900">{doc.name}</span>
              <span>{doc.category}</span>
              <span>{doc.audience}</span>
            </div>
          ))}
        </div>
        <Button type="button" variant="outline">
          Descargar seleccion
        </Button>
      </Section>

      <Section
        title="7. Notificaciones"
        description="Configura como deseas recibir avisos."
      >
        <div className="overflow-hidden rounded-2xl border">
          <div className="grid grid-cols-3 bg-gray-50 px-4 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">
            <span>Evento</span>
            <span>Email</span>
            <span>In-app</span>
          </div>
          {notificationPrefs.map((pref) => (
            <div
              key={pref.label}
              className="grid grid-cols-3 items-center border-t px-4 py-3 text-sm text-gray-600"
            >
              <span className="font-semibold text-gray-900">{pref.label}</span>
              <span>
                <input type="checkbox" checked={pref.email} readOnly className="size-4 rounded border-gray-300" />
              </span>
              <span>
                <input type="checkbox" checked={pref.inApp} readOnly className="size-4 rounded border-gray-300" />
              </span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="outline">
            Guardar preferencias
          </Button>
          <Button type="button" variant="ghost">
            Silenciar temporalmente
          </Button>
        </div>
      </Section>
    </div>
  );
}
