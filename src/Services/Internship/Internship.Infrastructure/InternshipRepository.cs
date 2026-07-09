using Internship.Application.Interfaces;
using Internship.Domain;
using Microsoft.EntityFrameworkCore;

namespace Internship.Infrastructure;

public class InternshipRepository : IInternshipRepository
{
    private readonly InternshipDbContext _context;

    public InternshipRepository(InternshipDbContext context)
    {
        _context = context;
    }

    public async Task<InternshipProject?> GetByIdAsync(Guid id)
    {
        return await _context.InternshipProjects.FirstOrDefaultAsync(p => p.Id == id);
    }

    public async Task<List<InternshipProject>> GetAllAsync()
    {
        return await _context.InternshipProjects.ToListAsync();
    }

    public async Task AddAsync(InternshipProject project)
    {
        _context.InternshipProjects.Add(project);
        await _context.SaveChangesAsync();
    }

    public async Task UpdateAsync(InternshipProject project)
    {
        _context.InternshipProjects.Update(project);
        await _context.SaveChangesAsync();
    }

    public async Task DeleteAsync(InternshipProject project)
    {
        _context.InternshipProjects.Remove(project);
        await _context.SaveChangesAsync();
    }
}