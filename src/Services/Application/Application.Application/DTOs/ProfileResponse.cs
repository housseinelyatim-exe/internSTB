namespace Application.Application.DTOs;

public class ProfileResponse
{
    public Guid Id { get; set; }
    public Guid InternId { get; set; }
    public string FullName { get; set; }
    public List<string> Skills { get; set; } = new();
    public string? CvUrl { get; set; }
    public string? CvFileName { get; set; }
    public DateTime UpdatedAt { get; set; }
}