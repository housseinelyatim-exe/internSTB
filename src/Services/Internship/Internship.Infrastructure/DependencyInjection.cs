using Internship.Application.Interfaces;
using Internship.Application.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Internship.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDbContext<InternshipDbContext>(options =>
            options.UseNpgsql(configuration.GetConnectionString("Internship")));
        services.AddScoped<IInternshipRepository, InternshipRepository>();
        services.AddScoped<InternshipService>();
        return services;
    }
}