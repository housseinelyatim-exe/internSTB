using Internship.Application.DTOs;
using Internship.Application.Interfaces;
using Internship.Domain;
using EventBus.Events;
using MassTransit;

namespace Internship.Application.Services;

public class InternshipService
{
    private readonly IInternshipRepository _repository;
	private readonly IPublishEndpoint _publishEndpoint;

	public InternshipService(IInternshipRepository repository, IPublishEndpoint publishEndpoint)
	{
    	_repository = repository;
    	_publishEndpoint = publishEndpoint;
	}


    public async Task<InternshipResponse> CreateAsync(CreateInternshipRequest request, Guid departmentId)
    {
        var project = new InternshipProject
        {
            Id = Guid.NewGuid(),
            DepartmentId = departmentId,
            Title = request.Title,
            Description = request.Description,
            RequiredSkills = request.RequiredSkills,
            Capacity = request.Capacity,
            Deadline = DateTime.SpecifyKind(request.Deadline, DateTimeKind.Utc),
            Status = ProjectStatus.Open,
            CreatedAt = DateTime.UtcNow
        };
        
        await _repository.AddAsync(project);
		await _publishEndpoint.Publish(new ProjectPosted(project.Id, project.DepartmentId, project.Title, project.RequiredSkills, project.CreatedAt));
        return ToResponse(project);
    }
    
    public async Task<List<InternshipResponse>> GetAllAsync()
    {
        var projects = await _repository.GetAllAsync();
        return projects.Select(ToResponse).ToList();
    }
    
    public async Task<InternshipResponse?> GetByIdAsync(Guid id)
    {
        var project = await _repository.GetByIdAsync(id);
        if (project is null)
            throw new KeyNotFoundException($"Internship project with ID {id} not found.");
        return ToResponse(project);
    }
    
    public async Task<InternshipResponse> UpdateAsync(Guid id, UpdateInternshipRequest request, Guid departmentId)
    {
       var project = await _repository.GetByIdAsync(id);
        if (project is null)
            throw new KeyNotFoundException($"Internship project with ID {id} not found.");
        
        if (project.DepartmentId != departmentId)
            throw new UnauthorizedAccessException("You are not authorized to update this internship project.");
        
        project.Title = request.Title;
        project.Description = request.Description;
        project.RequiredSkills = request.RequiredSkills;
        project.Capacity = request.Capacity;
        project.Deadline = DateTime.SpecifyKind(request.Deadline, DateTimeKind.Utc);

        await _repository.UpdateAsync(project);
        
        return ToResponse(project);
    }

    public async Task DeleteAsync(Guid id, Guid departmentId)
    {
        var project = await _repository.GetByIdAsync(id);
        if (project is null)
            throw new KeyNotFoundException($"Internship project with ID {id} not found.");
        
        if (project.DepartmentId != departmentId)
            throw new UnauthorizedAccessException("You are not authorized to delete this internship project.");
        
        await _repository.DeleteAsync(project);
    }

    private static InternshipResponse ToResponse(InternshipProject project) => new()
    {
        Id = project.Id,
        DepartmentId = project.DepartmentId,
        Title = project.Title,
        Description = project.Description,
        RequiredSkills = project.RequiredSkills,
        Capacity = project.Capacity,
        Deadline = project.Deadline,
        Status = project.Status,
        CreatedAt = project.CreatedAt
    };
}