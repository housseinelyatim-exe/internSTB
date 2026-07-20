using System.Security.Claims;
using Application.Application.DTOs;
using Application.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Application.API.Controllers;

[ApiController]
[Route("api/profile")]
[Authorize]
public class ProfileController : ControllerBase
{
    private readonly InternProfileService _service;

    public ProfileController(InternProfileService service)
    {
        _service = service;
    }

    private Guid CurrentUserId =>
        Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet("me")]
    [Authorize(Roles = "Intern")]
    public async Task<ActionResult<ProfileResponse>> GetMine()
    {
        var profile = await _service.GetByInternIdAsync(CurrentUserId);
        return profile is null ? NotFound() : Ok(profile);
    }

    [HttpPut("me")]
    [Authorize(Roles = "Intern")]
    public async Task<ActionResult<ProfileResponse>> Upsert(UpdateProfileRequest request)
    {
        try
        {
            return Ok(await _service.UpsertAsync(request, CurrentUserId));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPut("me/cv")]
    [Authorize(Roles = "Intern")]
    [Consumes("multipart/form-data")]
    public async Task<ActionResult<ProfileResponse>> SetCv(IFormFile file)
    {
        if (file is null || file.Length == 0)
            return BadRequest(new { message = "No file provided." });

        try
        {
            using var stream = file.OpenReadStream();
            return Ok(await _service.SetCvAsync(CurrentUserId, stream, file.FileName, file.ContentType));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }
    [HttpPut("me/picture")]
    [Authorize(Roles = "Intern")]
    [Consumes("multipart/form-data")]
    public async Task<ActionResult<ProfileResponse>> SetPicture(IFormFile file)
    {
        if (file is null || file.Length == 0)
            return BadRequest(new { message = "No file provided." });

        try
        {
            using var stream = file.OpenReadStream();
            return Ok(await _service.SetProfilePictureAsync(CurrentUserId, stream, file.FileName));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }
    
    

    [HttpGet("{internId}")]
    [Authorize(Roles = "Department,Admin")]
    public async Task<ActionResult<ProfileResponse>> GetByInternId(Guid internId)
    {
        var profile = await _service.GetByInternIdAsync(internId);
        return profile is null ? NotFound() : Ok(profile);
    }
}