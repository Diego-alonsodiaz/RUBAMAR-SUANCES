# Especificación de Requisitos del Sistema (SRS)
**Proyecto:** RUBAMAR (Playa de La Concha, Suances)   

---

## 1. Descripción General y Arquitectura
Aplicación distribuida basada en una arquitectura orientada a servicios (**SOA / RESTful**) dividida en tres capas:
1. **Frontend (Interfaz de Usuario):** Aplicación web *responsive* desarrollada en **React**, accesible tanto desde teléfonos móviles en la playa como desde navegadores de escritorio.
2. **Backend (Servidor de Aplicaciones):** API REST desarrollada en **.NET (ASP.NET Core Web API)** en C#, implementando programación asíncrona (`async`/`await`) y control de concurrencia.
3. **Persistencia (Recurso Compartido):** Base de datos relacional **PostgreSQL** gestionada mediante **Entity Framework Core**.

---

## 2. Inventario, Tarifas y Recursos del Negocio

### 2.1. Flota de Pedaletas (9 unidades)
Cada unidad almacenará en base de datos su identificador, tipo, capacidad máxima de personas, tarifas, estado operativo (`Disponible`, `Alquilada`, `Mantenimiento`) y fotografía para el catálogo web:

| Tipo de Embarcación | Unidades | Capacidad | Tarifa 30 min | Tarifa 1 hora |
| :--- | :---: | :---: | :---: | :---: |
| **Pedaleta Estándar** | 7 | 4 personas | 15,00 € | 20,00 € |
| **Pedaleta con Tobogán** | 2 | 4 personas | 18,00 € | 25,00 € |

### 2.2. Embarcación Auxiliar de Seguridad (Zodiac 3m)
* **Función:** Vigilancia y rescate preventivo ante corrientes marítimas sobre las personas que hayan alquilado una pedaleta (Realizada por hermano del dueño).
* **Control operativo:** Registro de salidas/repostajes para calcular los **gastos estimados de gasolina** desde el Puerto de Suances a la Playa de La Concha y viceversa y descontarlos en el balance económico del negocio.

---

## 3. Requisitos Funcionales (RF)

### 3.1. Portal Público (Clientes / Turistas)
* **RF-01 (Catálogo Visual):** Mostrar las características, capacidad, precios y fotografías reales de las pedaletas (estándar y con tobogán).
* **RF-02 (Consulta de Disponibilidad en Tiempo Real):** Permitir al usuario consultar cuántas unidades de cada tipo están libres para una fecha y franja horaria mediante peticiones `GET`.
* **RF-03 (Reserva Online):** Permitir reservar indicando nombre, teléfono, tipo de pedaleta, fecha/hora y duración (30 o 60 min). El sistema asignará automáticamente una unidad libre y registrará el canal como `Online`.

### 3.2. Operativa en Playa (Móvil Co-Propietario / Hermano)
* **RF-04 (Registro de Alquiler Presencial / "En Mano"):** Formulario rápido en móvil para dar de alta alquileres directos en la caseta de playa (canal `Presencial`), descontando al instante la disponibilidad online.
* **RF-05 (Gestión de Cobros y Estados):** Marcar reservas online como cobradas/iniciadas a la llegada del cliente y cambiar el estado de una pedaleta a `Mantenimiento` si sufre alguna incidencia.
* **RF-06 (Reporte de Gastos de Zodiac):** Registrar cargas de combustible o trayectos de asistencia de la Zodiac (Playa de La Concha) para reportar los costes en tiempo real al propietario.

### 3.3. Panel Analítico y Dashboard (Móvil / Web Propietario y Co-Propietario)
* **RF-07 (Autenticación y Roles):** Acceso protegido mediante credenciales y tokens **JWT** para el propietario y el co-propietario.
* **RF-08 (Panel de Control Rápido y Estado en Vivo):** Interfaz con botones de acceso directo y tarjetas visibles desde el móvil en la playa:
  * **Botón / Vista «Alquiladas ahora mismo»:** Monitor en tiempo real de las pedaletas que están actualmente en el agua, hora prevista de regreso y unidades libres restantes en la arena.
  * **Botón / Vista «Ganancias hoy»:** Caja diaria instantánea con los ingresos acumulados en la jornada actual, desglosados por cobros presenciales y online.
  * **Botón / Vista «Estadísticas mes»:** Balance económico mensual con ingresos brutos, gastos acumulados de gasolina de la Zodiac y beneficio neto.
  * **Accesos rápidos operativos:** Botones directos para registrar un *Alquiler en mano* o un *Repostaje de Zodiac* en dos toques.
