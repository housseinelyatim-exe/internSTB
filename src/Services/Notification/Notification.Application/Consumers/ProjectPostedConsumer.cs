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
            $"New project posted: {msg.Title}",
            $"Project {msg.ProjectId} posted by department {msg.DepartmentId} on {msg.PostedAt:g}. Required skills: {string.Join(", ", msg.RequiredSkills)}.");
    }
}