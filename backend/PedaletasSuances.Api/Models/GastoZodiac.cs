namespace PedaletasSuances.Api.Models
{
    public class GastoZodiac
    {
        public int Id { get; set; }
        public DateTime Fecha { get; set; }
        public decimal Litros { get; set; }
        public decimal ImporteEuros { get; set; }
        public string Concepto { get; set; } = string.Empty;
    }
}