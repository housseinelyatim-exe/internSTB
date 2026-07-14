namespace Application.Application.DTOs;

public class UpdateProfileRequest
{
    public string FullName { get; set; }
    public List<string> Skills { get; set; } = new();
}