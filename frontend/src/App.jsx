import { useState, useEffect } from 'react'
import './App.css'

const API_URL = 'https://localhost:7192/api'

// Tramos de salida cada 30 min dentro del horario comercial (11:30 - 19:30)
const TRAMOS_HORARIOS = [
    '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
    '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00'
]

const NOMBRES_MESES = {
    '01': 'Enero', '02': 'Febrero', '03': 'Marzo', '04': 'Abril',
    '05': 'Mayo', '06': 'Junio', '07': 'Julio', '08': 'Agosto',
    '09': 'Septiembre', '10': 'Octubre', '11': 'Noviembre', '12': 'Diciembre'
}

const formatearMes = (yyyyMm) => {
    const [anio, mes] = yyyyMm.split('-')
    return `${NOMBRES_MESES[mes] || mes} ${anio}`
}

function App() {
    const [vista, setVista] = useState('inicio')
    const [filtroTipo, setFiltroTipo] = useState('todas')

    // Datos públicos de flota
    const [pedaletas, setPedaletas] = useState([])
    const [cargando, setCargando] = useState(true)
    const [error, setError] = useState(null)

    // Estado del formulario de reserva
    const [pedaletaId, setPedaletaId] = useState('')
    const [unidadFijada, setUnidadFijada] = useState(false)
    const [clienteNombre, setClienteNombre] = useState('')
    const [clienteTelefono, setClienteTelefono] = useState('')
    const [fechaReserva, setFechaReserva] = useState(() => new Date().toISOString().slice(0, 10))
    const [horaInicio, setHoraInicio] = useState('11:30')
    const [duracionMinutos, setDuracionMinutos] = useState(30)
    const [enviando, setEnviando] = useState(false)
    const [resultadoReserva, setResultadoReserva] = useState(null)

    // ESTADOS PRIVADOS STAFF 
    const [usuarioStaff, setUsuarioStaff] = useState(() => {
        const guardado = localStorage.getItem('rubamar_staff')
        return guardado ? JSON.parse(guardado) : null
    })
    const [authUser, setAuthUser] = useState('')
    const [authPass, setAuthPass] = useState('')
    const [authError, setAuthError] = useState(null)

    // Datos del panel de gestión
    const [tabPanel, setTabPanel] = useState('reservas') // 'reservas' | 'flota' | 'zodiac'
    const [reservas, setReservas] = useState([])
    const [filtroEstadoReserva, setFiltroEstadoReserva] = useState('Todas')
    const [filtroMes, setFiltroMes] = useState('Todos') // 'Todos' | 'YYYY-MM'
    const [gastosZodiac, setGastosZodiac] = useState([])

    // Formulario nuevo gasto Zodiac (Litros x Precio/Litro)
    const [zodiacFecha, setZodiacFecha] = useState('')
    const [zodiacLitros, setZodiacLitros] = useState('')
    const [zodiacPrecioLitro, setZodiacPrecioLitro] = useState('')
    const [zodiacConcepto, setZodiacConcepto] = useState('Repostaje gasolina 95')

    const zodiacImporteCalculado = Number(zodiacLitros) > 0 && Number(zodiacPrecioLitro) > 0
        ? Number((Number(zodiacLitros) * Number(zodiacPrecioLitro)).toFixed(2))
        : 0

 
    useEffect(() => {
        fetch(`${API_URL}/pedaletas`)
            .then((res) => {
                if (!res.ok) throw new Error(`Error HTTP: ${res.status}`)
                return res.json()
            })
            .then((data) => {
                setPedaletas(data)
                const primeraActiva = data.find((p) => p.activa)
                if (primeraActiva) setPedaletaId(primeraActiva.id)
                setCargando(false)
            })
            .catch((err) => {
                setError('No se pudo conectar con la API de Rubamar. Comprueba que el backend está activo en Visual Studio.')
                setCargando(false)
                console.error(err)
            })
    }, [])


    useEffect(() => {
        if (vista !== 'panel' || !usuarioStaff) return

        let cancelado = false

        Promise.all([
            fetch(`${API_URL}/reservas`),
            fetch(`${API_URL}/gastoszodiac`)
        ])
            .then(async ([resReservas, resGastos]) => {
                if (cancelado) return
                if (resReservas.ok) setReservas(await resReservas.json())
                if (resGastos.ok) setGastosZodiac(await resGastos.json())
            })
            .catch((err) => {
                console.error('Error cargando datos del panel:', err)
            })

        return () => {
            cancelado = true
        }
    }, [vista, usuarioStaff])

    const horasDisponibles = Number(duracionMinutos) === 60
        ? TRAMOS_HORARIOS.filter((h) => h !== '19:00')
        : TRAMOS_HORARIOS

    const manejarCambioDuracion = (nuevaDuracion) => {
        setDuracionMinutos(nuevaDuracion)
        if (Number(nuevaDuracion) === 60 && horaInicio === '19:00') {
            setHoraInicio('18:30')
        }
    }

    // Tarifas : Normales (15€ / 20€) | Tobogán (18€ / 25€)
    const calcularPrecio = (pedaleta, minutos) => {
        const esTobogan = pedaleta?.tipo?.toLowerCase().includes('tobog')
        if (esTobogan) {
            return Number(minutos) === 30 ? 18 : 25
        }
        return Number(minutos) === 30 ? 15 : 20
    }

    const irAFlota = (categoria = 'todas') => {
        setFiltroTipo(categoria)
        setVista('flota')
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    const irAReservar = (idSeleccionado = null) => {
        setResultadoReserva(null)
        if (idSeleccionado) {
            setPedaletaId(idSeleccionado)
            setUnidadFijada(true)
        } else {
            setUnidadFijada(false)
            const actualSigueActiva = pedaletas.some((p) => String(p.id) === String(pedaletaId) && p.activa)
            if (!actualSigueActiva) {
                const primera = pedaletas.find((p) => p.activa)
                setPedaletaId(primera ? primera.id : '')
            }
        }
        setVista('reservar')
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }


    const enviarReserva = async (e) => {
        e.preventDefault()
        setEnviando(true)
        setResultadoReserva(null)

        const payload = {
            pedaletaId: Number(pedaletaId),
            nombreCliente: clienteNombre.trim(),
            telefonoCliente: clienteTelefono.trim(),
            fechaHoraInicio: `${fechaReserva}T${horaInicio}:00`,
            duracionMinutos: Number(duracionMinutos),
            precioTotal: totalReserva,
            canal: usuarioStaff ? 'Playa' : 'Online',
            estado: usuarioStaff ? 'Confirmada' : 'Pendiente'
        }

        try {
            const respuesta = await fetch(`${API_URL}/reservas`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })

            if (!respuesta.ok) {
                const mensajeError = await respuesta.text()
                setResultadoReserva({
                    tipo: 'error',
                    texto: mensajeError || `No se pudo completar la reserva (Error ${respuesta.status}).`
                })
                setEnviando(false)
                return
            }

            const reservaCreada = await respuesta.json()
            setResultadoReserva({
                tipo: 'exito',
                pedaleta: pedaletaActual?.nombre || `Unidad #${reservaCreada.pedaletaId}`,
                cliente: reservaCreada.nombreCliente,
                inicio: reservaCreada.fechaHoraInicio,
                fin: reservaCreada.fechaHoraFin,
                total: reservaCreada.precioTotal
            })

            setClienteNombre('')
            setClienteTelefono('')
        } catch (err) {
            console.error(err)
            setResultadoReserva({
                tipo: 'error',
                texto: 'Error de red al conectar con https://localhost:7192.'
            })
        } finally {
            setEnviando(false)
        }
    }

    // LOGIN PRIVADO STAFF
 
    const iniciarSesionStaff = async (e) => {
        e.preventDefault()
        setAuthError(null)

        try {
            const res = await fetch(`${API_URL}/usuarios/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: authUser.trim(), password: authPass })
            })

            if (!res.ok) {
                const txt = await res.text()
                setAuthError(txt || 'Usuario o contraseña incorrectos.')
                return
            }

            const data = await res.json()
            const sesion = { id: data.id, username: data.username, rol: data.rol }
            setUsuarioStaff(sesion)
            localStorage.setItem('rubamar_staff', JSON.stringify(sesion))
            setAuthUser('')
            setAuthPass('')
            setVista('panel')
        } catch (err) {
            console.error(err)
            setAuthError('No se pudo conectar con el servidor de autenticación.')
        }
    }

    const cerrarSesion = () => {
        setUsuarioStaff(null)
        localStorage.removeItem('rubamar_staff')
        setVista('inicio')
    }


    const cambiarEstadoReserva = async (reserva, nuevoEstado) => {
        const actualizada = { ...reserva, estado: nuevoEstado }
        const res = await fetch(`${API_URL}/reservas/${reserva.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(actualizada)
        })
        if (res.ok) {
            setReservas((prev) => prev.map((r) => (r.id === reserva.id ? actualizada : r)))
        }
    }


    const eliminarReserva = async (id) => {
        if (!window.confirm(`¿Eliminar definitivamente la reserva #${id}?`)) return
        const res = await fetch(`${API_URL}/reservas/${id}`, { method: 'DELETE' })
        if (res.ok) {
            setReservas((prev) => prev.filter((r) => r.id !== id))
        }
    }


    const alternarEstadoPedaleta = async (pedaleta) => {
        const actualizada = { ...pedaleta, activa: !pedaleta.activa }
        const res = await fetch(`${API_URL}/pedaletas/${pedaleta.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(actualizada)
        })
        if (res.ok) {
            setPedaletas((prev) => prev.map((p) => (p.id === pedaleta.id ? actualizada : p)))
        }
    }


    const crearGastoZodiac = async (e) => {
        e.preventDefault()

        const ahoraLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 19)

        const payload = {
            fecha: zodiacFecha ? `${zodiacFecha}:00` : ahoraLocal,
            litros: Number(zodiacLitros),
            importeEuros: zodiacImporteCalculado,
            concepto: zodiacConcepto.trim()
        }

        const res = await fetch(`${API_URL}/gastoszodiac`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        })

        if (res.ok) {
            const creado = await res.json()
            setGastosZodiac((prev) => [creado, ...prev])
            setZodiacLitros('')
            setZodiacPrecioLitro('')
        }
    }

    // ENDPOINT DELETE (9B/9): Borrar un registro de gasto de la Zodiac (Botón "Borrar" en tabla Zodiac) -> GastosZodiacController [HttpDelete("{id}")]
    const eliminarGastoZodiac = async (id) => {
        if (!window.confirm('¿Borrar este registro de gasto de la Zodiac?')) return
        const res = await fetch(`${API_URL}/gastoszodiac/${id}`, { method: 'DELETE' })
        if (res.ok) {
            setGastosZodiac((prev) => prev.filter((g) => g.id !== id))
        }
    }

    // ==================== CÁLCULOS Y FILTRADO MENSUAL ====================
    const mesesDisponibles = Array.from(
        new Set([
            ...reservas.map((r) => r.fechaHoraInicio.slice(0, 7)),
            ...gastosZodiac.map((g) => g.fecha.slice(0, 7))
        ])
    ).sort().reverse()

    const reservasDelMes = filtroMes === 'Todos'
        ? reservas
        : reservas.filter((r) => r.fechaHoraInicio.startsWith(filtroMes))

    const gastosDelMes = filtroMes === 'Todos'
        ? gastosZodiac
        : gastosZodiac.filter((g) => g.fecha.startsWith(filtroMes))

    const ingresosTotales = reservasDelMes
        .filter((r) => r.estado !== 'Cancelada')
        .reduce((acc, r) => acc + Number(r.precioTotal), 0)

    const totalGastosZodiac = gastosDelMes.reduce((acc, g) => acc + Number(g.importeEuros), 0)
    const beneficioNeto = ingresosTotales - totalGastosZodiac
    const unidadesOperativas = pedaletas.filter((p) => p.activa).length
    const ventasValidasMes = reservasDelMes.filter((r) => r.estado !== 'Cancelada').length

    const reservasFiltradas = reservasDelMes.filter((r) =>
        filtroEstadoReserva === 'Todas' ? true : r.estado === filtroEstadoReserva
    )

    const pedaletasFiltradas = pedaletas.filter((p) => {
        const esTobogan = p.tipo?.toLowerCase().includes('tobog')
        if (filtroTipo === 'normal') return !esTobogan
        if (filtroTipo === 'tobogan') return esTobogan
        return true
    })

    const pedaletaActual = pedaletas.find((p) => String(p.id) === String(pedaletaId))
    const totalReserva = calcularPrecio(pedaletaActual, duracionMinutos)
    const hoyISO = new Date().toISOString().slice(0, 10)

    return (
        <div>
            {/* Barra de navegación dinámica */}
            <nav className="navbar">
                <div className="navbar-contenido">
                    <button className="marca" onClick={() => setVista('inicio')}>
                        <span className="marca-titulo">RUBAMAR</span>
                        <span className="marca-sub">Actividades Acuáticas · Suances</span>
                    </button>

                    <div className="nav-menu">
                        <button
                            className={`nav-btn ${vista === 'inicio' ? 'activo' : ''}`}
                            onClick={() => setVista('inicio')}
                        >
                            Inicio
                        </button>
                        <button
                            className={`nav-btn ${vista === 'flota' ? 'activo' : ''}`}
                            onClick={() => irAFlota('todas')}
                        >
                            Pedaletas y Tarifas
                        </button>
                        <button
                            className={`nav-btn ${vista === 'reservar' ? 'activo' : 'destacado'}`}
                            onClick={() => irAReservar()}
                        >
                            Reservar Online
                        </button>
                    </div>

                    {usuarioStaff ? (
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                            <button
                                className={`btn-staff ${vista === 'panel' ? 'activo' : ''}`}
                                style={{ background: '#0284c7', borderColor: '#38bdf8' }}
                                onClick={() => setVista('panel')}
                            >
                                📊 Panel ({usuarioStaff.username})
                            </button>
                            <button className="btn-staff" onClick={cerrarSesion}>
                                Salir
                            </button>
                        </div>
                    ) : (
                        <button
                            className="btn-staff"
                            onClick={() => {
                                setAuthError(null)
                                setVista('login')
                            }}
                        >
                            🔒 Acceso Staff
                        </button>
                    )}
                </div>
            </nav>

            {/* ==================== VISTA 1: INICIO Y MENÚ VISUAL ==================== */}
            {vista === 'inicio' && (
                <div className="vista-animada">
                    <header className="hero">
                        <div className="hero-contenido">
                            <div className="hero-texto">
                                <span className="hero-pill">📍 Playa de La Concha · Suances · 11:30 a 19:30</span>
                                <h1>
                                    Descubre la bahía de Suances con <span>Rubamar</span>
                                </h1>
                                <p>
                                    Alquiler de pedaletas clásicas y con tobogán frente a los acantilados e islas de Suances.
                                    Elige tu modelo, consulta disponibilidad en vivo y reserva tu turno sin esperas en la orilla.
                                </p>
                                <div className="hero-acciones">
                                    <button className="btn-primario" onClick={() => irAReservar()}>
                                        Reservar mi pedaleta ahora →
                                    </button>
                                    <button className="btn-secundario" onClick={() => irAFlota('todas')}>
                                        Ver flota y precios
                                    </button>
                                </div>
                            </div>
                        </div>
                    </header>

                    {/* Menú interactivo con fotos reales */}
                    <section className="seccion">
                        <div className="seccion-cabecera">
                            <span className="seccion-tag">Explora nuestra oferta</span>
                            <h2>¿Qué plan te apetece hoy?</h2>
                            <p>Pincha en cualquiera de nuestras opciones para consultar unidades libres o bloquear tu hora.</p>
                        </div>

                        <div className="menu-visual-grid">
                            <div className="menu-card-foto" onClick={() => irAFlota('normal')}>
                                <div
                                    className="menu-card-bg"
                                    style={{ backgroundImage: "url('/images/flota-bahia.jpg')" }}
                                />
                                <div className="menu-card-overlay" />
                                <div className="menu-card-contenido">
                                    <span className="precio-tag">30 min: 15 € · 1h: 20 €</span>
                                    <h3>🚤 Pedaletas Normales</h3>
                                    <p>
                                        Ideales para pasear tranquilo por la bahía hasta las islas de Suances.
                                        Amplias, estables y con capacidad para 4 personas.
                                    </p>
                                    <span className="menu-card-cta">Ver pedaletas normales →</span>
                                </div>
                            </div>

                            <div className="menu-card-foto" onClick={() => irAFlota('tobogan')}>
                                <div
                                    className="menu-card-bg"
                                    style={{ backgroundImage: "url('/images/accion_Tobogan.jpg'), url('/images/flota-orilla.jpg')" }}
                                />
                                <div className="menu-card-overlay" />
                                <div className="menu-card-contenido">
                                    <span className="precio-tag">30 min: 18 € · 1h: 25 €</span>
                                    <h3>🛝 Pedaletas con Tobogán</h3>
                                    <p>
                                        La favorita de grupos y familias: fondea en aguas cristalinas y lánzate
                                        directo al mar desde cubierta.
                                    </p>
                                    <span className="menu-card-cta">Ver pedaletas con tobogán →</span>
                                </div>
                            </div>

                            <div className="menu-card-foto" onClick={() => irAReservar()}>
                                <div
                                    className="menu-card-bg"
                                    style={{ backgroundImage: "url('/images/rubamar-logo.jpg')" }}
                                />
                                <div className="menu-card-overlay" />
                                <div className="menu-card-contenido">
                                    <span className="precio-tag">Abierto de 11:30 a 19:30</span>
                                    <h3>📅 Reserva Online</h3>
                                    <p>
                                        Elige embarcación, fecha y duración en menos de un minuto y asegura tu salida
                                        sin hacer cola en la playa.
                                    </p>
                                    <span className="menu-card-cta">Ir al formulario de reserva →</span>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Galería visual e Instagram */}
                    <section className="seccion" style={{ paddingTop: '0.5rem' }}>
                        <div className="seccion-cabecera">
                            <span className="seccion-tag">Playa de La Concha</span>
                            <h2>Así se vive Rubamar en Suances</h2>
                            <p>Navega frente a la Isla de los Conejos con total seguridad y asistencia en el agua.</p>
                            <a
                                href="https://www.instagram.com/rubamarsuances"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn-instagram"
                            >
                                📸 Síguenos en Instagram (@rubamarsuances)
                            </a>
                        </div>

                        <div className="galeria-grid">
                            <div className="galeria-item">
                                <img
                                    src="/images/accion_Tobogan.jpg"
                                    alt="Baño y tobogán en la bahía de Suances"
                                />
                                <div className="galeria-pie">💦 Saltos y baño en aguas tranquilas</div>
                            </div>

                            <div className="galeria-item">
                                <img
                                    src="/images/vistas_playa.jpg"
                                    alt="Vistas de Playa de La Concha desde el mar"
                                />
                                <div className="galeria-pie">🏖️ Panorámica de La Concha desde el mar</div>
                            </div>

                            <div className="galeria-item">
                                <img
                                    src="/images/flota_zodiac.jpg"
                                    alt="Flota completa y embarcación de apoyo Zodiac"
                                />
                                <div className="galeria-pie">🛟 Flota supervisada con apoyo Zodiac</div>
                            </div>

                            <div className="galeria-item">
                                <img
                                    src="/images/flota_acantilado.jpg"
                                    alt="Pedaletas junto a los acantilados de Suances"
                                />
                                <div className="galeria-pie">⛰️ Ruta junto a los acantilados de Suances</div>
                            </div>
                        </div>
                    </section>
                </div>
            )}

            {/* VISTA 2: CATÁLOGO CON PESTAÑAS DINÁMICAS  */}
            {vista === 'flota' && (
                <section className="seccion vista-animada">
                    <div className="seccion-cabecera">
                        <span className="seccion-tag">Disponibilidad conectada al muelle</span>
                        <h2>Nuestra Flota y Tarifas</h2>
                        <p>Filtra por tipo de embarcación y selecciona directamente la que quieras reservar.</p>
                    </div>

                    <div className="filtros-bar">
                        <button
                            className={`filtro-pill ${filtroTipo === 'todas' ? 'activo' : ''}`}
                            onClick={() => setFiltroTipo('todas')}
                        >
                            Todas ({pedaletas.length})
                        </button>
                        <button
                            className={`filtro-pill ${filtroTipo === 'normal' ? 'activo' : ''}`}
                            onClick={() => setFiltroTipo('normal')}
                        >
                            🚤 Normales (15€ / 20€)
                        </button>
                        <button
                            className={`filtro-pill ${filtroTipo === 'tobogan' ? 'activo' : ''}`}
                            onClick={() => setFiltroTipo('tobogan')}
                        >
                            🛝 Con Tobogán (18€ / 25€)
                        </button>
                    </div>

                    {cargando && <p style={{ textAlign: 'center' }}>Cargando flota desde PostgreSQL...</p>}
                    {error && <div className="alerta-error">{error}</div>}

                    {!cargando && !error && (
                        <div className="grid-flota">
                            {pedaletasFiltradas.map((p) => {
                                const esTobogan = p.tipo?.toLowerCase().includes('tobog')
                                const precio30 = calcularPrecio(p, 30)
                                const precio60 = calcularPrecio(p, 60)

                                return (
                                    <article key={p.id} className={`card-pedaleta ${!p.activa ? 'inactiva' : ''}`}>
                                        <div className="card-img-wrapper">
                                            <img
                                                src={esTobogan ? '/images/accion_Tobogan.jpg' : '/images/flota-bahia.jpg'}
                                                alt={p.nombre}
                                            />
                                            <span className={`estado-pill ${p.activa ? 'ok' : 'off'}`}>
                                                {p.activa ? '● Disponible' : '● En mantenimiento'}
                                            </span>
                                            <span className="tipo-pill">
                                                {esTobogan ? '🛝 Con Tobogán' : '🚤 Normal'}
                                            </span>
                                            <span className="precio-card-badge">Desde {precio30} €</span>
                                        </div>

                                        <div className="card-cuerpo">
                                            <h3>{p.nombre}</h3>
                                            <ul className="card-detalles">
                                                <li>👥 Capacidad: <strong>{p.capacidad} personas</strong></li>
                                                <li>⏱️ 30 min: <strong>{precio30} €</strong> · 1 hora: <strong>{precio60} €</strong></li>
                                                {esTobogan ? (
                                                    <li>💦 Tobogán acuático integrado</li>
                                                ) : (
                                                    <li>🌊 Ideal para pasear por la bahía</li>
                                                )}
                                            </ul>

                                            <button
                                                className="btn-reservar-card"
                                                disabled={!p.activa}
                                                onClick={() => irAReservar(p.id)}
                                            >
                                                {p.activa ? `Reservar ${p.nombre} →` : 'No disponible'}
                                            </button>
                                        </div>
                                    </article>
                                )
                            })}
                        </div>
                    )}
                </section>
            )}

            {/*  VISTA 3: FORMULARIO DE RESERVA  */}
            {vista === 'reservar' && (
                <section className="seccion vista-animada">
                    <div className="reserva-contenedor">
                        <div className="reserva-banner">
                            <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '1.65rem' }}>
                                Tu salida en Suances
                            </h3>
                            <p style={{ margin: 0, color: '#e2e8f0', fontSize: '0.92rem' }}>
                                Horario de servicio: <strong>11:30 a 19:30</strong>. Preséntate 10 minutos antes en nuestro puesto de Playa de La Concha.
                            </p>

                            <div className="resumen-ticket">
                                <div className="resumen-fila">
                                    <span>Embarcación:</span>
                                    <strong>{pedaletaActual ? pedaletaActual.nombre : 'Selecciona unidad'}</strong>
                                </div>
                                <div className="resumen-fila">
                                    <span>Fecha y salida:</span>
                                    <strong>{fechaReserva} · {horaInicio} h</strong>
                                </div>
                                <div className="resumen-fila">
                                    <span>Duración:</span>
                                    <strong>{Number(duracionMinutos) === 30 ? '30 minutos' : '1 hora'}</strong>
                                </div>
                                <div className="resumen-total">
                                    <span>Total a abonar</span>
                                    <span>{totalReserva} €</span>
                                </div>
                            </div>
                        </div>

                        <div className="reserva-formulario">
                            <h3>{usuarioStaff ? 'Registrar alquiler en Playa' : 'Completa tu reserva'}</h3>
                            <p>
                                {usuarioStaff
                                    ? 'Sesión de staff activa: la reserva se guardará directamente como Confirmada (Canal Playa).'
                                    : 'Selecciona día y tramo horario (11:30 – 19:30) para bloquear tu pedaleta.'}
                            </p>

                            {resultadoReserva?.tipo === 'exito' && (
                                <div className="alerta-exito">
                                    <strong>✅ ¡Reserva confirmada y guardada!</strong>
                                    <div style={{ marginTop: '0.35rem' }}>
                                        Embarcación: <strong>{resultadoReserva.pedaleta}</strong> · Titular: <strong>{resultadoReserva.cliente}</strong><br />
                                        Horario: <strong>{resultadoReserva.inicio.replace('T', ' ').slice(0, 16)}</strong> a <strong>{resultadoReserva.fin.slice(11, 16)}</strong> · Importe: <strong>{resultadoReserva.total} €</strong>
                                    </div>
                                </div>
                            )}

                            {resultadoReserva?.tipo === 'error' && (
                                <div className="alerta-conflicto">
                                    ⚠️ {resultadoReserva.texto}
                                </div>
                            )}

                            <form className="form-grid" onSubmit={enviarReserva}>
                                <div className="campo completo">
                                    <label>Embarcación seleccionada</label>

                                    {unidadFijada ? (
                                        <div
                                            style={{
                                                padding: '0.85rem 1rem',
                                                background: '#e0f2fe',
                                                border: '2px solid #0284c7',
                                                borderRadius: '10px',
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                fontWeight: '700',
                                                color: '#06283d'
                                            }}
                                        >
                                            <span>
                                                🚤 {pedaletaActual?.nombre} ({pedaletaActual?.tipo} · {pedaletaActual?.capacidad} plazas)
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => irAFlota('todas')}
                                                style={{
                                                    background: 'none',
                                                    border: 'none',
                                                    color: '#0284c7',
                                                    textDecoration: 'underline',
                                                    cursor: 'pointer',
                                                    fontWeight: '700',
                                                    fontFamily: 'inherit'
                                                }}
                                            >
                                                Cambiar unidad
                                            </button>
                                        </div>
                                    ) : (
                                        <select
                                            value={pedaletaId}
                                            onChange={(e) => setPedaletaId(e.target.value)}
                                            required
                                        >
                                            {pedaletas
                                                .filter((p) => p.activa)
                                                .map((p) => (
                                                    <option key={p.id} value={p.id}>
                                                        {p.nombre} — {p.tipo} (30m: {calcularPrecio(p, 30)}€ / 1h: {calcularPrecio(p, 60)}€)
                                                    </option>
                                                ))}
                                        </select>
                                    )}
                                </div>

                                <div className="campo">
                                    <label>Nombre y apellidos</label>
                                    <input
                                        type="text"
                                        placeholder="Ej. Diego Alonso"
                                        value={clienteNombre}
                                        onChange={(e) => setClienteNombre(e.target.value)}
                                        pattern="^\S+\s+\S+.*"
                                        title="Por favor, introduce tu nombre y al menos tu primer apellido"
                                        required
                                    />
                                </div>

                                <div className="campo">
                                    <label>Teléfono de contacto</label>
                                    <input
                                        type="tel"
                                        inputMode="numeric"
                                        pattern="[0-9]{9}"
                                        minLength={9}
                                        maxLength={9}
                                        title="El teléfono debe tener exactamente 9 dígitos"
                                        placeholder="Ej. 600123456"
                                        value={clienteTelefono}
                                        onChange={(e) => setClienteTelefono(e.target.value.replace(/\D/g, ''))}
                                        required
                                    />
                                </div>

                                <div className="campo">
                                    <label>Duración del alquiler</label>
                                    <select
                                        value={duracionMinutos}
                                        onChange={(e) => manejarCambioDuracion(Number(e.target.value))}
                                    >
                                        <option value={30}>30 minutos ({calcularPrecio(pedaletaActual, 30)} €)</option>
                                        <option value={60}>1 hora ({calcularPrecio(pedaletaActual, 60)} €)</option>
                                    </select>
                                </div>

                                <div className="campo">
                                    <label>Fecha de salida</label>
                                    <input
                                        type="date"
                                        min={hoyISO}
                                        value={fechaReserva}
                                        onChange={(e) => setFechaReserva(e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="campo completo">
                                    <label>Hora de inicio (Horario: 11:30 a 19:30)</label>
                                    <select
                                        value={horaInicio}
                                        onChange={(e) => setHoraInicio(e.target.value)}
                                        required
                                    >
                                        {horasDisponibles.map((hora) => (
                                            <option key={hora} value={hora}>
                                                {hora} h
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="campo completo">
                                    <button
                                        type="submit"
                                        className="btn-primario"
                                        disabled={enviando || !pedaletaId}
                                        style={{ width: '100%', marginTop: '0.5rem' }}
                                    >
                                        {enviando ? 'Guardando en el sistema...' : `Confirmar Reserva (${totalReserva} €) →`}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </section>
            )}

            {/* ==================== VISTA 4: LOGIN EXCLUSIVO CO-PROPIETARIOS ==================== */}
            {vista === 'login' && (
                <section className="seccion vista-animada">
                    <div className="login-card">
                        <h2>🔒 Acceso Co-propietarios</h2>
                        <p>
                            Área restringida para el equipo de Rubamar. Introduce tus credenciales para gestionar reservas, flota y gastos.
                        </p>

                        {authError && <div className="alerta-conflicto">⚠️ {authError}</div>}

                        <form onSubmit={iniciarSesionStaff} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div className="campo">
                                <label>Usuario</label>
                                <input
                                    type="text"
                                    placeholder="Tu usuario"
                                    value={authUser}
                                    onChange={(e) => setAuthUser(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="campo">
                                <label>Contraseña</label>
                                <input
                                    type="password"
                                    placeholder="••••••••"
                                    value={authPass}
                                    onChange={(e) => setAuthPass(e.target.value)}
                                    required
                                />
                            </div>

                            <button type="submit" className="btn-primario" style={{ width: '100%', marginTop: '0.4rem' }}>
                                Entrar al Panel →
                            </button>
                        </form>
                    </div>
                </section>
            )}

            {/* ==================== VISTA 5: PANEL PRIVADO DE GESTIÓN ==================== */}
            {vista === 'panel' && usuarioStaff && (
                <section className="seccion vista-animada">
                    <div className="panel-header">
                        <div>
                            <span className="seccion-tag">Área Privada · {usuarioStaff.rol}</span>
                            <h2>Panel de Control Rubamar</h2>
                        </div>

                        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'white', padding: '0.45rem 0.85rem', borderRadius: '12px', border: '1px solid #cbd5e1' }}>
                                <label style={{ fontSize: '0.85rem', fontWeight: '700', color: '#06283d' }}>
                                    📅 Periodo:
                                </label>
                                <select
                                    value={filtroMes}
                                    onChange={(e) => setFiltroMes(e.target.value)}
                                    style={{ border: 'none', fontFamily: 'inherit', fontWeight: '700', color: '#0284c7', background: 'transparent', cursor: 'pointer', outline: 'none' }}
                                >
                                    <option value="Todos">Todos los meses</option>
                                    {mesesDisponibles.map((m) => (
                                        <option key={m} value={m}>
                                            {formatearMes(m)}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <button className="btn-primario" onClick={() => irAReservar()}>
                                + Nuevo Alquiler en Playa
                            </button>
                        </div>
                    </div>

                    {/* Tarjetas KPI económicas y operativas filtradas por el mes seleccionado */}
                    <div className="kpi-grid">
                        <div className="kpi-card positivo">
                            <span>Ingresos ({filtroMes === 'Todos' ? 'Total' : formatearMes(filtroMes)})</span>
                            <strong>{ingresosTotales.toFixed(2)} €</strong>
                        </div>
                        <div className="kpi-card gasto">
                            <span>Gastos Zodiac ({filtroMes === 'Todos' ? 'Total' : formatearMes(filtroMes)})</span>
                            <strong>-{totalGastosZodiac.toFixed(2)} €</strong>
                        </div>
                        <div className="kpi-card">
                            <span>Beneficio Neto ({filtroMes === 'Todos' ? 'Total' : formatearMes(filtroMes)})</span>
                            <strong>{beneficioNeto.toFixed(2)} €</strong>
                        </div>
                        <div className="kpi-card">
                            <span>Salidas en el Periodo</span>
                            <strong>{ventasValidasMes} <small style={{ fontSize: '0.9rem', color: '#64748b' }}>({unidadesOperativas}/{pedaletas.length} activas)</small></strong>
                        </div>
                    </div>

                    {/* Pestañas del panel */}
                    <div className="filtros-bar" style={{ justifyContent: 'flex-start' }}>
                        <button
                            className={`filtro-pill ${tabPanel === 'reservas' ? 'activo' : ''}`}
                            onClick={() => setTabPanel('reservas')}
                        >
                            📋 Reservas y Salidas ({reservasDelMes.length})
                        </button>
                        <button
                            className={`filtro-pill ${tabPanel === 'flota' ? 'activo' : ''}`}
                            onClick={() => setTabPanel('flota')}
                        >
                            🚤 Flota y Mantenimiento ({unidadesOperativas}/{pedaletas.length})
                        </button>
                        <button
                            className={`filtro-pill ${tabPanel === 'zodiac' ? 'activo' : ''}`}
                            onClick={() => setTabPanel('zodiac')}
                        >
                            ⛽ Gastos Zodiac ({gastosDelMes.length})
                        </button>
                    </div>

                    {/* SUB-PESTAÑA A: GESTIÓN DE RESERVAS */}
                    {tabPanel === 'reservas' && (
                        <div>
                            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                                {['Todas', 'Pendiente', 'Confirmada', 'Completada', 'Cancelada'].map((est) => (
                                    <button
                                        key={est}
                                        className={`btn-mini ${filtroEstadoReserva === est ? 'info' : ''}`}
                                        style={{
                                            padding: '0.45rem 0.9rem',
                                            border: '1px solid #cbd5e1',
                                            background: filtroEstadoReserva === est ? '#06283d' : 'white',
                                            color: filtroEstadoReserva === est ? 'white' : '#0f172a'
                                        }}
                                        onClick={() => setFiltroEstadoReserva(est)}
                                    >
                                        {est}
                                    </button>
                                ))}
                            </div>

                            <div className="tabla-wrapper">
                                <table className="tabla-staff">
                                    <thead>
                                        <tr>
                                            <th>#</th>
                                            <th>Embarcación</th>
                                            <th>Cliente</th>
                                            <th>Horario</th>
                                            <th>Canal</th>
                                            <th>Importe</th>
                                            <th>Estado</th>
                                            <th>Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {reservasFiltradas.length === 0 ? (
                                            <tr>
                                                <td colSpan="8" style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                                                    No hay reservas registradas en este periodo o estado.
                                                </td>
                                            </tr>
                                        ) : (
                                            reservasFiltradas.map((r) => (
                                                <tr key={r.id}>
                                                    <td><strong>#{r.id}</strong></td>
                                                    <td><strong>{r.nombrePedaleta || `Pedaleta ${r.pedaletaId}`}</strong></td>
                                                    <td>
                                                        {r.nombreCliente}<br />
                                                        <small style={{ color: '#64748b' }}>{r.telefonoCliente}</small>
                                                    </td>
                                                    <td>
                                                        {r.fechaHoraInicio.replace('T', ' ').slice(0, 16)}<br />
                                                        <small style={{ color: '#64748b' }}>
                                                            hasta {r.fechaHoraFin.slice(11, 16)} ({r.duracionMinutos}m)
                                                        </small>
                                                    </td>
                                                    <td>{r.canal}</td>
                                                    <td><strong>{Number(r.precioTotal).toFixed(2)} €</strong></td>
                                                    <td>
                                                        <span className={`estado-tag ${r.estado}`}>{r.estado}</span>
                                                    </td>
                                                    <td>
                                                        <div className="acciones-fila">
                                                            {r.estado === 'Pendiente' && (
                                                                <button
                                                                    className="btn-mini info"
                                                                    onClick={() => cambiarEstadoReserva(r, 'Confirmada')}
                                                                >
                                                                    Confirmar
                                                                </button>
                                                            )}
                                                            {(r.estado === 'Pendiente' || r.estado === 'Confirmada') && (
                                                                <button
                                                                    className="btn-mini ok"
                                                                    onClick={() => cambiarEstadoReserva(r, 'Completada')}
                                                                >
                                                                    Completar
                                                                </button>
                                                            )}
                                                            {r.estado !== 'Cancelada' && (
                                                                <button
                                                                    className="btn-mini warn"
                                                                    onClick={() => cambiarEstadoReserva(r, 'Cancelada')}
                                                                >
                                                                    Cancelar
                                                                </button>
                                                            )}
                                                            <button
                                                                className="btn-mini del"
                                                                onClick={() => eliminarReserva(r.id)}
                                                                title="Eliminar registro"
                                                            >
                                                                🗑️
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* SUB-PESTAÑA B: GESTIÓN DE FLOTA Y MANTENIMIENTO */}
                    {tabPanel === 'flota' && (
                        <div className="tabla-wrapper">
                            <table className="tabla-staff">
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Embarcación</th>
                                        <th>Tipo</th>
                                        <th>Capacidad</th>
                                        <th>Tarifas</th>
                                        <th>Estado en Playa</th>
                                        <th>Control</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pedaletas.map((p) => (
                                        <tr key={p.id}>
                                            <td><strong>#{p.id}</strong></td>
                                            <td><strong>{p.nombre}</strong></td>
                                            <td>{p.tipo}</td>
                                            <td>{p.capacidad} personas</td>
                                            <td>30m: {calcularPrecio(p, 30)} € · 1h: {calcularPrecio(p, 60)} €</td>
                                            <td>
                                                <span className={`estado-tag ${p.activa ? 'Completada' : 'Cancelada'}`}>
                                                    {p.activa ? '● Operativa' : '● En mantenimiento'}
                                                </span>
                                            </td>
                                            <td>
                                                <button
                                                    className={`btn-mini ${p.activa ? 'warn' : 'ok'}`}
                                                    onClick={() => alternarEstadoPedaleta(p)}
                                                >
                                                    {p.activa ? '🔧 Pasar a mantenimiento' : '✅ Volver a activar'}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* SUB-PESTAÑA C: GASTOS DE LA ZODIAC */}
                    {tabPanel === 'zodiac' && (
                        <div className="zodiac-layout">
                            <div className="zodiac-form-card">
                                <div className="zodiac-banner-foto">
                                    ⛽ Control de Combustible · Zodiac
                                </div>
                                <h3 style={{ margin: '0 0 0.4rem 0', color: '#06283d' }}>Registrar Gasto Zodiac</h3>
                                <p style={{ margin: '0 0 1.25rem 0', fontSize: '0.88rem', color: '#475569' }}>
                                    Anota repostajes o mantenimiento de la embarcación de apoyo.
                                </p>

                                <form onSubmit={crearGastoZodiac} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                                    <div className="campo">
                                        <label>Concepto</label>
                                        <input
                                            type="text"
                                            value={zodiacConcepto}
                                            onChange={(e) => setZodiacConcepto(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <div className="campo">
                                        <label>Litros repostados</label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0.01"
                                            placeholder="Ej. 22.5"
                                            value={zodiacLitros}
                                            onChange={(e) => setZodiacLitros(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <div className="campo">
                                        <label>Precio por litro (€/L)</label>
                                        <input
                                            type="number"
                                            step="0.001"
                                            min="0.001"
                                            placeholder="Ej. 1.589"
                                            value={zodiacPrecioLitro}
                                            onChange={(e) => setZodiacPrecioLitro(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <div style={{
                                        padding: '0.75rem 1rem',
                                        background: '#f1f5f9',
                                        borderRadius: '10px',
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        fontWeight: '700',
                                        color: '#06283d'
                                    }}>
                                        <span>Total calculado:</span>
                                        <span style={{ color: '#dc2626', fontSize: '1.1rem' }}>
                                            {zodiacImporteCalculado.toFixed(2)} €
                                        </span>
                                    </div>

                                    <div className="campo">
                                        <label>Fecha (opcional, por defecto hoy)</label>
                                        <input
                                            type="datetime-local"
                                            value={zodiacFecha}
                                            onChange={(e) => setZodiacFecha(e.target.value)}
                                        />
                                    </div>

                                    <button type="submit" className="btn-primario" style={{ width: '100%' }}>
                                        + Guardar Gasto Zodiac
                                    </button>
                                </form>
                            </div>

                            <div className="tabla-wrapper">
                                <table className="tabla-staff">
                                    <thead>
                                        <tr>
                                            <th>Fecha</th>
                                            <th>Concepto</th>
                                            <th>Litros</th>
                                            <th>Importe</th>
                                            <th>Acción</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {gastosDelMes.length === 0 ? (
                                            <tr>
                                                <td colSpan="5" style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                                                    No hay gastos registrados de la Zodiac en este periodo.
                                                </td>
                                            </tr>
                                        ) : (
                                            gastosDelMes.map((g) => (
                                                <tr key={g.id}>
                                                    <td>{g.fecha.replace('T', ' ').slice(0, 16)}</td>
                                                    <td><strong>{g.concepto}</strong></td>
                                                    <td>{Number(g.litros).toFixed(2)} L</td>
                                                    <td><strong style={{ color: '#dc2626' }}>{Number(g.importeEuros).toFixed(2)} €</strong></td>
                                                    <td>
                                                        <button className="btn-mini del" onClick={() => eliminarGastoZodiac(g.id)}>
                                                            🗑️ Borrar
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </section>
            )}

            <footer className="footer">
                <strong>RUBAMAR ACTIVIDADES ACUÁTICAS</strong> · Playa de La Concha, Suances (Cantabria) ·
                <a
                    href="https://www.instagram.com/rubamarsuances"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer-link"
                >
                    Instagram @rubamarsuances
                </a>
            </footer>
        </div>
    )
}

export default App