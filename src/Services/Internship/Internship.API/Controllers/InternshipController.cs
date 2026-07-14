using System.Security.Claims;
using Internship.Application.DTOs;
using Internship.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Internship.API.Controllers;

[ApiController]
[Route("api/internships")]
public class InternshipController : ControllerBase
{
    private readonly InternshipService _service;

    public InternshipController(InternshipService service)
    {
        _service = service;
    }

    private Guid CurrentUserId =>
        Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<List<InternshipResponse>>> GetAll()
        => Ok(await _service.GetAllAsync());

    [HttpGet("{id}")]
    [AllowAnonymous]
    public async Task<ActionResult<InternshipResponse>> GetById(Guid id)
    {
        try
        {
            return Ok(await _service.GetByIdAsync(id));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    [HttpPost]
    [Authorize(Roles = "Department")]
    public async Task<ActionResult<InternshipResponse>> Create(CreateInternshipRequest request)
        => Ok(await _service.CreateAsync(request, CurrentUserId));

    [HttpPut("{id}")]
    [Authorize(Roles = "Department")]
    public async Task<ActionResult<InternshipResponse>> Update(Guid id, UpdateInternshipRequest request)
    {
        try
        {
            return Ok(await _service.UpdateAsync(id, request, CurrentUserId));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (UnauthorizedAccessException ex)
        {
            return Forbid();
        }
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Department")]
    public async Task<IActionResult> Delete(Guid id)
    {
        try
        {
            await _service.DeleteAsync(id, CurrentUserId);
            return NoContent();
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (UnauthorizedAccessException ex)
        {
            return Forbid();
        }
    }
}