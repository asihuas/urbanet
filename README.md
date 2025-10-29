<div align="center">

# UrbaNet

Plataforma SaaS para gestionar comunidades residenciales con panel administrativo responsive.

</div>

## Requisitos previos

- Node.js 18 o superior
- npm 9+

## Instalación

```bash
npm install
```

## Desarrollo

```bash
npm run dev
```

La aplicación se sirve en `http://localhost:3000`.

## Scripts disponibles

- `npm run dev`: inicia el servidor de desarrollo.
- `npm run build`: genera el build de producción.
- `npm run start`: ejecuta el build en modo producción.
- `npm run lint`: corre las reglas de ESLint.

## Tech stack

- Next.js (App Router) + TypeScript
- Tailwind CSS + utilidades de shadcn/ui
- Context API para manejar el estado del sidebar

## Estructura relevante

- `src/app`: rutas y layout global.
- `src/components/layout`: Navbar, Sidebar, MainLayout y contexto.
- `src/components/ui`: componentes reutilizables (Button).
- `src/lib`: utilidades compartidas (`cn`).
- `src/styles`: estilos globales de Tailwind.

## Licencia

Proyecto interno para UrbaNet. Ajusta y distribuye según tus necesidades.
