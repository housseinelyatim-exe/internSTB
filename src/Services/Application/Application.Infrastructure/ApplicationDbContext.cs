using Microsoft.EntityFrameworkCore;
using Application.Domain;

namespace Application.Infrastructure;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
    {
    }

    public DbSet<InternProfile> InternProfiles => Set<InternProfile>();
    public DbSet<InternshipApplication> Applications => Set<InternshipApplication>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.HasDefaultSchema("application");
    }
}