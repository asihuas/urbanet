"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { addMinutes, parseISO } from "date-fns";
import type { SessionUser } from "@/components/auth/AuthProvider";

export type AudienceType = "COMMUNITY" | "TOWER" | "UNIT";
export type AnnouncementCategory = "GENERAL" | "COMPLAINT" | "LOST_AND_FOUND";

export type AnnouncementAttachment = {
  id: string;
  type: "PDF" | "IMAGE";
  name: string;
  url: string;
};

export type AnnouncementComment = {
  id: string;
  authorId: string;
  authorName: string;
  content: string;
  createdAt: string;
};

export type Announcement = {
  id: string;
  title: string;
  summary: string;
  body: string;
  category: AnnouncementCategory;
  audience: AudienceType;
  audienceTarget?: string;
  publishedAt: string;
  attachments?: AnnouncementAttachment[];
  allowComments: boolean;
  createdBy: string;
  createdByName: string;
  comments: AnnouncementComment[];
};

type AnnouncementReadState = {
  announcementId: string;
  userId: string;
  readAt: string;
  confirmed?: boolean;
};

type AnnouncementInput = {
  title: string;
  summary: string;
  body: string;
  category: AnnouncementCategory;
  audience: AudienceType;
  audienceTarget?: string;
  attachments?: AnnouncementAttachment[];
  allowComments?: boolean;
};

type CommentInput = {
  announcementId: string;
  content: string;
};

type AnnouncementSummary = {
  announcements: Announcement[];
  reads: AnnouncementReadState[];
  createAnnouncement: (input: AnnouncementInput, user: SessionUser) => Announcement;
  addComment: (input: CommentInput, user: SessionUser) => Announcement;
  markAsRead: (announcementId: string, user: SessionUser, confirmed?: boolean) => AnnouncementReadState;
  getAnnouncementById: (id: string) => Announcement | undefined;
  getAnnouncementsForUser: (user: SessionUser | null) => Announcement[];
  getReadsForAnnouncement: (announcementId: string) => AnnouncementReadState[];
};

const ANNOUNCEMENTS_STORAGE_KEY = "urbanet:announcements";
const READS_STORAGE_KEY = "urbanet:announcement-reads";

function generateId(prefix: string) {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10_000)}`;
}

const defaultAnnouncements: Announcement[] = [
  {
    id: "ann-001",
    title: "Actualización reglamento interno",
    summary: "Nuevas normas para el uso del gimnasio y áreas húmedas. Vigentes desde el 1 de agosto.",
    body: `
Se actualizó el reglamento interno con énfasis en el uso de zonas húmedas y gimnasio:
- Horario extendido hasta las 22:00.
- Reserva previa obligatoria para clases grupales.
- Recordar el uso de toallas y limpieza de equipos después de cada uso.

Descarga el PDF adjunto para revisar los detalles completos.
    `.trim(),
    category: "GENERAL",
    audience: "COMMUNITY",
    publishedAt: new Date().toISOString(),
    attachments: [
      {
        id: "file-001",
        type: "PDF",
        name: "Reglamento_actualizado.pdf",
        url: "/docs/reglamento.pdf",
      },
    ],
    allowComments: true,
    createdBy: "admin-demo",
    createdByName: "Administración UrbaNet",
    comments: [
      {
        id: "cmt-001",
        authorId: "resident-demo",
        authorName: "Luis Morales",
        content: "Gracias por la actualización, ya lo compartí con mi familia.",
        createdAt: addMinutes(new Date(), 5).toISOString(),
      },
    ],
  },
  {
    id: "ann-002",
    title: "Objeto encontrado: llaves con llavero rojo",
    summary: "Se hallaron unas llaves en el lobby de Torre A. Pueden reclamarlas en recepción.",
    body: `
Nuestro personal de seguridad encontró un juego de llaves con llavero rojo en el lobby de Torre A.

* Dónde se guardó: recepción principal.
* Horario para retirarlas: 8:00 - 22:00.
* Requisito: identificar el número de unidad.

Gracias por mantener el orden en nuestras áreas comunes.
    `.trim(),
    category: "LOST_AND_FOUND",
    audience: "TOWER",
    audienceTarget: "Torre A",
    publishedAt: addMinutes(new Date(), -120).toISOString(),
    allowComments: false,
    createdBy: "admin-demo",
    createdByName: "Seguridad UrbaNet",
    comments: [],
  },
  {
    id: "ann-003",
    title: "Reporte de ruido – Torre B piso 12",
    summary: "Se recibió una queja por ruidos después de las 23:00 en el piso 12.",
    body: `
Estimados vecinos de Torre B,

Recibimos un reporte por ruidos constantes después de las 23:00 en el piso 12. Recordamos que el horario de silencio es de 22:00 a 7:00.

