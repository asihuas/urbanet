"use client";

import { useMemo, useState, type ComponentType } from "react";
import { formatDistanceToNow, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import {
  BellRing,
  CheckCircle,
  ChevronDown,
  Download,
  Eye,
  FileText,
  Filter,
  Inbox,
  MessageCircle,
  MessageSquareWarning,
  Megaphone,
  Search,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  useAnnouncements,
  type Announcement,
  type AnnouncementCategory,
  type AudienceType,
} from "@/components/anuncios/AnnouncementsProvider";
import { cn } from "@/lib/utils";

type Tab = "GENERAL" | "COMPLAINT" | "LOST_AND_FOUND";
type AudienceFilter = "ALL" | AudienceType;

type DetailPanelProps = {
  announcement: Announcement;
  onClose: () => void;
  onMarkRead: (id: string, confirmed?: boolean) => void;
  onComment: (id: string, content: string) => void;
  isRead: boolean;
  readConfirmed: boolean;
  isAdminView: boolean;
};

const tabMeta: Record<Tab, { label: string; description: string; icon: ComponentType }> = {
  GENERAL: {
    label: "Anuncios generales",
    description: "Comunicados oficiales, eventos y recordatorios relevantes para la comunidad.",
    icon: Megaphone,
  },
  COMPLAINT: {
    label: "Quejas y seguimiento",
    description: "Reportes de incidencias registrados por los residentes y el comité de convivencia.",
    icon: MessageSquareWarning,
  },
  LOST_AND_FOUND: {
    label: "Objetos perdidos",
    description: "Avisos sobre pertenencias extraviadas o encontradas en áreas comunes.",
    icon: Inbox,
  },
};

function getCategoryLabel(category: AnnouncementCategory) {
  switch (category) {
    case "GENERAL":
      return "General";
    case "COMPLAINT":
      return "Queja";
    case "LOST_AND_FOUND":
      return "Objeto perdido";
    default:
      return "Aviso";
  }
}

function getAudienceLabel(audience: AudienceType, target?: string) {
  switch (audience) {
    case "COMMUNITY":
      return "Toda la comunidad";
    case "TOWER":
      return target ? target : "Torre específica";
    case "UNIT":
      return target ?? "Unidad específica";
    default:
      return "Audiencia";
  }
}

const CATEGORY_ICON_MAP: Record<AnnouncementCategory, ComponentType> = {
  GENERAL: Megaphone,
  COMPLAINT: MessageSquareWarning,
  LOST_AND_FOUND: Inbox,
};

function getCategoryAccent(category: AnnouncementCategory) {
  switch (category) {
    case "GENERAL":
      return "bg-sky-50 text-sky-700 border-sky-100";
    case "COMPLAINT":
      return "bg-amber-50 text-amber-700 border-amber-100";
    case "LOST_AND_FOUND":
      return "bg-emerald-50 text-emerald-700 border-emerald-100";
    default:
      return "bg-gray-50 text-gray-600 border-gray-100";
  }
}

function useFilteredAnnouncements(
  announcements: Announcement[],
  tab: Tab,
  audience: AudienceFilter,
  searchTerm: string,
) {
  return useMemo(() => {
    const normalized = searchTerm.trim().toLowerCase();
    return announcements
      .filter((item) => item.category === tab)
      .filter((item) => {
        if (audience === "ALL") return true;
        return item.audience === audience;
      })
      .filter((item) => {
        if (!normalized) return true;
        return (
          item.title.toLowerCase().includes(normalized) ||
          item.summary.toLowerCase().includes(normalized) ||
          item.body.toLowerCase().includes(normalized)
        );
      });
  }, [announcements, audience, searchTerm, tab]);
}

function AnnouncementDetailPanel({
  announcement,
  onClose,
  onMarkRead,
  onComment,
  isRead,
  readConfirmed,
  isAdminView,
}: DetailPanelProps) {
  const [comment, setComment] = useState("");
  const formattedDate = formatDistanceToNow(parseISO(announcement.publishedAt), {
    addSuffix: true,
    locale: es,
  });
  const CategoryIcon = CATEGORY_ICON_MAP[announcement.category];

  return (
    <aside className="relative w-full max-h-[90vh] overflow-y-auto rounded-3xl border bg-white p-6 shadow-2xl md:w-[28rem]">
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 rounded-full border bg-white px-3 py-1 text-xs text-gray-500 hover:text-gray-900"
      >
        Cerrar
      </button>
      <div className="space-y-6">
        <header className="space-y-2">
          <div
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold",
              getCategoryAccent(announcement.category),
            )}
          >
            <CategoryIcon className="size-4" />
            {getCategoryLabel(announcement.category)}
          </div>
          <h2 className="text-2xl font-semibold text-gray-900">{announcement.title}</h2>
          <p className="text-sm text-gray-500">
            {formattedDate} · {getAudienceLabel(announcement.audience, announcement.audienceTarget)}
          </p>
        </header>

        <article className="prose prose-sm max-w-none text-gray-700">
          {announcement.body.split("\n").map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </article>

        {announcement.attachments && announcement.attachments.length > 0 && (
          <section className="grid gap-2 rounded-2xl border border-dashed bg-gray-50 p-4 text-sm">
            <p className="flex items-center gap-2 text-xs uppercase tracking-[0.3em] text-gray-400">
              <FileText className="size-4" /> Adjuntos
            </p>
            {announcement.attachments.map((file) => (
              <a
                key={file.id}
                href={file.url}
                className="flex items-center justify-between gap-3 rounded-xl border bg-white px-3 py-2 transition hover:border-gray-300"
                download
              >
                <div>
                  <p className="text-sm font-medium text-gray-900">{file.name}</p>
                  <p className="text-xs text-gray-500">{file.type === "PDF" ? "Documento PDF" : "Imagen"}</p>
                </div>
                <Download className="size-4 text-gray-500" />
              </a>
            ))}
          </section>
        )}

        <div className="flex flex-wrap gap-3">
          <Button type="button" onClick={() => onMarkRead(announcement.id)} variant="outline" className="gap-2">
            <Eye className="size-4" />
            {isRead ? "Lectura registrada" : "Marcar como leído"}
          </Button>
          <Button
            type="button"
            variant={readConfirmed ? "default" : "outline"}
            onClick={() => onMarkRead(announcement.id, true)}
            className="gap-2"
          >
            <CheckCircle className="size-4" />
            {readConfirmed ? "Confirmación enviada" : "Confirmar lectura"}
          </Button>
        </div>

        {announcement.allowComments && (
          <section className="space-y-4">
            <header className="flex items-center gap-2 text-sm font-semibold text-gray-900">
              <MessageCircle className="size-4" />
              Comentarios
            </header>
            <div className="space-y-3">
              {announcement.comments.length === 0 && (
                <p className="rounded-xl border border-dashed p-3 text-xs text-gray-500">
                  Aún no hay comentarios. Sé el primero en participar.
                </p>
              )}
              {announcement.comments.map((commentItem) => (
                <div key={commentItem.id} className="rounded-2xl border bg-gray-50 p-3 text-sm text-gray-700">
                  <p className="font-semibold text-gray-900">{commentItem.authorName}</p>
                  <p className="mt-1 text-sm">{commentItem.content}</p>
                  <p className="mt-1 text-xs text-gray-500">
                    {formatDistanceToNow(parseISO(commentItem.createdAt), { addSuffix: true, locale: es })}
                  </p>
                </div>
              ))}
            </div>
            <form
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                if (comment.trim()) {
                  onComment(announcement.id, comment.trim());
                  setComment("");
                }
              }}
            >
              <textarea
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                rows={3}
                placeholder="Escribe un comentario..."
                className="w-full rounded-xl border px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary/40"
              />
              <Button type="submit" className="w-full gap-2">
                <Send className="size-4" />
                Publicar comentario
              </Button>
            </form>
          </section>
        )}

        {isAdminView && (
          <section className="rounded-2xl border bg-gray-50 p-4 text-xs text-gray-500">
            <p className="font-semibold text-gray-900">Vista administrativa</p>
            <p>
              Esta es una vista de referencia. La gestión real de aprobaciones y ediciones se implementará en la versión
              conectada a backend.
            </p>
          </section>
        )}
      </div>
    </aside>
  );
}

