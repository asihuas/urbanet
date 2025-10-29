"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  addMinutes,
  differenceInCalendarDays,
  differenceInHours,
  differenceInMinutes,
  endOfWeek,
  isAfter,
  isEqual,
  isWithinInterval,
  parseISO,
  startOfWeek,
} from "date-fns";
import type { SessionUser } from "@/components/auth/AuthProvider";

export type ReservationStatus = "PENDING" | "APPROVED" | "CANCELLED";

export type ReservationNotificationType =
  | "CREATED"
  | "APPROVED"
  | "CANCELLED"
  | "REMINDER";

export type ReservationNotification = {
  id: string;
  reservationId: string;
  type: ReservationNotificationType;
  message: string;
  createdAt: string;
};

export type AreaRuleSet = {
  maxHoursPerWeek: number;
  maxReservationsPerWeek: number;
  minAdvanceHours: number;
  maxAdvanceDays: number;
  allowedDays: number[]; // 0 (domingo) - 6 (sabado)
  bufferMinutes: number;
  costPerReservation?: number;
  requireApproval: boolean;
  blockOnDebt: boolean;
};

export type ReservationArea = {
  id: string;
  name: string;
  description: string;
  color: string;
  rules: AreaRuleSet;
};

export type Reservation = {
  id: string;
  areaId: string;
  userId: string;
  unitCode: string | null;
  status: ReservationStatus;
  start: string; // ISO
  end: string; // ISO
  notes?: string;
  guests?: number;
  createdAt: string;
  updatedAt: string;
};

type CreateReservationInput = {
  areaId: string;
  start: string;
  end: string;
  notes?: string;
  guests?: number;
};

type UpdateReservationInput = {
  id: string;
  start: string;
  end: string;
  notes?: string;
  guests?: number;
};

type CancelReservationInput = {
  id: string;
  reason?: string;
};

type ReservationSummary = {
  reservations: Reservation[];
  areas: ReservationArea[];
  notifications: ReservationNotification[];
  createReservation: (input: CreateReservationInput, user: SessionUser) => Reservation;
  updateReservation: (input: UpdateReservationInput, user: SessionUser) => Reservation;
  cancelReservation: (input: CancelReservationInput, user: SessionUser) => Reservation;
  approveReservation: (id: string) => Reservation;
  getAreaById: (id: string) => ReservationArea | undefined;
  getReservationsForArea: (areaId: string) => Reservation[];
};

const AREAS_STORAGE_KEY = "urbanet:reservation-areas";
const RESERVATIONS_STORAGE_KEY = "urbanet:reservations";
const NOTIFICATIONS_STORAGE_KEY = "urbanet:reservation-notifications";

const defaultAreas: ReservationArea[] = [
  {
    id: "area-multiusos",
    name: "Sala multiusos",
    description: "Espacio techado con capacidad para 30 personas, equipado con proyector y aire acondicionado.",
    color: "#6366f1",
    rules: {
      maxHoursPerWeek: 6,
      maxReservationsPerWeek: 2,
      minAdvanceHours: 4,
      maxAdvanceDays: 30,
      allowedDays: [1, 2, 3, 4, 5, 6],
      bufferMinutes: 60,
      costPerReservation: 50,
      requireApproval: true,
      blockOnDebt: true,
    },
  },
  {
    id: "area-bbq",
    name: "Zona BBQ",
    description: "Terraza al aire libre con parrilla, barra y mobiliario para reuniones familiares.",
    color: "#f97316",
    rules: {
      maxHoursPerWeek: 4,
      maxReservationsPerWeek: 1,
      minAdvanceHours: 24,
      maxAdvanceDays: 21,
      allowedDays: [4, 5, 6, 0],
      bufferMinutes: 90,
      costPerReservation: 80,
      requireApproval: true,
      blockOnDebt: true,
    },
  },
  {
    id: "area-cowork",
    name: "Sala cowork",
    description: "Espacio silencioso con estaciones de trabajo, wifi de alta velocidad y cabinas de videollamadas.",
    color: "#10b981",
    rules: {
      maxHoursPerWeek: 8,
      maxReservationsPerWeek: 4,
      minAdvanceHours: 2,
      maxAdvanceDays: 14,
      allowedDays: [0, 1, 2, 3, 4, 5, 6],
      bufferMinutes: 15,
      costPerReservation: 0,
      requireApproval: false,
      blockOnDebt: false,
    },
  },
];

