namespace PedaletasSuances.Api.Models
{
    public class Reserva
    {
        public int Id { get; set; }
        public int PedaletaId { get; set; }
        public string? NombrePedaleta { get; set; } // Se rellena al hacer JOIN en los GET
        public string NombreCliente { get; set; } = string.Empty;
        public string TelefonoCliente { get; set; } = string.Empty;
        public DateTime FechaHoraInicio { get; set; }
        public DateTime FechaHoraFin { get; set; }
        public int DuracionMinutos { get; set; }
        public decimal PrecioTotal { get; set; }
        public string Canal { get; set; } = "Online";
        public string Estado { get; set; } = "Pendiente";
    }
}
