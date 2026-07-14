using Application.Domain;

namespace Application.Application.Interfaces;

public interface IInternProfileRepository
{
    Task<InternProfile?> GetByInternIdAsync(Guid internId);
    Task AddAsync(InternProfile profile);
    Task UpdateAsync(InternProfile profile);
}