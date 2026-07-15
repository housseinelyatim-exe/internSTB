namespace EventBus.Events;

public record ApplicationStatusChanged(
    Guid ApplicationId,
    Guid InternId,
    Guid ProjectId,
    string OldStatus,
    string NewStatus,
    string? ReviewerNote,
    DateTime ChangedAt
);