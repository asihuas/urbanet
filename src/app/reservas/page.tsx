"use client";

import { useMemo, useState } from "react";
import {
  addDays,
  eachDayOfInterval,
  endOfDay,
  endOfMonth,
  endOfWeek,
  format,
  isAfter,
  isBefore,
  isSameDay,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subDays,
} from "date-fns";
import { es } from "date-fns/locale";
import {
  Bell,
  CalendarCheck,
  Calendar as CalendarIcon,
  Check,
  Clock,
  Edit3,
  Info,
  Users,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  useReservations,
  type Reservation,
  type ReservationArea,
} from "@/components/reservas/ReservationsProvider";
import { cn } from "@/lib/utils";

type ViewMode = "day" | "week" | "month";

const viewModes: { value: ViewMode; label: string }[] = [
  { value: "day", label: "Día" },
  { value: "week", label: "Semana" },
  { value: "month", label: "Mes" },
];

const statusLabels: Record<Reservation["status"], string> = {
  PENDING: "Pendiente",
  APPROVED: "Aprobada",
  CANCELLED: "Cancelada",
};

const statusClassNames: Record<Reservation["status"], string> = {
  PENDING: "bg-amber-100 text-amber-700 border border-amber-200",
  APPROVED: "bg-emerald-100 text-emerald-700 border border-emerald-200",
  CANCELLED: "bg-rose-100 text-rose-700 border border-rose-200",
};

