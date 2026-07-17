using EventBus.Events;
using MassTransit;
using Microsoft.Extensions.Configuration;
using Notification.Application.Services;

namespace Notification.Application.Consumers;

public class PasswordResetRequestedConsumer : IConsumer<PasswordResetRequested>
{
    private readonly NotificationService _notificationService;
    private readonly IConfiguration _configuration;

    public PasswordResetRequestedConsumer(NotificationService notificationService, IConfiguration configuration)
    {
        _notificationService = notificationService;
        _configuration = configuration;
    }

    public async Task Consume(ConsumeContext<PasswordResetRequested> context)
    {
        var msg = context.Message;
        var frontendUrl = _configuration["Frontend:BaseUrl"] ?? "http://localhost:5173";
        var resetLink = $"{frontendUrl}/reset-password?token={Uri.EscapeDataString(msg.ResetToken)}";

        await _notificationService.NotifyAsync(
            msg.UserId,
            nameof(PasswordResetRequested),
            "Reset your InternSTB password",
            $"Click the link below to reset your password. This link expires in 30 minutes.\n\n{resetLink}");
    }
}
