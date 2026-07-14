using Application.Domain;

namespace Application.Application.Interfaces;

public interface IApplicationRepository
{
    Task<InternshipApplication?> GetByIdAsync(Guid id);
    Task<List<InternshipApplication>> GetByInternIdAsync(Guid internId);
    Task<List<InternshipApplication>> GetAllAsync();
    Task<bool> ExistsAsync(Guid internId, Guid projectId);
    Task AddAsync(InternshipApplication application);
    Task UpdateAsync(InternshipApplication application);
}