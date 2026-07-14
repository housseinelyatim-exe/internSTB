using Application.Application.DTOs;
using Application.Application.Interfaces;
using Application.Domain;

namespace Application.Application.Services;

public class ApplicationService
{
    private readonly IApplicationRepository _repository;

    public ApplicationService(IApplicationRepository repository)
    {
        _repository = repository;
    }

    public async Task<ApplicationResponse> CreateAsync(CreateApplicationRequest request, Guid internId)
    {
        if (await _repository.ExistsAsync(internId, request.ProjectId))
            throw new InvalidOperationException("You have already applied to this project.");

        var application = new InternshipApplication
        {
            Id = Guid.NewGuid(),
            InternId = internId,
            ProjectId = request.ProjectId,
            Status = ApplicationStatus.Submitted,
            SubmittedAt = DateTime.UtcNow
        };

        await _repository.AddAsync(application);
        return ToResponse(application);
    }

    public async Task<List<ApplicationResponse>> GetMineAsync(Guid internId)
    {
        var applications = await _repository.GetByInternIdAsync(internId);
        return applications.Select(ToResponse).ToList();
    }

    public async Task<List<ApplicationResponse>> GetAllAsync()
    {
        var applications = await _repository.GetAllAsync();
        return applications.Select(ToResponse).ToList();
    }

    public async Task<ApplicationResponse> UpdateStatusAsync(Guid id, UpdateApplicationStatusRequest request)
    {
        var application = await _repository.GetByIdAsync(id);
        if (application is null)
            throw new KeyNotFoundException($"Application with ID {id} not found.");

        if (!IsValidTransition(application.Status, request.Status))
            throw new InvalidOperationException(
                $"Cannot move an application from {application.Status} to {request.Status}.");

        application.Status = request.Status;
        application.ReviewerNote = request.ReviewerNote;
        application.ReviewedAt = DateTime.UtcNow;

        await _repository.UpdateAsync(application);
        return ToResponse(application);
    }

    private static bool IsValidTransition(ApplicationStatus from, ApplicationStatus to) => (from, to) switch
    {
        (ApplicationStatus.Submitted, ApplicationStatus.Reviewed) => true,
        (ApplicationStatus.Reviewed, ApplicationStatus.Accepted) => true,
        (ApplicationStatus.Reviewed, ApplicationStatus.Rejected) => true,
        _ => false
    };

    private static ApplicationResponse ToResponse(InternshipApplication application) => new()
    {
        Id = application.Id,
        InternId = application.InternId,
        ProjectId = application.ProjectId,
        Status = application.Status,
        SubmittedAt = application.SubmittedAt,
        ReviewedAt = application.ReviewedAt,
        ReviewerNote = application.ReviewerNote
    };
}