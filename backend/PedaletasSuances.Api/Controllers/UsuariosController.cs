using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using PedaletasSuances.Api.Models;

namespace PedaletasSuances.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class UsuariosController : ControllerBase
    {
        private readonly string _connectionString;

        public UsuariosController(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("PostgresConnection")!;
        }

        [HttpGet]
        public async Task<IActionResult> GetTodos()
        {
            var lista = new List<object>();
            await using var conexion = new NpgsqlConnection(_connectionString);
            await conexion.OpenAsync();

            const string sql = "SELECT id, username, rol FROM usuarios ORDER BY id;";
            await using var cmd = new NpgsqlCommand(sql, conexion);
            await using var reader = await cmd.ExecuteReaderAsync();

            while (await reader.ReadAsync())
            {
                lista.Add(new
                {
                    Id = reader.GetInt32(0),
                    Username = reader.GetString(1),
                    Rol = reader.GetString(2)
                });
            }
            return Ok(lista);
        }

        [HttpPost("registro")]
        public async Task<IActionResult> Registrar([FromBody] Usuario nuevo)
        {
            if (string.IsNullOrWhiteSpace(nuevo.Username) || string.IsNullOrWhiteSpace(nuevo.Password))
                return BadRequest("Usuario y contraseña obligatorios.");

            await using var conexion = new NpgsqlConnection(_connectionString);
            await conexion.OpenAsync();

            const string sql = @"
                INSERT INTO usuarios (username, password_hash, rol)
                VALUES (@user, @hash, @rol)
                RETURNING id;";

            await using var cmd = new NpgsqlCommand(sql, conexion);
            cmd.Parameters.AddWithValue("user", nuevo.Username.Trim());
            cmd.Parameters.AddWithValue("hash", HashearPassword(nuevo.Password));
            cmd.Parameters.AddWithValue("rol", nuevo.Rol);

            try
            {
                int id = Convert.ToInt32(await cmd.ExecuteScalarAsync());
                return Ok(new { Id = id, nuevo.Username, nuevo.Rol });
            }
            catch (PostgresException ex) when (ex.SqlState == "23505")
            {
                return Conflict($"El usuario '{nuevo.Username}' ya existe.");
            }
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] Usuario credenciales)
        {
            await using var conexion = new NpgsqlConnection(_connectionString);
            await conexion.OpenAsync();

            const string sql = "SELECT id, username, rol FROM usuarios WHERE username = @user AND password_hash = @hash;";
            await using var cmd = new NpgsqlCommand(sql, conexion);
            cmd.Parameters.AddWithValue("user", credenciales.Username.Trim());
            cmd.Parameters.AddWithValue("hash", HashearPassword(credenciales.Password));

            await using var reader = await cmd.ExecuteReaderAsync();
            if (await reader.ReadAsync())
            {
                return Ok(new
                {
                    Mensaje = "Login correcto",
                    Id = reader.GetInt32(0),
                    Username = reader.GetString(1),
                    Rol = reader.GetString(2)
                });
            }

            return Unauthorized("Usuario o contraseña incorrectos.");
        }

        private static string HashearPassword(string password)
        {
            var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(password));
            return Convert.ToHexString(bytes);
        }
    }
}