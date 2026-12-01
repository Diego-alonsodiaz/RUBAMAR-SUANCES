using Microsoft.AspNetCore.Mvc;
using Npgsql;
using PedaletasSuances.Api.Models;

namespace PedaletasSuances.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class GastosZodiacController : ControllerBase
    {
        private readonly string _connectionString;

        public GastosZodiacController(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("PostgresConnection")!;
        }

        [HttpGet]
        public async Task<ActionResult<List<GastoZodiac>>> GetTodos()
        {
            var lista = new List<GastoZodiac>();
            await using var conexion = new NpgsqlConnection(_connectionString);
            await conexion.OpenAsync();

            const string sql = "SELECT id, fecha, litros, importe_euros, concepto FROM gastos_zodiac ORDER BY fecha DESC;";
            await using var cmd = new NpgsqlCommand(sql, conexion);
            await using var reader = await cmd.ExecuteReaderAsync();

            while (await reader.ReadAsync())
            {
                lista.Add(new GastoZodiac
                {
                    Id = reader.GetInt32(0),
                    Fecha = reader.GetDateTime(1),
                    Litros = reader.GetDecimal(2),
                    ImporteEuros = reader.GetDecimal(3),
                    Concepto = reader.GetString(4)
                });
            }
            return Ok(lista);
        }

        [HttpPost]
        public async Task<ActionResult<GastoZodiac>> Crear([FromBody] GastoZodiac nuevo)
        {
            var fecha = nuevo.Fecha == default
                ? DateTime.SpecifyKind(DateTime.Now, DateTimeKind.Unspecified)
                : DateTime.SpecifyKind(nuevo.Fecha, DateTimeKind.Unspecified);

            await using var conexion = new NpgsqlConnection(_connectionString);
            await conexion.OpenAsync();

            const string sql = @"
                INSERT INTO gastos_zodiac (fecha, litros, importe_euros, concepto)
                VALUES (@fecha, @litros, @importe, @concepto)
                RETURNING id;";

            await using var cmd = new NpgsqlCommand(sql, conexion);
            cmd.Parameters.AddWithValue("fecha", fecha);
            cmd.Parameters.AddWithValue("litros", nuevo.Litros);
            cmd.Parameters.AddWithValue("importe", nuevo.ImporteEuros);
            cmd.Parameters.AddWithValue("concepto", nuevo.Concepto);

            nuevo.Id = Convert.ToInt32(await cmd.ExecuteScalarAsync());
            nuevo.Fecha = fecha;
            return Ok(nuevo);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Actualizar(int id, [FromBody] GastoZodiac datos)
        {
            var fecha = datos.Fecha == default
                ? DateTime.SpecifyKind(DateTime.Now, DateTimeKind.Unspecified)
                : DateTime.SpecifyKind(datos.Fecha, DateTimeKind.Unspecified);

            await using var conexion = new NpgsqlConnection(_connectionString);
            await conexion.OpenAsync();

            const string sql = @"
                UPDATE gastos_zodiac
                SET fecha = @fecha, litros = @litros, importe_euros = @importe, concepto = @concepto
                WHERE id = @id;";

            await using var cmd = new NpgsqlCommand(sql, conexion);
            cmd.Parameters.AddWithValue("id", id);
            cmd.Parameters.AddWithValue("fecha", fecha);
            cmd.Parameters.AddWithValue("litros", datos.Litros);
            cmd.Parameters.AddWithValue("importe", datos.ImporteEuros);
            cmd.Parameters.AddWithValue("concepto", datos.Concepto);

            int filas = await cmd.ExecuteNonQueryAsync();
            if (filas == 0) return NotFound($"No existe el gasto con ID {id}");

            datos.Id = id;
            datos.Fecha = fecha;
            return Ok(datos);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Eliminar(int id)
        {
            await using var conexion = new NpgsqlConnection(_connectionString);
            await conexion.OpenAsync();

            const string sql = "DELETE FROM gastos_zodiac WHERE id = @id;";
            await using var cmd = new NpgsqlCommand(sql, conexion);
            cmd.Parameters.AddWithValue("id", id);

            int filas = await cmd.ExecuteNonQueryAsync();
            if (filas == 0) return NotFound($"No existe el gasto con ID {id}");

            return NoContent();
        }
    }
}