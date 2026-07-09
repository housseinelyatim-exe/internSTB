using Microsoft.EntityFrameworkCore;
using Internship.Domain;

namespace Internship.Infrastructure;

public class InternshipDbContext : DbContext
{
    public InternshipDbContext(DbContextOptions<InternshipDbContext> options) : base(options)
    {
    }

    public DbSet<InternshipProject> InternshipProjects => Set<InternshipProject>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.HasDefaultSchema("internship");
    }
}