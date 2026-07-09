using Internship.Application.DTOs;
using Internship.Application.Interfaces;
using Internship.Domain;

namespace Internship.Application.DTOs;

public class InternshipResponse
{
    public Guid Id { get; set; }
    public Guid DepartmentId { get; set; }
    public string Title { get; set; }
    public string Description { get; set; }
    public List<string> RequiredSkills { get; set; } = new();
    public int Capacity { get; set; }
    public DateTime Deadline { get; set; }
    public ProjectStatus Status { get; set; }
    public DateTime CreatedAt { get; set; }
}