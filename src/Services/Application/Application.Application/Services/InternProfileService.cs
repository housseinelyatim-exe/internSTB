using EventBus.Events;
using MassTransit;
using Application.Application.DTOs;
using Application.Application.Interfaces;
using Application.Domain;

namespace Application.Application.Services;

public class InternProfileService
{
    private readonly IInternProfileRepository _repository;
    private readonly IPublishEndpoint _publishEndpoint;

    public InternProfileService(IInternProfileRepository repository, IPublishEndpoint publishEndpoint)
    {
        _repository = repository;
        _publishEndpoint = publishEndpoint;
    }

    public async Task<ProfileResponse?> GetByInternIdAsync(Guid internId)
    {
        var profile = await _repository.GetByInternIdAsync(internId);
        return profile is null ? null : ToResponse(profile);
    }

    public async Task<ProfileResponse> UpsertAsync(UpdateProfileRequest request, Guid internId)
    {
        var hasNationalId = !string.IsNullOrWhiteSpace(request.NationalIdNumber);
        var hasPassport = !string.IsNullOrWhiteSpace(request.PassportNumber);

        if (hasNationalId == hasPassport)
            throw new InvalidOperationException(
                "Provide exactly one of NationalIdNumber (local students) or PassportNumber (international students).");

        var profile = await _repository.GetByInternIdAsync(internId);

        if (profile is null)
        {
            profile = new InternProfile
            {
                Id = Guid.NewGuid(),
                InternId = internId,
                FullName = request.FullName,
                NationalIdNumber = request.NationalIdNumber,
                PassportNumber = request.PassportNumber,
                School = request.School,
                EducationLevel = request.EducationLevel,
                Skills = request.Skills,
                UpdatedAt = DateTime.UtcNow
            };
            await _repository.AddAsync(profile);
        }
        else
        {
            profile.FullName = request.FullName;
            profile.NationalIdNumber = request.NationalIdNumber;
            profile.PassportNumber = request.PassportNumber;
            profile.School = request.School;
            profile.EducationLevel = request.EducationLevel;
            profile.Skills = request.Skills;
            profile.UpdatedAt = DateTime.UtcNow;
            await _repository.UpdateAsync(profile);
        }
		await _publishEndpoint.Publish(new ProfileUpdated(profile.InternId, profile.Skills, profile.UpdatedAt));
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
        NationalIdNumber = profile.NationalIdNumber,
        PassportNumber = profile.PassportNumber,
        School = profile.School,
        EducationLevel = profile.EducationLevel,
        Skills = profile.Skills,
        CvUrl = profile.CvUrl,
        CvFileName = profile.CvFileName,
        UpdatedAt = profile.UpdatedAt
    };
}

