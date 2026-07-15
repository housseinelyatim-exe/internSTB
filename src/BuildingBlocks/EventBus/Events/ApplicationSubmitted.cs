namespace EventBus.Events;

public record ApplicationSubmitted(
    Guid ApplicationId,
    Guid InternId,
    Guid ProjectId,
    DateTime SubmittedAt
);