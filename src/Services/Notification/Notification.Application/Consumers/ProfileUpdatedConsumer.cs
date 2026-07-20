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
        await _notificationService.LogEventAsync(
            nameof(ProfileUpdated),
            "Profil mis à jour",
            $"Le profil de l'intern {msg.InternId} a été mis à jour le {msg.UpdatedAt:g}. Compétences enregistrées : {string.Join(", ", msg.Skills)}.");
    }
}