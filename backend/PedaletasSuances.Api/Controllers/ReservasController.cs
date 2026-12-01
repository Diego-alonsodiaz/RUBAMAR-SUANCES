using Microsoft.AspNetCore.Mvc;
using Npgsql;
using PedaletasSuances.Api.Models;

namespace PedaletasSuances.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ReservasController : ControllerBase
    {
        private readonly string _connectionString;

        public ReservasController(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("PostgresConnection")!;
        }

        [HttpGet]
        public async Task<ActionResult<List<Reserva>>> GetTodas([FromQuery] string? estado = null)
        {
            var lista = new List<Reserva>();
            await using var conexion = new NpgsqlConnection(_connectionString);
            await conexion.OpenAsync();

            var sql = @"
                SELECT r.id, r.pedaleta_id, p.nombre, r.nombre_cliente, r.telefono_cliente,
                       r.fecha_hora_inicio, r.fecha_hora_fin, r.duracion_minutos,
                       r.precio_total, r.canal, r.estado
                FROM reservas r
                INNER JOIN pedaletas p ON r.pedaleta_id = p.id";

            if (!string.IsNullOrWhiteSpace(estado))
                sql += " WHERE r.estado = @estado";

            sql += " ORDER BY r.fecha_hora_inicio DESC;";

            await using var cmd = new NpgsqlCommand(sql, conexion);
            if (!string.IsNullOrWhiteSpace(estado))
                cmd.Parameters.AddWithValue("estado", estado);

            await using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                lista.Add(MapearReserva(reader));
            }
            return Ok(lista);
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<Reserva>> GetPorId(int id)
        {
            await using var conexion = new NpgsqlConnection(_connectionString);
            await conexion.OpenAsync();

            const string sql = @"
                SELECT r.id, r.pedaleta_id, p.nombre, r.nombre_cliente, r.telefono_cliente,
                       r.fecha_hora_inicio, r.fecha_hora_fin, r.duracion_minutos,
                       r.precio_total, r.canal, r.estado
                FROM reservas r
                INNER JOIN pedaletas p ON r.pedaleta_id = p.id
                WHERE r.id = @id;";

            await using var cmd = new NpgsqlCommand(sql, conexion);
            cmd.Parameters.AddWithValue("id", id);

            await using var reader = await cmd.ExecuteReaderAsync();
            if (await reader.ReadAsync())
                return Ok(MapearReserva(reader));

            return NotFound($"No existe ninguna reserva con ID {id}");
        }

        [HttpPost]
        public async Task<ActionResult<Reserva>> Crear([FromBody] Reserva nueva)
        {
            var inicio = DateTime.SpecifyKind(nueva.FechaHoraInicio, DateTimeKind.Unspecified);
            var fin = nueva.DuracionMinutos > 0
                ? inicio.AddMinutes(nueva.DuracionMinutos)
                : DateTime.SpecifyKind(nueva.FechaHoraFin, DateTimeKind.Unspecified);

            if (fin <= inicio)
                return BadRequest("La hora de fin debe ser posterior a la hora de inicio.");

            // Validar horario comercial de Rubamar (11:30 a 19:30)
            var apertura = new TimeSpan(11, 30, 0);
            var cierre = new TimeSpan(19, 30, 0);

            if (inicio.Date != fin.Date || inicio.TimeOfDay < apertura || fin.TimeOfDay > cierre)
                return BadRequest("El horario de alquiler en Playa de La Concha es de 11:30 a 19:30.");

            await using var conexion = new NpgsqlConnection(_connectionString);
            await conexion.OpenAsync();

            // 1. Comprobar que la pedaleta existe y está activa
            const string sqlPedaleta = "SELECT activa FROM pedaletas WHERE id = @pid;";
            await using (var cmdPed = new NpgsqlCommand(sqlPedaleta, conexion))
            {
                cmdPed.Parameters.AddWithValue("pid", nueva.PedaletaId);
                var activaObj = await cmdPed.ExecuteScalarAsync();
                if (activaObj == null)
                    return NotFound($"La pedaleta {nueva.PedaletaId} no existe.");
                if (!(bool)activaObj)
                    return BadRequest($"La pedaleta {nueva.PedaletaId} está fuera de servicio.");
            }

            // 2. Comprobar que no hay solapamiento horario con otra reserva no cancelada
            const string sqlSolape = @"
                SELECT COUNT(*) FROM reservas
                WHERE pedaleta_id = @pid
                  AND estado <> 'Cancelada'
                  AND fecha_hora_inicio < @fin
                  AND fecha_hora_fin > @inicio;";

            await using (var cmdSolape = new NpgsqlCommand(sqlSolape, conexion))
            {
                cmdSolape.Parameters.AddWithValue("pid", nueva.PedaletaId);
                cmdSolape.Parameters.AddWithValue("inicio", inicio);
                cmdSolape.Parameters.AddWithValue("fin", fin);

                long solapes = (long)(await cmdSolape.ExecuteScalarAsync() ?? 0L);
                if (solapes > 0)
                    return Conflict("Esa pedaleta ya está reservada en esa franja horaria.");
            }

            // 3. Insertar la reserva
            const string sqlInsert = @"
                INSERT INTO reservas (pedaleta_id, nombre_cliente, telefono_cliente, fecha_hora_inicio,
                                      fecha_hora_fin, duracion_minutos, precio_total, canal, estado)
                VALUES (@pid, @cliente, @telefono, @inicio, @fin, @duracion, @precio, @canal, @estado)
                RETURNING id;";

            await using var cmdInsert = new NpgsqlCommand(sqlInsert, conexion);
            cmdInsert.Parameters.AddWithValue("pid", nueva.PedaletaId);
            cmdInsert.Parameters.AddWithValue("cliente", nueva.NombreCliente);
            cmdInsert.Parameters.AddWithValue("telefono", nueva.TelefonoCliente);
            cmdInsert.Parameters.AddWithValue("inicio", inicio);
            cmdInsert.Parameters.AddWithValue("fin", fin);
            cmdInsert.Parameters.AddWithValue("duracion", nueva.DuracionMinutos);
            cmdInsert.Parameters.AddWithValue("precio", nueva.PrecioTotal);
            cmdInsert.Parameters.AddWithValue("canal", nueva.Canal);
            cmdInsert.Parameters.AddWithValue("estado", nueva.Estado);

            nueva.Id = Convert.ToInt32(await cmdInsert.ExecuteScalarAsync());
            nueva.FechaHoraInicio = inicio;
            nueva.FechaHoraFin = fin;

            return CreatedAtAction(nameof(GetPorId), new { id = nueva.Id }, nueva);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Actualizar(int id, [FromBody] Reserva datos)
        {
            var inicio = DateTime.SpecifyKind(datos.FechaHoraInicio, DateTimeKind.Unspecified);
            var fin = datos.DuracionMinutos > 0
                ? inicio.AddMinutes(datos.DuracionMinutos)
                : DateTime.SpecifyKind(datos.FechaHoraFin, DateTimeKind.Unspecified);

            await using var conexion = new NpgsqlConnection(_connectionString);
            await conexion.OpenAsync();

            const string sql = @"
                UPDATE reservas
                SET pedaleta_id = @pid, nombre_cliente = @cliente, telefono_cliente = @telefono,
                    fecha_hora_inicio = @inicio, fecha_hora_fin = @fin, duracion_minutos = @duracion,
                    precio_total = @precio, canal = @canal, estado = @estado
                WHERE id = @id;";

            await using var cmd = new NpgsqlCommand(sql, conexion);
            cmd.Parameters.AddWithValue("id", id);
            cmd.Parameters.AddWithValue("pid", datos.PedaletaId);
            cmd.Parameters.AddWithValue("cliente", datos.NombreCliente);
            cmd.Parameters.AddWithValue("telefono", datos.TelefonoCliente);
            cmd.Parameters.AddWithValue("inicio", inicio);
            cmd.Parameters.AddWithValue("fin", fin);
            cmd.Parameters.AddWithValue("duracion", datos.DuracionMinutos);
            cmd.Parameters.AddWithValue("precio", datos.PrecioTotal);
            cmd.Parameters.AddWithValue("canal", datos.Canal);
            cmd.Parameters.AddWithValue("estado", datos.Estado);

            int filas = await cmd.ExecuteNonQueryAsync();
            if (filas == 0) return NotFound($"No existe ninguna reserva con ID {id}");

            datos.Id = id;
            datos.FechaHoraInicio = inicio;
            datos.FechaHoraFin = fin;
            return Ok(datos);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Eliminar(int id)
        {
            await using var conexion = new NpgsqlConnection(_connectionString);
            await conexion.OpenAsync();

            const string sql = "DELETE FROM reservas WHERE id = @id;";
            await using var cmd = new NpgsqlCommand(sql, conexion);
            cmd.Parameters.AddWithValue("id", id);

            int filas = await cmd.ExecuteNonQueryAsync();
            if (filas == 0) return NotFound($"No existe ninguna reserva con ID {id}");

            return NoContent();
        }

        private static Reserva MapearReserva(NpgsqlDataReader reader) => new()
        {
            Id = reader.GetInt32(0),
            PedaletaId = reader.GetInt32(1),
            NombrePedaleta = reader.GetString(2),
            NombreCliente = reader.GetString(3),
            TelefonoCliente = reader.GetString(4),
            FechaHoraInicio = reader.GetDateTime(5),
            FechaHoraFin = reader.GetDateTime(6),
            DuracionMinutos = reader.GetInt32(7),
            PrecioTotal = reader.GetDecimal(8),
            Canal = reader.GetString(9),
            Estado = reader.GetString(10)
        };
    }
}