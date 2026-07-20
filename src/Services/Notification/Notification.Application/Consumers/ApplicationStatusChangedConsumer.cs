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
            $"Le statut de votre candidature a changé : {StatusLabels.French(msg.NewStatus)}",
            $"Votre candidature est passée de « {StatusLabels.French(msg.OldStatus)} » à « {StatusLabels.French(msg.NewStatus)} »." +
            (string.IsNullOrEmpty(msg.ReviewerNote) ? "" : $"\n\nRetour du recruteur : {msg.ReviewerNote}"));
    }
}