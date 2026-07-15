using System.Security.Claims;
using Application.Application.DTOs;
using Application.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Application.API.Controllers;

[ApiController]
[Route("api/profile")]
[Authorize(Roles = "Intern")]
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
    public async Task<ActionResult<ProfileResponse>> GetMine()
    {
        var profile = await _service.GetByInternIdAsync(CurrentUserId);
        return profile is null ? NotFound() : Ok(profile);
    }

    [HttpPut("me")]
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
    public async Task<ActionResult<ProfileResponse>> SetCv([FromBody] SetCvRequest request)
    {
        try
        {
            return Ok(await _service.SetCvAsync(CurrentUserId, request.CvUrl, request.CvFileName));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }
}

public class SetCvRequest
{
    public string CvUrl { get; set; }
    public string CvFileName { get; set; }
}