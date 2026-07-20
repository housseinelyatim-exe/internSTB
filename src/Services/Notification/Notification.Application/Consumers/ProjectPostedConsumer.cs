using EventBus.Events;
using MassTransit;
using Notification.Application.Services;

namespace Notification.Application.Consumers;

public class ProjectPostedConsumer : IConsumer<ProjectPosted>
{
    private readonly NotificationService _notificationService;

    public ProjectPostedConsumer(NotificationService notificationService)
    {
        _notificationService = notificationService;
    }

    public async Task Consume(ConsumeContext<ProjectPosted> context)
    {
        var msg = context.Message;
        await _notificationService.LogEventAsync(
            nameof(ProjectPosted),
            $"Nouveau projet publié : {msg.Title}",
            $"Projet publié par le département {msg.DepartmentId} le {msg.PostedAt:g}. Compétences requises : {string.Join(", ", msg.RequiredSkills)}.");
    }
}