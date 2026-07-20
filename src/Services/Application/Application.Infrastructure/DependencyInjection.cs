using Application.Application.Interfaces;
using Application.Application.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Application.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDbContext<ApplicationDbContext>(options =>
            options.UseNpgsql(configuration.GetConnectionString("Application")));
        services.AddScoped<IInternProfileRepository, InternProfileRepository>();
        services.AddScoped<IApplicationRepository, ApplicationRepository>();
        services.AddScoped<InternProfileService>();
        services.AddScoped<ApplicationService>();
        services.AddScoped<ICvStorageService, S3CvStorageService>();
		services.AddScoped<IProfilePictureStorageService, CloudinaryProfilePictureStorageService>();
        return services;
    }
}