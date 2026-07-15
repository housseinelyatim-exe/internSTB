using Notification.Domain;

namespace Notification.Application.Interfaces;

public interface INotificationLogRepository
{
    Task AddAsync(NotificationLog log);
}