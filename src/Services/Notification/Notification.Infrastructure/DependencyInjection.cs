using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Notification.Application.Interfaces;
using Notification.Application.Services;

namespace Notification.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDbContext<NotificationDbContext>(options =>
            options.UseNpgsql(configuration.GetConnectionString("Notification")));

        services.AddScoped<INotificationLogRepository, NotificationLogRepository>();
        services.AddScoped<IEmailSender, SendGridEmailSender>();
        services.AddScoped<NotificationService>();

        services.AddHttpClient<IUserServiceClient, UserServiceClient>(client =>
        {
            client.BaseAddress = new Uri(configuration["Services:IdentityUrl"]!);
        });

        return services;
    }
}