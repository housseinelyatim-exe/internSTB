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
            "Votre profil InternSTB a été mis à jour",
            $"Votre profil a été mis à jour le {msg.UpdatedAt:g}. Compétences enregistrées : {string.Join(", ", msg.Skills)}.");
    }
}