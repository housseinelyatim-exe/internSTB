namespace Application.Domain;

public class InternshipApplication
{
    public Guid Id { get; set; }
    public Guid InternId { get; set; }
    public Guid ProjectId { get; set; }
    public ApplicationStatus Status { get; set; } = ApplicationStatus.Submitted;
    public DateTime SubmittedAt { get; set; }
    public DateTime? ReviewedAt { get; set; }
    public string? ReviewerNote { get; set; }
}