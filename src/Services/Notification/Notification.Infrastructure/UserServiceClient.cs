using System.Net.Http.Json;
using Notification.Application.Interfaces;

namespace Notification.Infrastructure;

public class UserServiceClient : IUserServiceClient
{
    private readonly HttpClient _httpClient;

    public UserServiceClient(HttpClient httpClient)
    {
        _httpClient = httpClient;
    }

    public async Task<string?> GetEmailByUserIdAsync(Guid userId)
    {
        var response = await _httpClient.GetAsync($"/api/users/{userId}");
        if (!response.IsSuccessStatusCode)
            return null;

        var result = await response.Content.ReadFromJsonAsync<UserSummary>();
        return result?.Email;
    }

    private record UserSummary(Guid Id, string Email, string Role);
}