function toInputValue(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function getRange(viewMode: ViewMode, referenceDate: Date) {
  switch (viewMode) {
    case "day":
      return {
        start: startOfDay(referenceDate),
        end: endOfDay(referenceDate),
      };
    case "week":
      return {
        start: startOfWeek(referenceDate, { weekStartsOn: 1 }),
        end: endOfWeek(referenceDate, { weekStartsOn: 1 }),
      };
    case "month":
    default:
      return {
        start: startOfMonth(referenceDate),
        end: endOfMonth(referenceDate),
      };
  }
}

function formatRangeLabel(viewMode: ViewMode, referenceDate: Date) {
  if (viewMode === "day") {
    return format(referenceDate, "EEEE d 'de' MMMM yyyy", { locale: es });
  }
  const { start, end } = getRange(viewMode, referenceDate);
  if (viewMode === "week") {
    return `${format(start, "d MMM", { locale: es })} – ${format(end, "d MMM yyyy", { locale: es })}`;
  }
  return format(referenceDate, "MMMM yyyy", { locale: es });
}

function shiftReference(viewMode: ViewMode, referenceDate: Date, direction: "prev" | "next") {
  const delta = direction === "next" ? 1 : -1;
  if (viewMode === "day") return addDays(referenceDate, delta);
  if (viewMode === "week") return addDays(referenceDate, delta * 7);
  return addDays(referenceDate, delta * 30);
}

function getAllowedDaysLabel(allowedDays: number[]) {
  const ordered = [...allowedDays].sort((a, b) => a - b);
  const dayNames = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  return ordered.map((day) => dayNames[day]).join(" · ");
}

export default function ReservasPage() {
  const { user } = useAuth();
  const {
    areas,
    reservations,
    notifications,
    createReservation,
    updateReservation,
    cancelReservation,
    approveReservation,
    getAreaById,
  } = useReservations();

  const [selectedAreaId, setSelectedAreaId] = useState<string>(() => areas[0]?.id ?? "");
  const [viewMode, setViewMode] = useState<ViewMode>("week");
  const [referenceDate, setReferenceDate] = useState<Date>(new Date());
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formState, setFormState] = useState({
    start: "",
    end: "",
    notes: "",
    guests: "",
  });
  const [feedback, setFeedback] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const resolvedAreaId = useMemo(() => {
    if (!selectedAreaId) {
      return areas[0]?.id ?? "";
    }
    return areas.some((area) => area.id === selectedAreaId) ? selectedAreaId : areas[0]?.id ?? "";
  }, [areas, selectedAreaId]);

  const selectedArea = useMemo<ReservationArea | undefined>(
    () => (resolvedAreaId ? getAreaById(resolvedAreaId) : undefined),
    [getAreaById, resolvedAreaId],
  );

  const { start: rangeStart, end: rangeEnd } = useMemo(
    () => getRange(viewMode, referenceDate),
    [referenceDate, viewMode],
  );

  const areaReservations = useMemo(() => {
    if (!resolvedAreaId) return [];
    return reservations
      .filter((reservation) => reservation.areaId === resolvedAreaId)
      .filter((reservation) => {
        const start = parseISO(reservation.start);
        const end = parseISO(reservation.end);
        return isBefore(start, rangeEnd) && isAfter(end, rangeStart);
      })
      .sort((a, b) => parseISO(a.start).getTime() - parseISO(b.start).getTime());
  }, [rangeEnd, rangeStart, reservations, resolvedAreaId]);

  const calendarDays = useMemo(() => {
    return eachDayOfInterval({ start: rangeStart, end: rangeEnd });
  }, [rangeEnd, rangeStart]);

  const userReservations = useMemo(() => {
    if (!user) return [];
    return reservations
      .filter((reservation) => reservation.userId === user.id)
      .sort((a, b) => parseISO(a.start).getTime() - parseISO(b.start).getTime());
  }, [reservations, user]);

  const pendingReservations = useMemo(() => {
    if (!user) return [];
    if (user.role === "ADMIN" || user.role === "SUPERADMIN") {
      return reservations
        .filter((reservation) => reservation.status === "PENDING")
        .sort((a, b) => parseISO(a.start).getTime() - parseISO(b.start).getTime());
    }
    return [];
  }, [reservations, user]);

  const notificationsFeed = useMemo(
    () =>
      [...notifications]
        .sort((a, b) => parseISO(b.createdAt).getTime() - parseISO(a.createdAt).getTime())
        .slice(0, 10),
    [notifications],
  );

  const resetForm = () => {
    setFormState({
      start: "",
      end: "",
      notes: "",
      guests: "",
    });
    setFeedback(null);
    setSuccessMessage(null);
  };

  const openCreateForm = () => {
    resetForm();
    setEditingId(null);
    setFormOpen(true);
    const defaultStart = addDays(startOfDay(new Date()), 1);
    const defaultEnd = addDays(startOfDay(new Date()), 1);
    defaultStart.setHours(18, 0, 0, 0);
    defaultEnd.setHours(20, 0, 0, 0);
    setFormState({
      start: toInputValue(defaultStart.toISOString()),
      end: toInputValue(defaultEnd.toISOString()),
      notes: "",
      guests: "",
    });
  };

  const openEditForm = (reservation: Reservation) => {
    setEditingId(reservation.id);
    setFormOpen(true);
    setFeedback(null);
    setSuccessMessage(null);
    setFormState({
      start: toInputValue(reservation.start),
      end: toInputValue(reservation.end),
      notes: reservation.notes ?? "",
      guests: reservation.guests?.toString() ?? "",
    });
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);
    setSuccessMessage(null);

    if (!user) {
      setFeedback("Debes iniciar sesión para gestionar reservas.");
      return;
    }

    if (!resolvedAreaId) {
      setFeedback("Selecciona un área antes de continuar.");
      return;
    }

    if (!formState.start || !formState.end) {
      setFeedback("Completa las fechas de inicio y fin.");
      return;
    }

    const startDate = new Date(formState.start);
    const endDate = new Date(formState.end);

  const payload = {
      areaId: resolvedAreaId,
      start: startDate.toISOString(),
      end: endDate.toISOString(),
      notes: formState.notes.trim() ? formState.notes.trim() : undefined,
      guests: formState.guests ? Number(formState.guests) : undefined,
    };

    try {
      if (editingId) {
        updateReservation(
          {
            id: editingId,
            start: payload.start,
            end: payload.end,
            notes: payload.notes,
            guests: payload.guests,
          },
          user,
        );
        setSuccessMessage("Reserva actualizada correctamente. Si requiere aprobación, volverá a estado pendiente.");
      } else {
        const reservation = createReservation(payload, user);
        setSuccessMessage(
          reservation.status === "PENDING"
            ? "Reserva creada y enviada a aprobación."
            : "Reserva creada y aprobada automáticamente.",
        );
      }
      setFormOpen(false);
      setEditingId(null);
      resetForm();
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo guardar la reserva.";
      setFeedback(message);
    }
  };

  const handleCancel = (reservation: Reservation) => {
    if (!user) {
      setFeedback("Debes iniciar sesión para cancelar una reserva.");
      return;
    }
    try {
      cancelReservation({ id: reservation.id }, user);
      setSuccessMessage("Reserva cancelada correctamente.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo cancelar la reserva.";
      setFeedback(message);
    }
  };

  const canEditReservation = (reservation: Reservation) => {
    if (!user) return false;
    if (reservation.status === "CANCELLED") return false;
    if (reservation.userId !== user.id) return false;
    const start = parseISO(reservation.start);
    return isAfter(start, addDays(new Date(), 0));
  };

  const canCancelReservation = (reservation: Reservation) => {
    if (!user) return false;
    if (reservation.status === "CANCELLED") return false;
    const start = parseISO(reservation.start);
    const now = new Date();
    if (reservation.userId === user.id) {
      return isAfter(start, subDays(now, 0));
    }
    return user.role === "ADMIN" || user.role === "SUPERADMIN";
  };

  const handleApprove = (reservation: Reservation) => {
    try {
      approveReservation(reservation.id);
      setSuccessMessage("Reserva aprobada correctamente.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo aprobar la reserva.";
      setFeedback(message);
    }
  };

  if (!user) {
    return (
      <section className="py-10">
        <div className="mx-auto max-w-3xl space-y-4 rounded-3xl border bg-white p-8 text-center shadow-card">
          <h1 className="text-3xl font-semibold text-gray-900">Reservas de áreas comunes</h1>
          <p className="text-sm text-gray-500">
            Inicia sesión para gestionar la disponibilidad de tus espacios, revisar reglas y crear reservas.
          </p>
          <Button asChild className="h-11">
            <a href="/auth">Ir al acceso</a>
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-8 py-4">
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-gray-900">Reservas de áreas comunes</h1>
          <p className="text-sm text-gray-500">
            Consulta disponibilidad, crea reservas y aplica reglas automáticas para cada espacio.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setFormOpen(false)}>
            Ver disponibilidad
          </Button>
          <Button onClick={openCreateForm}>Crear reserva</Button>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <section className="rounded-3xl border bg-white p-6 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {areas.map((area) => (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => setSelectedAreaId(area.id)}
                    className={cn(
                      "rounded-full px-4 py-2 text-sm font-semibold transition",
                      resolvedAreaId === area.id
                        ? "bg-gray-900 text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200",
                    )}
                  >
                    {area.name}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                {viewModes.map((mode) => (
                  <button
                    key={mode.value}
                    type="button"
                    onClick={() => setViewMode(mode.value)}
                    className={cn(
                      "rounded-full px-3 py-1 text-sm font-medium",
                      viewMode === mode.value
                        ? "bg-gray-900 text-white"
                        : "bg-gray-100 text-gray-500 hover:bg-gray-200",
                    )}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b pb-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  className="rounded-full border px-3 py-1 text-sm"
                  onClick={() => setReferenceDate(shiftReference(viewMode, referenceDate, "prev"))}
                >
                  Anterior
                </button>
                <span className="text-sm font-semibold uppercase tracking-[0.3em] text-gray-400">
                  {formatRangeLabel(viewMode, referenceDate)}
                </span>
                <button
                  type="button"
                  className="rounded-full border px-3 py-1 text-sm"
                  onClick={() => setReferenceDate(shiftReference(viewMode, referenceDate, "next"))}
                >
                  Siguiente
                </button>
              </div>
              <button
                type="button"
                className="inline-flex items-center gap-2 text-sm text-gray-500 underline"
                onClick={() => setReferenceDate(new Date())}
              >
                <CalendarIcon className="size-4" />
                Hoy
              </button>
            </div>

            <div className="mt-6 space-y-6">
              {calendarDays.map((day) => {
                const dayReservations = areaReservations.filter((reservation) =>
                  isSameDay(parseISO(reservation.start), day),
                );
                return (
                  <div
                    key={day.toISOString()}
                    className="rounded-2xl border border-dashed border-gray-200 p-4"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold uppercase tracking-[0.25em] text-gray-400">
                        {format(day, "EEEE d 'de' MMMM", { locale: es })}
                      </span>
                      {dayReservations.length === 0 && (
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-600">
                          Disponible
                        </span>
                      )}
                    </div>
                    <div className="mt-3 space-y-3">
                      {dayReservations.map((reservation) => {
                        const start = parseISO(reservation.start);
                        const end = parseISO(reservation.end);
                        const isOwner = reservation.userId === user.id;
                        return (
                          <div
                            key={reservation.id}
                            className="rounded-xl border bg-white/80 p-4 shadow-sm"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div>
                                <p className="text-sm font-medium text-gray-900">
                                  {format(start, "HH:mm")} – {format(end, "HH:mm")}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {isOwner ? "Tu reserva" : `Unidad ${reservation.unitCode ?? "sin asignar"}`}
                                </p>
                              </div>
                              <span
                                className={cn(
                                  "rounded-full px-3 py-1 text-xs font-semibold",
                                  statusClassNames[reservation.status],
                                )}
                              >
                                {statusLabels[reservation.status]}
                              </span>
                            </div>
                            {reservation.notes && (
                              <p className="mt-2 text-sm text-gray-600">{reservation.notes}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-3xl border bg-white p-6 shadow-card">
            <header className="flex items-center gap-3">
              <Info className="size-5 text-gray-500" />
              <h2 className="text-lg font-semibold text-gray-900">Reglas automáticas del área</h2>
            </header>
            {selectedArea ? (
              <div className="mt-4 grid gap-4 text-sm text-gray-600 md:grid-cols-2">
                <div className="rounded-2xl border bg-gray-50 p-4">
                  <p className="text-xs uppercase tracking-[0.3em] text-gray-400">Tope semanal</p>
                  <p className="mt-1 font-semibold text-gray-900">
                    {selectedArea.rules.maxHoursPerWeek}h y {selectedArea.rules.maxReservationsPerWeek} reservas
                  </p>
                  <p className="text-xs text-gray-500">Aplican por unidad registrada.</p>
                </div>
                <div className="rounded-2xl border bg-gray-50 p-4">
                  <p className="text-xs uppercase tracking-[0.3em] text-gray-400">Ventana de reserva</p>
                  <p className="mt-1 font-semibold text-gray-900">
                    Desde {selectedArea.rules.minAdvanceHours}h antes, hasta {selectedArea.rules.maxAdvanceDays} días.
                  </p>
                  <p className="text-xs text-gray-500">
                    Días disponibles: {getAllowedDaysLabel(selectedArea.rules.allowedDays)}
                  </p>
                </div>
                <div className="rounded-2xl border bg-gray-50 p-4">
                  <p className="text-xs uppercase tracking-[0.3em] text-gray-400">Buffer entre reservas</p>
                  <p className="mt-1 font-semibold text-gray-900">
                    {selectedArea.rules.bufferMinutes} minutos de preparación.
                  </p>
                  <p className="text-xs text-gray-500">Evita solapamientos con limpieza o montaje.</p>
                </div>
                <div className="rounded-2xl border bg-gray-50 p-4">
                  <p className="text-xs uppercase tracking-[0.3em] text-gray-400">Costos y aprobación</p>
                  <p className="mt-1 font-semibold text-gray-900">
                    {selectedArea.rules.costPerReservation
                      ? `S/ ${selectedArea.rules.costPerReservation.toFixed(2)}`
                      : "Sin costo"}
                  </p>
                  <p className="text-xs text-gray-500">
                    {selectedArea.rules.requireApproval
                      ? "Se requiere aprobación del administrador."
                      : "Aprobación automática al crear la reserva."}
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-gray-500">Selecciona un área para ver sus reglas.</p>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          {formOpen && (
            <section className="rounded-3xl border bg-white p-6 shadow-card">
              <header className="flex items-center gap-2">
                <CalendarCheck className="size-5 text-gray-500" />
                <h2 className="text-lg font-semibold text-gray-900">
                  {editingId ? "Editar reserva" : "Crear nueva reserva"}
                </h2>
              </header>
              <form className="mt-4 space-y-4" onSubmit={handleSubmit}>
                <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
                  Inicio
                  <input
                    type="datetime-local"
                    value={formState.start}
                    onChange={(event) => setFormState((prev) => ({ ...prev, start: event.target.value }))}
                    required
                    className="rounded-lg border px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary/40"
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
                  Fin
                  <input
                    type="datetime-local"
                    value={formState.end}
                    onChange={(event) => setFormState((prev) => ({ ...prev, end: event.target.value }))}
                    required
                    className="rounded-lg border px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary/40"
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
                  Invitados
                  <input
                    type="number"
                    min={0}
                    value={formState.guests}
                    onChange={(event) => setFormState((prev) => ({ ...prev, guests: event.target.value }))}
                    placeholder="Cantidad estimada"
                    className="rounded-lg border px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary/40"
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
                  Notas
                  <textarea
                    value={formState.notes}
                    onChange={(event) => setFormState((prev) => ({ ...prev, notes: event.target.value }))}
                    rows={3}
                    placeholder="Describe el propósito o necesidades especiales."
                    className="rounded-lg border px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary/40"
                  />
                </label>
                {feedback && (
                  <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{feedback}</p>
                )}
                {successMessage && (
                  <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{successMessage}</p>
                )}
                <div className="flex flex-wrap gap-3">
                  <Button type="submit" className="flex-1">
                    {editingId ? "Guardar cambios" : "Registrar reserva"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setFormOpen(false);
                      setEditingId(null);
                      resetForm();
                    }}
                  >
                    Cancelar
                  </Button>
                </div>
              </form>
            </section>
          )}

          <section className="rounded-3xl border bg-white p-6 shadow-card">
            <header className="flex items-center gap-2">
              <Clock className="size-5 text-gray-500" />
              <h2 className="text-lg font-semibold text-gray-900">Mis reservas</h2>
            </header>
            <div className="mt-4 space-y-4">
              {userReservations.length === 0 && (
                <p className="rounded-xl border border-dashed p-4 text-sm text-gray-500">
                  Aún no registras reservas. Empieza creando la primera.
                </p>
              )}
              {userReservations.map((reservation) => {
                const start = parseISO(reservation.start);
                const end = parseISO(reservation.end);
                return (
                  <div key={reservation.id} className="rounded-2xl border bg-gray-50 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {format(start, "EEE d MMMM", { locale: es })}
                        </p>
                        <p className="text-xs text-gray-500">
                          {format(start, "HH:mm")} – {format(end, "HH:mm")}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "rounded-full px-3 py-1 text-xs font-semibold",
                          statusClassNames[reservation.status],
                        )}
                      >
                        {statusLabels[reservation.status]}
                      </span>
                    </div>
                    {reservation.notes && <p className="mt-2 text-xs text-gray-600">{reservation.notes}</p>}
                    <div className="mt-3 flex flex-wrap gap-2 text-xs">
                      {canEditReservation(reservation) && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openEditForm(reservation)}
                          className="inline-flex items-center gap-1"
                        >
                          <Edit3 className="size-3.5" />
                          Editar
                        </Button>
                      )}
                      {canCancelReservation(reservation) && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => handleCancel(reservation)}
                          className="inline-flex items-center gap-1 text-rose-600 hover:bg-rose-50"
                        >
                          <XCircle className="size-3.5" />
                          Cancelar
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {pendingReservations.length > 0 && (
            <section className="rounded-3xl border bg-white p-6 shadow-card">
              <header className="flex items-center gap-2">
                <Check className="size-5 text-gray-500" />
                <h2 className="text-lg font-semibold text-gray-900">Reservas pendientes</h2>
              </header>
              <div className="mt-4 space-y-4">
                {pendingReservations.map((reservation) => {
                  const start = parseISO(reservation.start);
                  const end = parseISO(reservation.end);
                  const area = getAreaById(reservation.areaId);
                  return (
                    <div key={reservation.id} className="rounded-2xl border bg-gray-50 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-gray-900">
                            {area?.name ?? "Área desconocida"}
                          </p>
                          <p className="text-xs text-gray-500">
                            {format(start, "EEE d MMM, HH:mm", { locale: es })} – {format(end, "HH:mm", { locale: es })}
                          </p>
                          <p className="text-xs text-gray-400">
                            Solicitado por: {reservation.unitCode ?? "Unidad sin asignar"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleApprove(reservation)}
                            className="inline-flex items-center gap-1"
                          >
                            <Check className="size-4" />
                            Aprobar
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => handleCancel(reservation)}
                            className="inline-flex items-center gap-1 text-rose-600 hover:bg-rose-50"
                          >
                            <XCircle className="size-4" />
                            Rechazar
                          </Button>
                        </div>
                      </div>
                      {reservation.notes && (
                        <p className="mt-2 text-xs text-gray-600">{reservation.notes}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section className="rounded-3xl border bg-white p-6 shadow-card">
            <header className="flex items-center gap-2">
              <Bell className="size-5 text-gray-500" />
              <h2 className="text-lg font-semibold text-gray-900">Notificaciones recientes</h2>
            </header>
            <div className="mt-4 space-y-3">
              {notificationsFeed.length === 0 && (
                <p className="rounded-xl border border-dashed p-4 text-sm text-gray-500">
                  Aún no hay notificaciones para mostrar.
                </p>
              )}
              {notificationsFeed.map((notification) => {
                const reservation = reservations.find((item) => item.id === notification.reservationId);
                const area = reservation ? getAreaById(reservation.areaId) : null;
                return (
                  <div key={notification.id} className="rounded-2xl border bg-gray-50 p-4 text-sm">
                    <p className="font-semibold text-gray-900">{notification.message}</p>
                    <p className="text-xs text-gray-500">
                      {format(parseISO(notification.createdAt), "EEE d MMM, HH:mm", { locale: es })} ·{" "}
                      {area?.name ?? "Área"}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-3xl border bg-white p-6 shadow-card">
            <header className="flex items-center gap-2">
              <Users className="size-5 text-gray-500" />
              <h2 className="text-lg font-semibold text-gray-900">Restricciones automáticas</h2>
            </header>
            <ul className="mt-3 space-y-2 text-sm text-gray-600">
              <li>• No se permiten solapamientos en la misma área, se aplica buffer de limpieza.</li>
              <li>• Tope semanal por unidad (horas y reservas activas) con verificación automática.</li>
              <li>• Validación de anticipación mínima y máxima según reglas del área.</li>
              <li>• Restricción por días permitidos y bloqueo por deuda cuando aplica.</li>
              <li>• Recordatorios y cambios quedan registrados en el log de notificaciones.</li>
            </ul>
          </section>
        </aside>
      </div>
    </section>
  );
}
