using Notification.Application.Interfaces;
using Notification.Domain;

namespace Notification.Application.Services;

public class NotificationService
{
    private readonly IUserServiceClient _userServiceClient;
    private readonly IEmailSender _emailSender;
    private readonly INotificationLogRepository _logRepository;

    public NotificationService(
        IUserServiceClient userServiceClient,
        IEmailSender emailSender,
        INotificationLogRepository logRepository)
    {
        _userServiceClient = userServiceClient;
        _emailSender = emailSender;
        _logRepository = logRepository;
    }

    public async Task NotifyAsync(Guid recipientId, string eventType, string subject, string body, string? actionUrl = null, string? actionLabel = null)
    {
        var email = await _userServiceClient.GetEmailByUserIdAsync(recipientId);

        var log = new NotificationLog
        {
            Id = Guid.NewGuid(),
            RecipientId = recipientId,
            RecipientEmail = email ?? "unknown",
            EventType = eventType,
            Subject = subject,
            Body = body,
            SentAt = DateTime.UtcNow
        };

        if (email is null)
        {
            log.Success = false;
            log.ErrorMessage = "Could not resolve recipient email from Identity.Service.";
            await _logRepository.AddAsync(log);
            return;
        }

        try
        {
            await _emailSender.SendAsync(email, subject, body, actionUrl, actionLabel);
            log.Success = true;
        }
        catch (Exception ex)
        {
            log.Success = false;
            log.ErrorMessage = ex.Message;
        }

        await _logRepository.AddAsync(log);
    }
    
    public async Task LogEventAsync(string eventType, string subject, string body)
    {
        var log = new NotificationLog
        {
            Id = Guid.NewGuid(),
            RecipientId = Guid.Empty,
            RecipientEmail = "n/a (broadcast event)",
            EventType = eventType,
            Subject = subject,
            Body = body,
            Success = true,
            SentAt = DateTime.UtcNow
        };
        await _logRepository.AddAsync(log);
    }
}