namespace Notification.Application.Interfaces;

public interface IUserServiceClient
{
    Task<string?> GetEmailByUserIdAsync(Guid userId);
}