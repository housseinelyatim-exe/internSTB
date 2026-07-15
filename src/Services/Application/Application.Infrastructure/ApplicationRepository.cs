using Application.Application.Interfaces;
using Application.Domain;
using Microsoft.EntityFrameworkCore;

namespace Application.Infrastructure;

public class ApplicationRepository : IApplicationRepository
{
    private readonly ApplicationDbContext _context;

    public ApplicationRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<InternshipApplication?> GetByIdAsync(Guid id)
    {
        return await _context.Applications.FirstOrDefaultAsync(a => a.Id == id);
    }

    public async Task<List<InternshipApplication>> GetByInternIdAsync(Guid internId)
    {
        return await _context.Applications.Where(a => a.InternId == internId).ToListAsync();
    }

    public async Task<List<InternshipApplication>> GetAllAsync()
    {
        return await _context.Applications.ToListAsync();
    }

    public async Task<bool> ExistsAsync(Guid internId, Guid projectId)
    {
        return await _context.Applications.AnyAsync(a => a.InternId == internId && a.ProjectId == projectId);
    }

    public async Task AddAsync(InternshipApplication application)
    {
        _context.Applications.Add(application);
        await _context.SaveChangesAsync();
    }

    public async Task UpdateAsync(InternshipApplication application)
    {
        _context.Applications.Update(application);
        await _context.SaveChangesAsync();
    }
}