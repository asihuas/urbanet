import Link from "next/link";
import { Button } from "@/components/ui/Button";

const features = [
  {
    title: "Comunicación centralizada",
    description: "Anuncios segmentados y notificaciones instantáneas para cada torre o comunidad.",
  },
  {
    title: "Pagos sin fricción",
    description: "Conciliación automática y recordatorios configurables para reducir la morosidad.",
  },
  {
    title: "Reservas inteligentes",
    description: "Agenda espacios comunes con reglas, cupos y aprobaciones digitales.",
  },
];

export default function Home() {
  return (
    <section className="space-y-10 py-10">
      <div className="mx-auto max-w-4xl space-y-6 text-center md:text-left">
        <p className="inline-flex items-center rounded-full bg-white px-4 py-1 text-sm text-gray-600 shadow-sm">
          Nuevo · Plataforma UrbaNet 1.0
        </p>
        <h1 className="text-4xl font-semibold leading-tight text-gray-900 sm:text-5xl">
          La forma moderna de administrar tu condominio.
        </h1>
        <p className="text-lg text-gray-600">
          UrbaNet reúne reservas, anuncios y pagos en un mismo panel seguro.
          Diseñado para administradores que necesitan visibilidad total y vecinos que exigen transparencia.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild className="h-11 text-base">
            <Link href="/dashboard">Ir al panel</Link>
          </Button>
          <Button variant="outline" asChild className="h-11 text-base">
            <Link href="/anuncios">Ver anuncios</Link>
          </Button>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {features.map((feature) => (
          <article
            key={feature.title}
            className="rounded-2xl border bg-white/80 p-5 text-left shadow-card"
          >
            <h2 className="text-lg font-semibold text-gray-900">
              {feature.title}
            </h2>
            <p className="mt-2 text-sm text-gray-600">{feature.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
