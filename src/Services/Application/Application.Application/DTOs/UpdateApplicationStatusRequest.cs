using Application.Domain;

namespace Application.Application.DTOs;

public class UpdateApplicationStatusRequest
{
    public ApplicationStatus Status { get; set; }
    public string? ReviewerNote { get; set; }
}