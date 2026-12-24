# BarberFlow — SaaS Multi-Barbería (Next.js + Neon PostgreSQL + Vercel + n8n)

Plataforma SaaS completa en modo oscuro + dorado (`#0B0B0D` / `#EAB308`) lista para desplegar en **GitHub + Vercel + Neon PostgreSQL** con automatizaciones listas para importar en **n8n**.

## Módulos Incluidos

- **Autenticación segura (`/api/auth/*`):** Sesiones con cookie `HttpOnly` firmada (HMAC-SHA256) y contraseñas hasheadas con `scrypt`. Usuario demo precargado: `admin@barberflow.pe` / `Barber2026!`.
- **Dashboard:** KPIs con variación porcentual, gráfico de líneas de ingresos y gráfico de barras de reservas semanales (Recharts).
- **Reservas y Calendario:** Creación de turnos, filtros por estado, cambio de estado en tiempo real y calendario mensual interactivo.
- **Catálogo de Cortes Administrable:** CRUD completo sincronizado con Reservas, página pública y Agente de IA.
- **Tienda Online de Productos:** Catálogo, control de inventario, carrito interactivo y facturación automática al finalizar compra.
- **Redes Sociales + Página Pública (`/b/[slug]`):** Hub administrable de enlaces (Instagram, TikTok, WhatsApp, Facebook, YouTube, Google Maps) con vista previa móvil Link-in-Bio y reserva directa.
- **Equipo, Facturación PDF y Clientes CRM:** Comisiones, asistencia, descarga de facturas en PDF real y buscador CRM.
- **Agente de IA + Marketing (`PRO`) conectado a n8n:** Configuración persistida en Neon, simulador de chat y webhook bidireccional con n8n.

## Despliegue Paso a Paso (GitHub + Neon + Vercel)

1. **Base de datos en Neon (`neon.tech`):**
   - Crea un proyecto en Neon y copia el *Connection String* (`DATABASE_URL`).
   - (Opcional) Ejecuta `db/schema.sql` en el SQL Editor de Neon. Si no lo haces, el proyecto crea las tablas y carga los datos demo automáticamente en el primer ingreso.
2. **Subir a GitHub:**
   ```bash
   git init
   git add .
   git commit -m "feat: BarberFlow SaaS inicial"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/barberflow-saas.git
   git push -u origin main
   ```
3. **Desplegar en Vercel (`vercel.com`):**
   - Importa el repositorio desde GitHub.
   - Agrega estas variables de entorno en **Settings → Environment Variables**:
     - `DATABASE_URL` (tu URL de Neon)
     - `AUTH_SECRET` (genera una clave segura de 32+ caracteres)
     - `NEXT_PUBLIC_APP_URL` (`https://tu-proyecto.vercel.app`)
     - `N8N_WEBHOOK_URL` (`https://tu-n8n.tudominio.com/webhook/barberflow-eventos`)
     - `N8N_WEBHOOK_SECRET` (secreto compartido con tu n8n)
   - Haz clic en **Deploy**.

## Integración con tu n8n

En la carpeta `n8n/` tienes **2 workflows JSON listos para importar** (`Workflows → Import from File`):

1. **`n8n/barberflow-events-notifications.json`** *(BarberFlow → n8n)*:
   - Recibe en tiempo real `booking.created`, `booking.status_changed`, `order.created`, `invoice.created` y `agent.updated`.
   - Valida la cabecera `x-barberflow-secret` y enruta los mensajes hacia tu nodo de WhatsApp Cloud API / Evolution API.
2. **`n8n/barberflow-whatsapp-ai-agent.json`** *(n8n → BarberFlow)*:
   - Consulta `GET /api/webhooks/n8n/inbound?tenant=royal-cut` para obtener tono, horarios y precios actualizados desde Neon.
   - Llama a `POST /api/webhooks/n8n/inbound` con `action: "create_booking"` para guardar reservas reales en tu panel y calendario.

Configura en tu instancia de n8n las variables de entorno `BARBERFLOW_APP_URL` y `N8N_WEBHOOK_SECRET` con los mismos valores que en Vercel.
