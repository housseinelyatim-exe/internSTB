using Application.Application.DTOs;
using Application.Application.Interfaces;
using Application.Domain;

namespace Application.Application.Services;

public class InternProfileService
{
    private readonly IInternProfileRepository _repository;

    public InternProfileService(IInternProfileRepository repository)
    {
        _repository = repository;
    }

    public async Task<ProfileResponse?> GetByInternIdAsync(Guid internId)
    {
        var profile = await _repository.GetByInternIdAsync(internId);
        return profile is null ? null : ToResponse(profile);
    }

    public async Task<ProfileResponse> UpsertAsync(UpdateProfileRequest request, Guid internId)
    {
        var profile = await _repository.GetByInternIdAsync(internId);

        if (profile is null)
        {
            profile = new InternProfile
            {
                Id = Guid.NewGuid(),
                InternId = internId,
                FullName = request.FullName,
                Skills = request.Skills,
                UpdatedAt = DateTime.UtcNow
            };
            await _repository.AddAsync(profile);
        }
        else
        {
            profile.FullName = request.FullName;
            profile.Skills = request.Skills;
            profile.UpdatedAt = DateTime.UtcNow;
            await _repository.UpdateAsync(profile);
        }

        return ToResponse(profile);
    }

    public async Task<ProfileResponse> SetCvAsync(Guid internId, string cvUrl, string cvFileName)
    {
        var profile = await _repository.GetByInternIdAsync(internId);
        if (profile is null)
            throw new KeyNotFoundException("Create a profile before uploading a CV.");

        profile.CvUrl = cvUrl;
        profile.CvFileName = cvFileName;
        profile.UpdatedAt = DateTime.UtcNow;
        await _repository.UpdateAsync(profile);

        return ToResponse(profile);
    }

    private static ProfileResponse ToResponse(InternProfile profile) => new()
    {
        Id = profile.Id,
        InternId = profile.InternId,
        FullName = profile.FullName,
        Skills = profile.Skills,
        CvUrl = profile.CvUrl,
        CvFileName = profile.CvFileName,
        UpdatedAt = profile.UpdatedAt
    };
}