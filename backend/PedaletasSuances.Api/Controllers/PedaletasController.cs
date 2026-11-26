using Microsoft.AspNetCore.Mvc;
using Npgsql;
using PedaletasSuances.Api.Models;

namespace PedaletasSuances.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class PedaletasController : ControllerBase
    {
        private readonly string _connectionString;

        public PedaletasController(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("PostgresConnection")!;
        }

        [HttpGet]
        public async Task<ActionResult<List<Pedaleta>>> GetTodas()
        {
            var lista = new List<Pedaleta>();
            await using var conexion = new NpgsqlConnection(_connectionString);
            await conexion.OpenAsync();

            const string sql = "SELECT id, nombre, tipo, capacidad, activa FROM pedaletas ORDER BY id;";
            await using var cmd = new NpgsqlCommand(sql, conexion);
            await using var reader = await cmd.ExecuteReaderAsync();

            while (await reader.ReadAsync())
            {
                lista.Add(new Pedaleta
                {
                    Id = reader.GetInt32(0),
                    Nombre = reader.GetString(1),
                    Tipo = reader.GetString(2),
                    Capacidad = reader.GetInt32(3),
                    Activa = reader.GetBoolean(4)
                });
            }
            return Ok(lista);
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<Pedaleta>> GetPorId(int id)
        {
            await using var conexion = new NpgsqlConnection(_connectionString);
            await conexion.OpenAsync();

            const string sql = "SELECT id, nombre, tipo, capacidad, activa FROM pedaletas WHERE id = @id;";
            await using var cmd = new NpgsqlCommand(sql, conexion);
            cmd.Parameters.AddWithValue("id", id);

            await using var reader = await cmd.ExecuteReaderAsync();
            if (await reader.ReadAsync())
            {
                return Ok(new Pedaleta
                {
                    Id = reader.GetInt32(0),
                    Nombre = reader.GetString(1),
                    Tipo = reader.GetString(2),
                    Capacidad = reader.GetInt32(3),
                    Activa = reader.GetBoolean(4)
                });
            }
            return NotFound($"No existe la pedaleta con ID {id}");
        }

        [HttpPost]
        public async Task<ActionResult<Pedaleta>> Crear([FromBody] Pedaleta nueva)
        {
            await using var conexion = new NpgsqlConnection(_connectionString);
            await conexion.OpenAsync();

            const string sql = @"
                INSERT INTO pedaletas (nombre, tipo, capacidad, activa)
                VALUES (@nombre, @tipo, @capacidad, @activa)
                RETURNING id;";

            await using var cmd = new NpgsqlCommand(sql, conexion);
            cmd.Parameters.AddWithValue("nombre", nueva.Nombre);
            cmd.Parameters.AddWithValue("tipo", nueva.Tipo);
            cmd.Parameters.AddWithValue("capacidad", nueva.Capacidad);
            cmd.Parameters.AddWithValue("activa", nueva.Activa);

            nueva.Id = Convert.ToInt32(await cmd.ExecuteScalarAsync());
            return CreatedAtAction(nameof(GetPorId), new { id = nueva.Id }, nueva);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Actualizar(int id, [FromBody] Pedaleta datos)
        {
            await using var conexion = new NpgsqlConnection(_connectionString);
            await conexion.OpenAsync();

            const string sql = @"
                UPDATE pedaletas
                SET nombre = @nombre, tipo = @tipo, capacidad = @capacidad, activa = @activa
                WHERE id = @id;";

            await using var cmd = new NpgsqlCommand(sql, conexion);
            cmd.Parameters.AddWithValue("id", id);
            cmd.Parameters.AddWithValue("nombre", datos.Nombre);
            cmd.Parameters.AddWithValue("tipo", datos.Tipo);
            cmd.Parameters.AddWithValue("capacidad", datos.Capacidad);
            cmd.Parameters.AddWithValue("activa", datos.Activa);

            int filas = await cmd.ExecuteNonQueryAsync();
            if (filas == 0) return NotFound($"No existe la pedaleta con ID {id}");

            datos.Id = id;
            return Ok(datos);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Eliminar(int id)
        {
            await using var conexion = new NpgsqlConnection(_connectionString);
            await conexion.OpenAsync();

            const string sql = "DELETE FROM pedaletas WHERE id = @id;";
            await using var cmd = new NpgsqlCommand(sql, conexion);
            cmd.Parameters.AddWithValue("id", id);

            try
            {
                int filas = await cmd.ExecuteNonQueryAsync();
                if (filas == 0) return NotFound($"No existe la pedaleta con ID {id}");
                return NoContent(); // 204 No Content
            }
            catch (PostgresException ex) when (ex.SqlState == "23503")
            {
                return BadRequest("No se puede eliminar la pedaleta porque tiene reservas asociadas.");
            }
        }
    }
}