namespace EventBus.Events;

public record PasswordResetRequested(
    Guid UserId,
    string Email,
    string ResetToken,
    DateTime RequestedAt
);