Estamos monitoreando la situación. Si necesitas reportar un incidente, usa la opción de "Reportar queja" en esta misma vista.
    `.trim(),
    category: "COMPLAINT",
    audience: "TOWER",
    audienceTarget: "Torre B",
    publishedAt: addMinutes(new Date(), -360).toISOString(),
    allowComments: true,
    createdBy: "admin-demo",
    createdByName: "Comité de Convivencia",
    comments: [],
  },
];

const defaultReads: AnnouncementReadState[] = [
  {
    announcementId: "ann-001",
    userId: "resident-demo",
    readAt: new Date().toISOString(),
    confirmed: true,
  },
];

const AnnouncementsContext = createContext<AnnouncementSummary | undefined>(undefined);

function hydrateOrFallback<T>(stored: string | null, fallback: T): T {
  if (!stored) return fallback;
  try {
    return JSON.parse(stored) as T;
  } catch {
    return fallback;
  }
}

function canUserSeeAnnouncement(announcement: Announcement, user: SessionUser | null) {
  if (!user) return true;
  switch (announcement.audience) {
    case "COMMUNITY":
      return true;
    case "TOWER":
      return announcement.audienceTarget && user.unitCode?.startsWith(announcement.audienceTarget);
    case "UNIT":
      return announcement.audienceTarget && user.unitCode === announcement.audienceTarget;
    default:
      return true;
  }
}

export function AnnouncementsProvider({ children }: { children: ReactNode }) {
  const [announcements, setAnnouncements] = useState<Announcement[]>(() => {
    if (typeof window === "undefined") return defaultAnnouncements;
    return hydrateOrFallback<Announcement[]>(
      window.localStorage.getItem(ANNOUNCEMENTS_STORAGE_KEY),
      defaultAnnouncements,
    );
  });
  const [reads, setReads] = useState<AnnouncementReadState[]>(() => {
    if (typeof window === "undefined") return defaultReads;
    return hydrateOrFallback<AnnouncementReadState[]>(
      window.localStorage.getItem(READS_STORAGE_KEY),
      defaultReads,
    );
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(ANNOUNCEMENTS_STORAGE_KEY, JSON.stringify(announcements));
  }, [announcements]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(READS_STORAGE_KEY, JSON.stringify(reads));
  }, [reads]);

  const getAnnouncementById = useCallback(
    (id: string) => announcements.find((item) => item.id === id),
    [announcements],
  );

  const getAnnouncementsForUser = useCallback(
    (user: SessionUser | null) =>
      announcements
        .filter((announcement) => canUserSeeAnnouncement(announcement, user))
        .sort((a, b) => parseISO(b.publishedAt).getTime() - parseISO(a.publishedAt).getTime()),
    [announcements],
  );

  const getReadsForAnnouncement = useCallback(
    (announcementId: string) => reads.filter((item) => item.announcementId === announcementId),
    [reads],
  );

  const createAnnouncement = useCallback(
    (input: AnnouncementInput, user: SessionUser) => {
      const newAnnouncement: Announcement = {
        id: generateId("ann"),
        title: input.title,
        summary: input.summary,
        body: input.body,
        category: input.category,
        audience: input.audience,
        audienceTarget: input.audienceTarget,
        publishedAt: new Date().toISOString(),
        attachments: input.attachments,
        allowComments: input.allowComments ?? false,
        createdBy: user.id,
        createdByName: user.name,
        comments: [],
      };

      setAnnouncements((prev) => [newAnnouncement, ...prev]);
      return newAnnouncement;
    },
    [],
  );

  const markAsRead = useCallback(
    (announcementId: string, user: SessionUser, confirmed?: boolean) => {
      const existing = reads.find(
        (item) => item.announcementId === announcementId && item.userId === user.id,
      );
      const now = new Date().toISOString();
      if (existing) {
        const updated: AnnouncementReadState = {
          ...existing,
          readAt: now,
          confirmed: confirmed ?? existing.confirmed,
        };
        setReads((prev) =>
          prev.map((item) =>
            item.announcementId === announcementId && item.userId === user.id ? updated : item,
          ),
        );
        return updated;
      }

      const newRead: AnnouncementReadState = {
        announcementId,
        userId: user.id,
        readAt: now,
        confirmed,
      };
      setReads((prev) => [...prev, newRead]);
      return newRead;
    },
    [reads],
  );

  const addComment = useCallback(
    (input: CommentInput, user: SessionUser) => {
      const target = announcements.find((item) => item.id === input.announcementId);
      if (!target) {
        throw new Error("El anuncio ya no está disponible.");
      }
      if (!target.allowComments) {
        throw new Error("Los comentarios están deshabilitados para este anuncio.");
      }
      const trimmed = input.content.trim();
      if (!trimmed) {
        throw new Error("Ingresa un comentario válido.");
      }

      const comment: AnnouncementComment = {
        id: generateId("cmt"),
        authorId: user.id,
        authorName: user.name,
        content: trimmed,
        createdAt: new Date().toISOString(),
      };

      const updatedAnnouncement: Announcement = {
        ...target,
        comments: [...target.comments, comment],
      };

      setAnnouncements((prev) =>
        prev.map((item) => (item.id === target.id ? updatedAnnouncement : item)),
      );

      return updatedAnnouncement;
    },
    [announcements],
  );

  const value = useMemo<AnnouncementSummary>(
    () => ({
      announcements,
      reads,
      createAnnouncement,
      addComment,
      markAsRead,
      getAnnouncementById,
      getAnnouncementsForUser,
      getReadsForAnnouncement,
    }),
    [
      addComment,
      announcements,
      createAnnouncement,
      getAnnouncementById,
      getAnnouncementsForUser,
      getReadsForAnnouncement,
      markAsRead,
      reads,
    ],
  );

  return <AnnouncementsContext.Provider value={value}>{children}</AnnouncementsContext.Provider>;
}

export function useAnnouncements() {
  const context = useContext(AnnouncementsContext);
  if (!context) {
    throw new Error("useAnnouncements debe usarse dentro de AnnouncementsProvider");
  }
  return context;
}
