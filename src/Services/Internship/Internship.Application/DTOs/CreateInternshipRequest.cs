using Internship.Application.DTOs;
using Internship.Application.Interfaces;
using Internship.Domain;

namespace Internship.Application.DTOs;

public class CreateInternshipRequest
{
    public string Title { get; set; }
    public string Description { get; set; }
    public List<string> RequiredSkills { get; set; } = new();
    public int Capacity { get; set; }
    public DateTime Deadline { get; set; }
}