using Application.Domain;

namespace Application.Application.DTOs;

public class UpdateProfileRequest
{
    public string FullName { get; set; }
    public string? NationalIdNumber { get; set; }
    public string? PassportNumber { get; set; }
    public string School { get; set; }
    public EducationLevel EducationLevel { get; set; }
    public List<string> Skills { get; set; } = new();
    public Gender Gender { get; set; }
}