namespace PedaletasSuances.Api.Models
{
    public class Pedaleta
    {
        public int Id { get; set; }
        public string Nombre { get; set; } = string.Empty;
        public string Tipo { get; set; } = "Normal";
        public int Capacidad { get; set; } = 4;
        public bool Activa { get; set; } = true;
        public ICollection<Reserva> Reservas { get; set; } = new List<Reserva>();
    }
}