* **RF-09 (Analítica de Uso y Canales):**
  * Ranking de embarcaciones más alquiladas (comparativa entre pedaletas normales y con tobogán, y duración de 30 min vs. 1 h).
  * Porcentaje de clientes que reservan **Online** frente a alquileres **en mano (Presencial)** en la playa.

---

## 4. Requisitos No Funcionales y de Sistemas Distribuidos (RNF)
* **RNF-01 (Programación Asíncrona):** Todas las operaciones de entrada/salida hacia PostgreSQL y endpoints HTTP emplearán el patrón asíncrono (`Task`, `async`, `await`) para evitar el bloqueo de hilos en el servidor .NET.
* **RNF-02 (Gestión de Concurrencia en Recurso Compartido):** El acceso a la tabla de reservas y asignación de unidades estará protegido mediante transacciones y control de concurrencia. Si dos o más clientes intentan reservar la última unidad disponible simultáneamente, el servidor procesará la primera petición (`201 Created`) y rechazará las colisiones de forma controlada (`409 Conflict`), evitando *overbooking*.
* **RNF-03 (Interoperabilidad REST):** Comunicación cliente-servidor estrictamente bajo protocolo HTTP/HTTPS intercambiando cargas útiles en formato **JSON**.

---

## 5. Diagrama de Arquitectura del Sistema

```mermaid
%%{init: {'theme': 'default'}}%%
flowchart TB
    classDef actor fill:#E8F4FD,stroke:#2980B9,stroke-width:2px,color:#1A252F
    classDef front fill:#D6EAF8,stroke:#3498DB,stroke-width:1.5px,color:#1A252F
    classDef back fill:#AED6F1,stroke:#2874A6,stroke-width:1.5px,color:#1A252F
    classDef conc fill:#2E86C1,stroke:#1B4F72,stroke-width:2px,color:#FFFFFF
    classDef db fill:#D7BDE2,stroke:#8E44AD,stroke-width:2px,color:#1A252F

    subgraph Actores ["Actores del Sistema (Playa de La Concha, Suances)"]
        direction LR
        Cliente(["Turista / Cliente<br/>(Móvil / Web)"]):::actor
        CoProp(["Co-Propietario / Hermano<br/>(Móvil Caseta Playa)"]):::actor
        Prop(["Propietario<br/>(Móvil / PC)"]):::actor
    end

    subgraph Frontend ["Capa de Presentación (Frontend SPA - React)"]
        direction LR
        WebPublica["Portal Público de Reservas<br/>• Catálogo con fotos y capacidad<br/>• Consulta disponibilidad tiempo real<br/>• Reserva Online"]:::front
        Dashboard["Dashboard Privado (JWT)<br/>• Botones: Alquiladas ahora | Ganancias hoy | Estadísticas mes<br/>• Acciones rápidas: + Alquiler en mano | + Gasolina Zodiac<br/>• Métricas: Ranking uso y % Online vs Presencial"]:::front
    end

    subgraph Backend ["Capa de Servicios (Backend API REST - .NET / C#)"]
        direction TB
        Controllers["Controladores REST<br/>/api/pedaletas | /api/reservas (/activas)<br/>/api/admin/estadisticas | /api/zodiac"]:::back
        Services["Servicios de Negocio (Async / Await)<br/>• Tarifas: Normal (15€/20€) | Tobogán (18€/25€)<br/>• Cálculo caja diaria, balance mensual y unidades en agua<br/>• Asignación automática de pedaleta libre"]:::back
        Concurrency["Gestor de Concurrencia (Transacciones + Lock)<br/>• Evita doble reserva simultánea en recurso compartido<br/>• 1ª petición: 201 Created | Colisión: 409 Conflict"]:::conc

        Controllers -->|"Llamadas asíncronas"| Services
        Services -->|"Valida franja horaria"| Concurrency
    end

    subgraph Persistencia ["Capa de Persistencia (Recurso Compartido)"]
        DB[("PostgreSQL (pedaletas_db)<br/>• Pedaletas (7 Normales, 2 Tobogán)<br/>• Reservas (Online / Presencial + Estado en agua)<br/>• GastosZodiac (3m: Puerto ↔ La Concha)<br/>• Usuarios (Roles JWT)")]:::db
    end

    Cliente -->|"HTTPS"| WebPublica
    CoProp -->|"HTTPS + Login JWT"| Dashboard
    Prop -->|"HTTPS + Login JWT"| Dashboard

    WebPublica -->|"REST / JSON<br/>(GET disp., POST reserva)"| Controllers
    Dashboard -->|"REST / JSON + Bearer Token<br/>(GET en agua/hoy/mes, POST mano/zodiac)"| Controllers

    Concurrency -->|"EF Core (Npgsql)<br/>SQL Asíncrono"| DB
```