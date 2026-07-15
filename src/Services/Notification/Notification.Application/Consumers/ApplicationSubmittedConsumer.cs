using EventBus.Events;
using MassTransit;
using Notification.Application.Services;


namespace Notification.Application.Consumers;

public class ApplicationSubmittedConsumer : IConsumer<ApplicationSubmitted>
{
    private readonly NotificationService _notificationService;

    public ApplicationSubmittedConsumer(NotificationService notificationService)
    {
        _notificationService = notificationService;
    }

    public async Task Consume(ConsumeContext<ApplicationSubmitted> context)
    {
        var msg = context.Message;
        await _notificationService.NotifyAsync(
            msg.InternId,
            nameof(ApplicationSubmitted),
            "Application submitted",
            $"Your application (id {msg.ApplicationId}) for project {msg.ProjectId} was submitted on {msg.SubmittedAt:g}.");
    }
}