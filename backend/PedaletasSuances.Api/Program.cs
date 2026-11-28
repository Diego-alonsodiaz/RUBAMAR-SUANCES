namespace PedaletasSuances.Api
{
    public class Program
    {
        public static void Main(string[] args)
        {
            var builder = WebApplication.CreateBuilder(args);

            builder.Services.AddControllers();

            // 1. Registrar política CORS para permitir conexiones desde el frontend
            builder.Services.AddCors(options =>
            {
                options.AddPolicy("PermitirFrontend", policy =>
                {
                    policy.AllowAnyOrigin()
                          .AllowAnyHeader()
                          .AllowAnyMethod();
                });
            });

            var app = builder.Build();

            app.UseHttpsRedirection();

            // 2. Activar el filtro CORS antes de Authorization y MapControllers
            app.UseCors("PermitirFrontend");

            app.UseAuthorization();
            app.MapControllers();

            app.Run();
        }
    }
}
