namespace EventBus.Events;

public record ProjectPosted(
    Guid ProjectId,
    Guid DepartmentId,
    string Title,
    List<string> RequiredSkills,
    DateTime PostedAt
);