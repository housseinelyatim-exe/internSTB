using Identity.Domain;

namespace Identity.Application.DTOs;

public class AuthResponse
{
    public string Token { get; set; }
    public string Email { get; set; }
    public Role Role { get; set; }
}