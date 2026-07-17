using Identity.Domain;

namespace Identity.Application.Interfaces;

public interface IUserRepository
{
    Task<User?> GetByEmailAsync(string email);
    Task<User?> GetByIdAsync(Guid id);
    Task<User?> GetByResetTokenHashAsync(string tokenHash);
    Task AddAsync(User user);
    Task UpdateAsync(User user);
}