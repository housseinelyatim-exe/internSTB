namespace Notification.Application.Interfaces;

public interface IEmailSender
{
    Task SendAsync(string toEmail, string subject, string body, string? actionUrl = null, string? actionLabel = null);
}