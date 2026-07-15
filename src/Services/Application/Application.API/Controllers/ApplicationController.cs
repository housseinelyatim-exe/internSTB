using System.Security.Claims;
using Application.Application.DTOs;
using Application.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Application.API.Controllers;

[ApiController]
[Route("api/applications")]
[Authorize]
public class ApplicationController : ControllerBase
{
    private readonly ApplicationService _service;

    public ApplicationController(ApplicationService service)
    {
        _service = service;
    }

    private Guid CurrentUserId =>
        Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpPost]
    [Authorize(Roles = "Intern")]
    public async Task<ActionResult<ApplicationResponse>> Create(CreateApplicationRequest request)
    {
        try
        {
            return Ok(await _service.CreateAsync(request, CurrentUserId));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("mine")]
    [Authorize(Roles = "Intern")]
    public async Task<ActionResult<List<ApplicationResponse>>> GetMine()
        => Ok(await _service.GetMineAsync(CurrentUserId));

    [HttpGet]
    [Authorize(Roles = "Department,Admin")]
    public async Task<ActionResult<List<ApplicationResponse>>> GetAll()
        => Ok(await _service.GetAllAsync());

    [HttpPut("{id}/status")]
    [Authorize(Roles = "Department,Admin")]
    public async Task<ActionResult<ApplicationResponse>> UpdateStatus(Guid id, UpdateApplicationStatusRequest request)
    {
        try
        {
            return Ok(await _service.UpdateStatusAsync(id, request));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}