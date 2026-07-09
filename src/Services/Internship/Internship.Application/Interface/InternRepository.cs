using Internship.Domain;

namespace Internship.Application.Interfaces;

public interface IInternshipRepository
{
    Task<InternshipProject?> GetByIdAsync(Guid id);
    Task<List<InternshipProject>> GetAllAsync();
    Task AddAsync(InternshipProject project);
    Task UpdateAsync(InternshipProject project);
    Task DeleteAsync(InternshipProject project);
}