const defaultReservations: Reservation[] = [
  {
    id: "res-001",
    areaId: "area-multiusos",
    userId: "admin-demo",
    unitCode: null,
    status: "APPROVED",
    start: new Date().toISOString(),
    end: addMinutes(new Date(), 120).toISOString(),
    notes: "Evento de bienvenida a nuevos residentes.",
    guests: 20,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "res-002",
    areaId: "area-bbq",
    userId: "resident-demo",
    unitCode: "Torre A - 302",
    status: "PENDING",
    start: addMinutes(new Date(), 60 * 48).toISOString(),
    end: addMinutes(new Date(), 60 * 48 + 180).toISOString(),
    notes: "Celebración familiar por cumpleaños.",
    guests: 12,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const defaultNotifications: ReservationNotification[] = [
  {
    id: "notif-001",
    reservationId: "res-001",
    type: "APPROVED",
    message: "Reserva de Sala multiusos aprobada por administración.",
    createdAt: new Date().toISOString(),
  },
];

const ReservationsContext = createContext<ReservationSummary | undefined>(undefined);

function ensureHydrated<T>(value: T | undefined, fallback: T): T {
  return value === undefined ? fallback : value;
}

function generateId(prefix: string) {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10_000)}`;
}

function checkOverlap({
  reservations,
  candidateStart,
  candidateEnd,
  areaId,
  bufferMinutes,
  ignoreId,
}: {
  reservations: Reservation[];
  candidateStart: Date;
  candidateEnd: Date;
  areaId: string;
  bufferMinutes: number;
  ignoreId?: string;
}) {
  const errors: string[] = [];
  reservations
    .filter(
      (item) =>
        item.areaId === areaId &&
        item.status !== "CANCELLED" &&
        (!ignoreId || item.id !== ignoreId),
    )
    .forEach((item) => {
      const existingStart = parseISO(item.start);
      const existingEnd = parseISO(item.end);
      const startWithBuffer = addMinutes(existingStart, -bufferMinutes);
      const endWithBuffer = addMinutes(existingEnd, bufferMinutes);

      const overlap =
        isWithinInterval(candidateStart, { start: startWithBuffer, end: endWithBuffer }) ||
        isWithinInterval(candidateEnd, { start: startWithBuffer, end: endWithBuffer }) ||
        isWithinInterval(existingStart, { start: candidateStart, end: candidateEnd }) ||
        isWithinInterval(existingEnd, { start: candidateStart, end: candidateEnd }) ||
        isEqual(candidateStart, existingStart) ||
        isEqual(candidateEnd, existingEnd);

      if (overlap) {
        errors.push(
          `Conflicto con la reserva existente (${item.status.toLowerCase()}) del ${existingStart.toLocaleString()} al ${existingEnd.toLocaleTimeString()}. Respeta el buffer de ${bufferMinutes} minutos.`,
        );
      }
    });

  return errors;
}

function checkWeeklyLimits({
  reservations,
  area,
  reservationId,
  candidateStart,
  candidateEnd,
  unitCode,
}: {
  reservations: Reservation[];
  area: ReservationArea;
  reservationId?: string;
  candidateStart: Date;
  candidateEnd: Date;
  unitCode: string | null;
}) {
  if (!unitCode) return [];
  const weekStart = startOfWeek(candidateStart, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(candidateStart, { weekStartsOn: 1 });

  const relevantReservations = reservations.filter((item) => {
    if (item.status === "CANCELLED") return false;
    if (item.areaId !== area.id) return false;
    if (item.unitCode !== unitCode) return false;
    if (reservationId && item.id === reservationId) return false;

    const startDate = parseISO(item.start);
    return isWithinInterval(startDate, { start: weekStart, end: weekEnd });
  });

  const totalHours = relevantReservations.reduce((acc, item) => {
    const diff = differenceInMinutes(parseISO(item.end), parseISO(item.start));
    return acc + diff / 60;
  }, 0);

  const candidateHours = differenceInMinutes(candidateEnd, candidateStart) / 60;
  const totalHoursWithCandidate = totalHours + candidateHours;

  const reservationsCount = relevantReservations.length + 1;

  const errors: string[] = [];
  if (totalHoursWithCandidate > area.rules.maxHoursPerWeek) {
    errors.push(
      `Supera el máximo de ${area.rules.maxHoursPerWeek} horas por semana para la unidad ${unitCode}.`,
    );
  }
  if (reservationsCount > area.rules.maxReservationsPerWeek) {
    errors.push(
      `Supera el máximo de ${area.rules.maxReservationsPerWeek} reservas activas por semana para la unidad ${unitCode}.`,
    );
  }

  return errors;
}

function checkAdvanceRules({
  area,
  candidateStart,
}: {
  area: ReservationArea;
  candidateStart: Date;
}) {
  const now = new Date();
  const diffMinutes = differenceInMinutes(candidateStart, now);
  const diffDays = differenceInCalendarDays(candidateStart, now);

  const errors: string[] = [];
  if (diffMinutes < area.rules.minAdvanceHours * 60) {
    errors.push(
      `La reserva debe realizarse con al menos ${area.rules.minAdvanceHours} horas de anticipación.`,
    );
  }
  if (diffDays > area.rules.maxAdvanceDays) {
    errors.push(
      `Solo puedes reservar con hasta ${area.rules.maxAdvanceDays} días de anticipación para esta área.`,
    );
  }
  if (!area.rules.allowedDays.includes(candidateStart.getDay())) {
    errors.push("El día seleccionado no está disponible para esta área.");
  }

  return errors;
}

function checkDebtBlock({
  area,
  user,
}: {
  area: ReservationArea;
  user: SessionUser;
}) {
  if (!area.rules.blockOnDebt) return null;
  const status = user.status?.toUpperCase?.();
  if (status && ["DELINQUENT", "BLOQUEADO", "BLOCKED"].includes(status)) {
    return "No puedes reservar esta área mientras exista deuda vencida.";
  }
  return null;
}

function ensureValidWindow(candidateStart: Date, candidateEnd: Date) {
  if (!isAfter(candidateEnd, candidateStart)) {
    throw new Error("La fecha de fin debe ser posterior a la fecha de inicio.");
  }
  if (differenceInHours(candidateEnd, candidateStart) <= 0) {
    throw new Error("La reserva debe durar al menos 1 hora.");
  }
}

export function ReservationsProvider({ children }: { children: ReactNode }) {
  const [areas, setAreas] = useState<ReservationArea[]>(defaultAreas);
  const [reservations, setReservations] = useState<Reservation[]>(defaultReservations);
  const [notifications, setNotifications] = useState<ReservationNotification[]>(defaultNotifications);
  const hydrated = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const storedAreas = window.localStorage.getItem(AREAS_STORAGE_KEY);
      const storedReservations = window.localStorage.getItem(RESERVATIONS_STORAGE_KEY);
      const storedNotifications = window.localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);

      setAreas(
        ensureHydrated(
          storedAreas ? (JSON.parse(storedAreas) as ReservationArea[]) : undefined,
          defaultAreas,
        ),
      );
      setReservations(
        ensureHydrated(
          storedReservations ? (JSON.parse(storedReservations) as Reservation[]) : undefined,
          defaultReservations,
        ),
      );
      setNotifications(
        ensureHydrated(
          storedNotifications ? (JSON.parse(storedNotifications) as ReservationNotification[]) : undefined,
          defaultNotifications,
        ),
      );
    } catch (error) {
      console.warn("[ReservationsProvider] No se pudo hidratar almacenamiento, usando valores por defecto.", error);
      setAreas(defaultAreas);
      setReservations(defaultReservations);
      setNotifications(defaultNotifications);
    } finally {
      hydrated.current = true;
    }
  }, []);

  useEffect(() => {
    if (!hydrated.current || typeof window === "undefined") return;
    window.localStorage.setItem(AREAS_STORAGE_KEY, JSON.stringify(areas));
  }, [areas]);

  useEffect(() => {
    if (!hydrated.current || typeof window === "undefined") return;
    window.localStorage.setItem(RESERVATIONS_STORAGE_KEY, JSON.stringify(reservations));
  }, [reservations]);

  useEffect(() => {
    if (!hydrated.current || typeof window === "undefined") return;
    window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(notifications));
  }, [notifications]);

  const appendNotification = useCallback((entry: ReservationNotification) => {
    setNotifications((prev) => [...prev, entry]);
  }, []);

  const getAreaById = useCallback(
    (id: string) => areas.find((area) => area.id === id),
    [areas],
  );

  const getReservationsForArea = useCallback(
    (areaId: string) => reservations.filter((item) => item.areaId === areaId),
    [reservations],
  );

  const createReservation = useCallback(
    (input: CreateReservationInput, user: SessionUser) => {
      const area = getAreaById(input.areaId);
      if (!area) {
        throw new Error("El área seleccionada no existe.");
      }

      const candidateStart = new Date(input.start);
      const candidateEnd = new Date(input.end);

      ensureValidWindow(candidateStart, candidateEnd);

      const overlappingErrors = checkOverlap({
        reservations,
        candidateStart,
        candidateEnd,
        areaId: area.id,
        bufferMinutes: area.rules.bufferMinutes,
      });

      if (overlappingErrors.length > 0) {
        throw new Error(overlappingErrors[0]);
      }

      const weeklyErrors = checkWeeklyLimits({
        reservations,
        area,
        candidateStart,
        candidateEnd,
        unitCode: user.unitCode ?? null,
      });

      if (weeklyErrors.length > 0) {
        throw new Error(weeklyErrors[0]);
      }

      const advanceErrors = checkAdvanceRules({ area, candidateStart });
      if (advanceErrors.length > 0) {
        throw new Error(advanceErrors[0]);
      }

      const debtError = checkDebtBlock({ area, user });
      if (debtError) {
        throw new Error(debtError);
      }

      const nowIso = new Date().toISOString();
      const newReservation: Reservation = {
        id: generateId("res"),
        areaId: area.id,
        userId: user.id,
        unitCode: user.unitCode ?? null,
        status: area.rules.requireApproval ? "PENDING" : "APPROVED",
        start: candidateStart.toISOString(),
        end: candidateEnd.toISOString(),
        notes: input.notes,
        guests: input.guests,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      setReservations((prev) => [...prev, newReservation]);

      appendNotification({
        id: generateId("notif"),
        reservationId: newReservation.id,
        type: "CREATED",
        message: `Se creó una nueva reserva para ${area.name} por ${user.name}.`,
        createdAt: nowIso,
      });

      if (!area.rules.requireApproval) {
        appendNotification({
          id: generateId("notif"),
          reservationId: newReservation.id,
          type: "APPROVED",
          message: `Reserva de ${area.name} aprobada automáticamente.`,
          createdAt: nowIso,
        });
      }

      return newReservation;
    },
    [appendNotification, getAreaById, reservations],
  );

  const updateReservation = useCallback(
    (input: UpdateReservationInput, user: SessionUser) => {
      const target = reservations.find((item) => item.id === input.id);
      if (!target) {
        throw new Error("La reserva ya no existe.");
      }

      if (target.status === "CANCELLED") {
        throw new Error("No es posible editar una reserva cancelada.");
      }

      if (target.userId !== user.id) {
        throw new Error("Solo el titular puede editar su reserva.");
      }

      const area = getAreaById(target.areaId);
      if (!area) {
        throw new Error("El área asociada ya no existe.");
      }

      const now = new Date();
      const startDate = parseISO(target.start);
      const diffHours = differenceInHours(startDate, now);
      if (diffHours < 3) {
        throw new Error("Solo puedes editar reservas con al menos 3 horas de anticipación.");
      }

      const candidateStart = new Date(input.start);
      const candidateEnd = new Date(input.end);
      ensureValidWindow(candidateStart, candidateEnd);

      const overlappingErrors = checkOverlap({
        reservations,
        candidateStart,
        candidateEnd,
        areaId: area.id,
        bufferMinutes: area.rules.bufferMinutes,
        ignoreId: target.id,
      });
      if (overlappingErrors.length > 0) {
        throw new Error(overlappingErrors[0]);
      }

      const weeklyErrors = checkWeeklyLimits({
        reservations,
        area,
        reservationId: target.id,
        candidateStart,
        candidateEnd,
        unitCode: target.unitCode,
      });
      if (weeklyErrors.length > 0) {
        throw new Error(weeklyErrors[0]);
      }

      const advanceErrors = checkAdvanceRules({ area, candidateStart });
      if (advanceErrors.length > 0) {
        throw new Error(advanceErrors[0]);
      }

      const updatedReservation: Reservation = {
        ...target,
        start: candidateStart.toISOString(),
        end: candidateEnd.toISOString(),
        notes: input.notes,
        guests: input.guests,
        status: area.rules.requireApproval ? "PENDING" : target.status,
        updatedAt: new Date().toISOString(),
      };

      setReservations((prev) => prev.map((item) => (item.id === target.id ? updatedReservation : item)));

      appendNotification({
        id: generateId("notif"),
        reservationId: target.id,
        type: "CREATED",
        message: `Se actualizó la reserva de ${area.name} para ${user.name}.`,
        createdAt: new Date().toISOString(),
      });

      return updatedReservation;
    },
    [appendNotification, getAreaById, reservations],
  );

  const cancelReservation = useCallback(
    (input: CancelReservationInput, user: SessionUser) => {
      const target = reservations.find((item) => item.id === input.id);
      if (!target) {
        throw new Error("La reserva ya no existe.");
      }

      const area = getAreaById(target.areaId);
      if (!area) {
        throw new Error("El área asociada ya no existe.");
      }

      const now = new Date();
      const startDate = parseISO(target.start);
      if (target.userId === user.id) {
        const diffHours = differenceInHours(startDate, now);
        if (diffHours < 2) {
          throw new Error("Solo puedes cancelar reservas con al menos 2 horas de anticipación.");
        }
      } else if (user.role !== "ADMIN" && user.role !== "SUPERADMIN") {
        throw new Error("No tienes permisos para cancelar esta reserva.");
      }

      const updatedReservation: Reservation = {
        ...target,
        status: "CANCELLED",
        updatedAt: now.toISOString(),
      };

      setReservations((prev) => prev.map((item) => (item.id === target.id ? updatedReservation : item)));

      appendNotification({
        id: generateId("notif"),
        reservationId: target.id,
        type: "CANCELLED",
        message: `Reserva de ${area.name} cancelada. ${input.reason ? `Motivo: ${input.reason}` : ""}`,
        createdAt: now.toISOString(),
      });

      return updatedReservation;
    },
    [appendNotification, getAreaById, reservations],
  );

  const approveReservation = useCallback(
    (id: string) => {
      const target = reservations.find((item) => item.id === id);
      if (!target) {
        throw new Error("La reserva ya no existe.");
      }

      if (target.status !== "PENDING") {
        throw new Error("La reserva ya fue gestionada.");
      }

      const area = getAreaById(target.areaId);
      if (!area) {
        throw new Error("El área asociada ya no existe.");
      }

      const updatedReservation: Reservation = {
        ...target,
        status: "APPROVED",
        updatedAt: new Date().toISOString(),
      };

      setReservations((prev) => prev.map((item) => (item.id === target.id ? updatedReservation : item)));

      appendNotification({
        id: generateId("notif"),
        reservationId: target.id,
        type: "APPROVED",
        message: `Reserva de ${area.name} aprobada por administración.`,
        createdAt: new Date().toISOString(),
      });

      return updatedReservation;
    },
    [appendNotification, getAreaById, reservations],
  );

  const value = useMemo<ReservationSummary>(
    () => ({
      reservations,
      areas,
      notifications,
      createReservation,
      updateReservation,
      cancelReservation,
      approveReservation,
      getAreaById,
      getReservationsForArea,
    }),
    [
      areas,
      approveReservation,
      cancelReservation,
      createReservation,
      getAreaById,
      getReservationsForArea,
      notifications,
      reservations,
      updateReservation,
    ],
  );

  return <ReservationsContext.Provider value={value}>{children}</ReservationsContext.Provider>;
}

export function useReservations() {
  const context = useContext(ReservationsContext);
  if (!context) {
    throw new Error("useReservations debe usarse dentro de ReservationsProvider");
  }
  return context;
}
