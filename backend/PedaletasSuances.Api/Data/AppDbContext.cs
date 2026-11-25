using Microsoft.EntityFrameworkCore;
using PedaletasSuances.Api.Models;
using System.Reflection.Emit;

namespace PedaletasSuances.Api.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {
        }

        public DbSet<Pedaleta> Pedaletas { get; set; }
        public DbSet<Reserva> Reservas { get; set; }
        public DbSet<GastoZodiac> GastosZodiac { get; set; }
        public DbSet<Usuario> Usuarios { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<Pedaleta>().HasData(
                new Pedaleta { Id = 1, Nombre = "Pedaleta 1", Tipo = "Normal", Capacidad = 4, Activa = true },
                new Pedaleta { Id = 2, Nombre = "Pedaleta 2", Tipo = "Normal", Capacidad = 4, Activa = true },
                new Pedaleta { Id = 3, Nombre = "Pedaleta 3", Tipo = "Normal", Capacidad = 4, Activa = true },
                new Pedaleta { Id = 4, Nombre = "Pedaleta 4", Tipo = "Normal", Capacidad = 4, Activa = true },
                new Pedaleta { Id = 5, Nombre = "Pedaleta 5", Tipo = "Normal", Capacidad = 4, Activa = true },
                new Pedaleta { Id = 6, Nombre = "Pedaleta 6", Tipo = "Normal", Capacidad = 4, Activa = true },
                new Pedaleta { Id = 7, Nombre = "Pedaleta 7", Tipo = "Normal", Capacidad = 4, Activa = true },
                new Pedaleta { Id = 8, Nombre = "Pedaleta Tobogán 1", Tipo = "Tobogan", Capacidad = 4, Activa = true },
                new Pedaleta { Id = 9, Nombre = "Pedaleta Tobogán 2", Tipo = "Tobogan", Capacidad = 4, Activa = true }
            );
        }
    }
}