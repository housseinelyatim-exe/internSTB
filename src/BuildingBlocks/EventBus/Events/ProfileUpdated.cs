namespace EventBus.Events;

public record ProfileUpdated(
    Guid InternId,
    List<string> Skills,
    DateTime UpdatedAt
);
