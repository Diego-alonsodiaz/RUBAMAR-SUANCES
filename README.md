<table>
  <tr>
    <td width="270" align="center">
      <img src="frontend/public/images/rubamar-logo.jpg" alt="Rubamar Actividades Acuáticas · Suances" width="240" />
    </td>
    <td>
      <h3>SISTEMAS DISTRIBUIDOS · 2026–2027 · UNEATLANTICO</h3>
      <h1>Rubamar Suances · Gestión y Reservas Web</h1>
      <p>
        Sistema web distribuido en tres capas desarrollado para digitalizar el alquiler de embarcaciones y la operativa diaria de <strong>Rubamar Actividades Acuáticas</strong> en la <strong>Playa de La Concha (Suances, Cantabria)</strong>.
      </p>
      <p>
        <a href="#arquitectura-y-modulos"><img src="https://img.shields.io/badge/Arquitectura_3_Capas-0284C7?style=for-the-badge&logo=diagramsdotnet&logoColor=white" alt="Arquitectura"></a>
        <a href="docs/REQUIREMENTS.md"><img src="https://img.shields.io/badge/Requisitos-0F172A?style=for-the-badge&logo=readthedocs&logoColor=white" alt="Requisitos"></a>
        <a href="docs/DiagramaRubamar.pdf"><img src="https://img.shields.io/badge/Diagrama_PDF-DC2626?style=for-the-badge&logo=adobeacrobatreader&logoColor=white" alt="Diagrama"></a>
      </p>
      <p>
        <img src="https://img.shields.io/badge/.NET_10_API-512BD4?style=flat-square&logo=dotnet&logoColor=white" alt=".NET 10">
        <img src="https://img.shields.io/badge/React_19_+_Vite-0284C7?style=flat-square&logo=react&logoColor=white" alt="React">
        <img src="https://img.shields.io/badge/PostgreSQL_16-336791?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL">
        <img src="https://img.shields.io/badge/Docker_Compose-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker">
      </p>
    </td>
  </tr>
</table>

<p align="center">
  <a href="#el-proyecto">El proyecto</a> •
  <a href="#arquitectura-y-modulos">Arquitectura y módulos</a> •
  <a href="#funcionalidades-clave">Funcionalidades clave</a> •
  <a href="#puesta-en-marcha">Puesta en marcha</a> •
  <a href="#estructura-del-repositorio">Estructura</a> •
  <a href="#autor">Autor</a>
</p>

---

## El proyecto

La plataforma resuelve dos frentes reales de un negocio de alquiler náutico en playa:

1. **Portal público para clientes:** Permite consultar la flota disponible en tiempo real (pedaletas clásicas y con tobogán), revisar tarifas por tramo (30 o 60 minutos) y reservar una franja dentro del horario comercial (**11:30 a 19:30**), evitando colas en la orilla.
2. **Panel privado de gestión (*Staff*):** Área protegida por autenticación para los co-propietarios donde se confirman o cancelan salidas, se habilitan o retiran embarcaciones por mantenimiento, se registran repostajes de la embarcación de apoyo (*Zodiac*) y se filtran ingresos, gastos y beneficio neto por mes.

---

## Arquitectura y módulos

El sistema sigue una arquitectura cliente-servidor desacoplada donde la lógica de negocio y el control de concurrencia residen en la API REST:

| Capa / Módulo | Tecnologías | Responsabilidad principal | Código / Artefacto |
| :--- | :--- | :--- | :--- |
| **Documentación** | Markdown · PDF | Especificación de requisitos, reglas de negocio y diagrama de despliegue. | [REQUIREMENTS.md](docs/REQUIREMENTS.md) · [DiagramaRubamar.pdf](docs/DiagramaRubamar.pdf) |
| **Persistencia** | PostgreSQL 16 · Docker | Almacenamiento relacional, integridad referencial y carga inicial de flota. | [init.sql](database/init.sql) · [docker-compose.yml](docker-compose.yml) |
| **Backend API** | C# · ASP.NET Core 10 · `Npgsql` | Endpoints RESTful, consultas SQL parametrizadas, control de solapes y horario. | [ReservasController.cs](backend/PedaletasSuances.Api/Controllers/ReservasController.cs) · [Program.cs](backend/PedaletasSuances.Api/Program.cs) |
| **Frontend SPA** | React · Vite · CSS3 | Catálogo interactivo, flujo de reserva online y dashboard operativo privado. | [App.jsx](frontend/src/App.jsx) · [App.css](frontend/src/App.css) |

---

## Funcionalidades clave

* **Prevención de solapamientos horarios (`409 Conflict`):** Antes de confirmar una reserva, el servidor comprueba en PostgreSQL que la embarcación seleccionada no tenga otra salida activa en esa misma franja horaria.
* **Validación de horario comercial (`11:30 – 19:30`):** Tanto el selector del cliente como el controlador `ReservasController` bloquean salidas fuera de horario o reservas de 1 hora que superen el cierre.
* **Control de flota en vivo:** El equipo puede marcar una pedaleta *en mantenimiento* desde el panel privado y esta deja de admitir reservas al instante en la web pública.
* **Contabilidad mensual integrada:** Cálculo automático de ingresos por alquileres, gastos de combustible de la *Zodiac* y beneficio neto filtrable por mes de temporada.

---

## Puesta en marcha

1. **Levantar PostgreSQL con Docker:**
   ```bash
   docker-compose up -d
   ```
2. **Arrancar el Backend (.NET 10) en `https://localhost:7192`:**
   ```bash
   cd backend/PedaletasSuances.Api
   dotnet run
   ```
3. **Arrancar el Frontend (React) en `http://localhost:5173`:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

---

## Estructura del repositorio

```text
├── backend/PedaletasSuances.Api/
│   ├── Controllers/           # PedaletasController, ReservasController, GastosZodiacController, UsuariosController
│   ├── Models/                # Pedaleta, Reserva, GastoZodiac, Usuario
│   └── Program.cs             # Configuración de Swagger, CORS y pipeline HTTP
├── database/
│   └── init.sql               # Esquema de tablas y datos iniciales
├── docs/
│   ├── DiagramaRubamar.pdf    # Diagrama de arquitectura del sistema distribuido
│   └── REQUIREMENTS.md        # Requisitos funcionales y no funcionales
├── frontend/
│   ├── public/images/         # Logo oficial y fotografías reales de la flota en Suances
│   └── src/                   # App.jsx, App.css, index.css, main.jsx
└── docker-compose.yml         # Definición del contenedor PostgreSQL
```

---

## Autor

**Diego Alonso Díaz** · Estudiante de Ingeniería Informática (UNEATLANTICO)  
[![GitHub](https://img.shields.io/badge/GitHub-Diego--alonsodiaz-181717?style=flat-square&logo=github)](https://github.com/Diego-alonsodiaz)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Diego_Alonso_D%C3%ADaz-0A66C2?style=flat-square&logo=linkedin)](https://www.linkedin.com/in/diego-alonso-d%C3%ADaz-508705347)