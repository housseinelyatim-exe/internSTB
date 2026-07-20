using System.Security.Claims;
using Identity.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Identity.API.Controllers;

[ApiController]
[Route("api/users")]
public class UsersController : ControllerBase
{
    private readonly IUserRepository _repository;

    public UsersController(IUserRepository repository)
    {
        _repository = repository;
    }

    private Guid CurrentUserId =>
        Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet("{id}")]
    public async Task<ActionResult<UserSummaryResponse>> GetById(Guid id)
    {
        var user = await _repository.GetByIdAsync(id);
        if (user is null)
            return NotFound();

        return Ok(new UserSummaryResponse(user.Id, user.Email, user.Role.ToString(), user.IsActive));
    }

    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<List<UserSummaryResponse>>> GetAll()
    {
        var users = await _repository.GetAllAsync();
        return Ok(users.Select(u => new UserSummaryResponse(u.Id, u.Email, u.Role.ToString(), u.IsActive)));
    }

    [HttpPut("{id}/status")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<UserSummaryResponse>> SetStatus(Guid id, SetUserStatusRequest request)
    {
        if (id == CurrentUserId)
            return BadRequest(new { message = "You cannot suspend your own account." });

        var user = await _repository.GetByIdAsync(id);
        if (user is null)
            return NotFound();

        user.IsActive = request.IsActive;
        await _repository.UpdateAsync(user);

        return Ok(new UserSummaryResponse(user.Id, user.Email, user.Role.ToString(), user.IsActive));
    }
}

public record UserSummaryResponse(Guid Id, string Email, string Role, bool IsActive);

public record SetUserStatusRequest(bool IsActive);