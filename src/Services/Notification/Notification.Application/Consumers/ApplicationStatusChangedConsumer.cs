using EventBus.Events;
using MassTransit;
using Notification.Application.Services;

namespace Notification.Application.Consumers;

public class ApplicationStatusChangedConsumer : IConsumer<ApplicationStatusChanged>
{
    private readonly NotificationService _notificationService;

    public ApplicationStatusChangedConsumer(NotificationService notificationService)
    {
        _notificationService = notificationService;
    }

    public async Task Consume(ConsumeContext<ApplicationStatusChanged> context)
    {
        var msg = context.Message;
        await _notificationService.NotifyAsync(
            msg.InternId,
            nameof(ApplicationStatusChanged),
            $"Your application status changed to {msg.NewStatus}",
            $"Your application (id {msg.ApplicationId}) moved from {msg.OldStatus} to {msg.NewStatus}." +
            (string.IsNullOrEmpty(msg.ReviewerNote) ? "" : $" Reviewer note: {msg.ReviewerNote}"));
    }
}