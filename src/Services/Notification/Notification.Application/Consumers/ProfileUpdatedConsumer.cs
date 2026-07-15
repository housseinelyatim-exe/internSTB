using EventBus.Events;
using MassTransit;
using Notification.Application.Services;


namespace Notification.Application.Consumers;

public class ProfileUpdatedConsumer : IConsumer<ProfileUpdated>
{
    private readonly NotificationService _notificationService;

    public ProfileUpdatedConsumer(NotificationService notificationService)
    {
        _notificationService = notificationService;
    }

    public async Task Consume(ConsumeContext<ProfileUpdated> context)
    {
        var msg = context.Message;
        await _notificationService.NotifyAsync(
            msg.InternId,
            nameof(ProfileUpdated),
            "Your InternSTB profile was updated",
            $"Your profile was updated on {msg.UpdatedAt:g}. Skills on file: {string.Join(", ", msg.Skills)}.");
    }
}