export default function AnunciosPage() {
  const { user } = useAuth();
  const { getAnnouncementsForUser, markAsRead, addComment, announcements, reads } = useAnnouncements();

  const [activeTab, setActiveTab] = useState<Tab>("GENERAL");
  const [audience, setAudience] = useState<AudienceFilter>("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAnnouncementId, setSelectedAnnouncementId] = useState<string | null>(null);

  const userAnnouncements = getAnnouncementsForUser(user);
  const filteredAnnouncements = useFilteredAnnouncements(userAnnouncements, activeTab, audience, searchTerm);

  const userReads = useMemo(() => {
    if (!user) return {} as Record<string, { readAt: string; confirmed?: boolean }>;
    return reads.reduce<Record<string, { readAt: string; confirmed?: boolean }>>((acc, state) => {
      if (state.userId === user.id) {
        acc[state.announcementId] = { readAt: state.readAt, confirmed: state.confirmed };
      }
      return acc;
    }, {});
  }, [reads, user]);

  const selectedAnnouncement = selectedAnnouncementId
    ? announcements.find((item) => item.id === selectedAnnouncementId) ?? null
    : null;

  const handleMarkRead = (announcementId: string, confirmed?: boolean) => {
    if (!user) return;
    markAsRead(announcementId, user, confirmed);
  };

  const handleComment = (announcementId: string, content: string) => {
    if (!user) return;
    addComment({ announcementId, content }, user);
  };

  if (!user) {
    return (
      <section className="py-10">
        <div className="mx-auto max-w-3xl space-y-4 rounded-3xl border bg-white p-8 text-center shadow-card">
          <h1 className="text-3xl font-semibold text-gray-900">Anuncios y comunicación</h1>
          <p className="text-sm text-gray-500">
            Inicia sesión para acceder a los anuncios segmentados, reportes y seguimiento de incidencias.
          </p>
          <Button asChild className="h-11">
            <a href="/auth">Ir a login</a>
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-8 py-4">
      <header className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-gray-900">Anuncios y comunicación</h1>
          <p className="text-sm text-gray-500">
            Consolida comunicados oficiales, reportes de incidencias y objetos perdidos en una sola bandeja.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="gap-2">
            <Filter className="size-4" />
            Filtros avanzados
          </Button>
          <Button className="gap-2">
            <BellRing className="size-4" />
            Gestionar notificaciones
          </Button>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_26rem]">
        <section className="rounded-3xl border bg-white p-6 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {(Object.keys(tabMeta) as Tab[]).map((tab) => {
                const Icon = tabMeta[tab].icon;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab);
                      setSelectedAnnouncementId(null);
                    }}
                    className={cn(
                      "flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition",
                      activeTab === tab
                        ? "bg-gray-900 text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200",
                    )}
                  >
                    <Icon className="size-4" />
                    {tabMeta[tab].label}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2">
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3 size-4 text-gray-400" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Buscar por título, resumen o detalle..."
                  className="w-64 rounded-full border pl-10 pr-4 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary/30"
                />
              </div>
              <div className="relative">
                <select
                  value={audience}
                  onChange={(event) => setAudience(event.target.value as AudienceFilter)}
                  className="rounded-full border px-4 py-2 text-sm outline-none focus:border-primary"
                >
                  <option value="ALL">Toda audiencia</option>
                  <option value="COMMUNITY">Comunidad</option>
                  <option value="TOWER">Torres</option>
                  <option value="UNIT">Unidades</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
              </div>
            </div>
          </div>
          <p className="mt-4 text-xs uppercase tracking-[0.3em] text-gray-400">
            {tabMeta[activeTab].description}
          </p>

          <div className="mt-6 space-y-3">
            {filteredAnnouncements.length === 0 && (
              <div className="rounded-2xl border border-dashed p-6 text-center text-sm text-gray-500">
                No hay anuncios en esta categoría o con los filtros seleccionados.
              </div>
            )}
            {filteredAnnouncements.map((announcementItem) => {
              const readState = userReads[announcementItem.id];
              const CategoryIcon = CATEGORY_ICON_MAP[announcementItem.category];
              return (
                <article
                  key={announcementItem.id}
                  className={cn(
                    "cursor-pointer rounded-2xl border bg-white/80 p-5 transition hover:border-gray-200 hover:shadow-md",
                    selectedAnnouncementId === announcementItem.id && "border-gray-900 shadow-lg",
                  )}
                  onClick={() => setSelectedAnnouncementId(announcementItem.id)}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className={cn(
                        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold",
                        getCategoryAccent(announcementItem.category),
                      )}
                      >
                        <CategoryIcon className="size-4" />
                        {getCategoryLabel(announcementItem.category)}
                      </span>
                      <span className="text-xs text-gray-500">
                        {formatDistanceToNow(parseISO(announcementItem.publishedAt), {
                          addSuffix: true,
                          locale: es,
                        })}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      {readState?.confirmed && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-700">
                          <CheckCircle className="size-3.5" />
                          Confirmado
                        </span>
                      )}
                      {readState && !readState.confirmed && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-3 py-1 font-semibold text-sky-700">
                          <Eye className="size-3.5" />
                          Leído
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="mt-3 space-y-2">
                    <h2 className="text-lg font-semibold text-gray-900">{announcementItem.title}</h2>
                    <p className="text-sm text-gray-600 line-clamp-2">{announcementItem.summary}</p>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                    <span>{getAudienceLabel(announcementItem.audience, announcementItem.audienceTarget)}</span>
                    {announcementItem.attachments?.length ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1">
                        <FileText className="size-3" />
                        {announcementItem.attachments.length} adjunto(s)
                      </span>
                    ) : null}
                    {announcementItem.allowComments && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1">
                        <MessageCircle className="size-3" />
                        Comentarios habilitados
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <aside className="space-y-6">
          <section className="rounded-3xl border bg-white p-6 shadow-card">
            <header className="flex items-center gap-2 text-sm font-semibold text-gray-900">
              <BellRing className="size-4" />
              Resumen de lecturas
            </header>
            <div className="mt-4 space-y-3 text-sm text-gray-600">
              <p>
                Anuncios totales:{" "}
                <span className="font-semibold text-gray-900">{filteredAnnouncements.length}</span>
              </p>
              <p>
                Leídos:{" "}
                <span className="font-semibold text-emerald-700">
                  {filteredAnnouncements.filter((item) => userReads[item.id]).length}
                </span>
              </p>
              <p>
                Confirmaciones pendientes:{" "}
                <span className="font-semibold text-amber-600">
                  {
                    filteredAnnouncements.filter(
                      (item) => userReads[item.id] && !userReads[item.id]?.confirmed,
                    ).length
                  }
                </span>
              </p>
            </div>
          </section>

          {!selectedAnnouncement && (
            <section className="rounded-3xl border border-dashed bg-white p-6 text-center text-sm text-gray-500 shadow-card">
              Selecciona un anuncio para ver el detalle, descargar adjuntos o confirmar lectura.
            </section>
          )}
        </aside>

        {selectedAnnouncement && (
          <AnnouncementDetailPanel
            announcement={selectedAnnouncement}
            onClose={() => setSelectedAnnouncementId(null)}
            onMarkRead={handleMarkRead}
            onComment={handleComment}
            isRead={Boolean(userReads[selectedAnnouncement.id])}
            readConfirmed={Boolean(userReads[selectedAnnouncement.id]?.confirmed)}
            isAdminView={user.role === "ADMIN" || user.role === "SUPERADMIN"}
          />
        )}
      </div>
    </section>
  );
}
