using Application.Application.Interfaces;
using Application.Domain;
using Microsoft.EntityFrameworkCore;

namespace Application.Infrastructure;

public class InternProfileRepository : IInternProfileRepository
{
    private readonly ApplicationDbContext _context;

    public InternProfileRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<InternProfile?> GetByInternIdAsync(Guid internId)
    {
        return await _context.InternProfiles.FirstOrDefaultAsync(p => p.InternId == internId);
    }

    public async Task AddAsync(InternProfile profile)
    {
        _context.InternProfiles.Add(profile);
        await _context.SaveChangesAsync();
    }

    public async Task UpdateAsync(InternProfile profile)
    {
        _context.InternProfiles.Update(profile);
        await _context.SaveChangesAsync();
    }
}