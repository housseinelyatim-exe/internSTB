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
            "Candidature envoyée",
            $"Votre candidature pour ce projet a bien été envoyée le {msg.SubmittedAt:g}. Vous serez notifié dès qu'un recruteur l'aura examinée.");
    }
}