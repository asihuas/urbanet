import { Button } from "@/components/ui/Button";

const activity = [
  {
    title: "Reservas activas",
    value: "12",
    detail: "8 espacios ocupados hoy",
  },
  {
    title: "Pagos verificados",
    value: "$4,250",
    detail: "Semana actual",
  },
];

export default function DashboardPage() {
  return (
    <section className="space-y-8 py-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500">
            Resumen general de tu comunidad y actividades clave.
          </p>
        </div>
        <Button className="self-start md:self-auto">Generar reporte</Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {activity.map((item) => (
          <article
            key={item.title}
            className="rounded-2xl border bg-white p-6 shadow-card"
          >
            <p className="text-sm font-medium text-gray-500">{item.title}</p>
            <p className="mt-4 text-4xl font-semibold text-gray-900">
              {item.value}
            </p>
            <p className="mt-2 text-sm text-gray-500">{item.detail}</p>
          </article>
        ))}
      </div>
      <div className="rounded-2xl border bg-white p-6 shadow-card">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Proximas actividades
            </h2>
            <p className="text-sm text-gray-500">
              Manten el registro de reservas y pagos recurrentes.
            </p>
          </div>
          <Button variant="outline">Ver calendario</Button>
        </div>
        <ul className="mt-6 space-y-3 text-sm text-gray-600">
          <li>- Reunion de comite / 18:00 hrs / Sala multiusos</li>
          <li>- Corte mensual / 30 pagos pendientes por conciliar</li>
          <li>- Mantenimiento ascensores / programado para el viernes</li>
        </ul>
      </div>
    </section>
  );
}
