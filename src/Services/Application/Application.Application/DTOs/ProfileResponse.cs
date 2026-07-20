using Application.Domain;

namespace Application.Application.DTOs;

public class ProfileResponse
{
    public Guid Id { get; set; }
    public Guid InternId { get; set; }
    public string FullName { get; set; }
    public string? NationalIdNumber { get; set; }
    public string? PassportNumber { get; set; }
    public string School { get; set; }
    public EducationLevel EducationLevel { get; set; }
    public List<string> Skills { get; set; } = new();
    public string? CvUrl { get; set; }
    public string? CvFileName { get; set; }
    public DateTime UpdatedAt { get; set; }
    public Gender? Gender { get; set; }
    public string? ProfilePictureUrl { get; set; }
}