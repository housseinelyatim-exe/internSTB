namespace Notification.Domain;

public class NotificationLog
{
    public Guid Id { get; set; }
    public Guid RecipientId { get; set; }
    public string RecipientEmail { get; set; }
    public string EventType { get; set; }
    public string Subject { get; set; }
    public string Body { get; set; }
    public bool Success { get; set; }
    public string? ErrorMessage { get; set; }
    public DateTime SentAt { get; set; }
}