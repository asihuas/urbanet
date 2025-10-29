import { cn } from "@/lib/utils";

const pagos = [
  {
    residente: "Torre A · Dpto 504",
    monto: "$180",
    estado: "Pagado",
  },
  {
    residente: "Torre C · Dpto 901",
    monto: "$220",
    estado: "Pendiente",
  },
];

export default function PagosPage() {
  return (
    <section className="space-y-8 py-4">
      <div>
        <h1 className="text-3xl font-semibold text-gray-900">Pagos</h1>
        <p className="text-sm text-gray-500">
          Controla los ingresos mensuales y automatiza recordatorios.
        </p>
      </div>
      <div className="overflow-hidden rounded-2xl border bg-white shadow-card">
        <div className="grid grid-cols-3 border-b bg-gray-50 px-4 py-3 text-xs font-semibold uppercase tracking-widest text-gray-400">
          <span>Residente</span>
          <span>Monto</span>
          <span>Estado</span>
        </div>
        {pagos.map((pago) => (
          <div
            key={pago.residente}
            className="grid grid-cols-3 items-center px-4 py-4 text-sm text-gray-700"
          >
            <span>{pago.residente}</span>
            <span className="font-semibold text-gray-900">{pago.monto}</span>
            <span
              className={cn(
                "justify-self-start rounded-full px-3 py-1 text-xs font-medium",
                pago.estado === "Pagado"
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-amber-100 text-amber-700",
              )}
            >
              {pago.estado}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
