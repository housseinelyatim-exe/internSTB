using System.Security.Claims;
using Identity.Application.Interfaces;
using Identity.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Identity.API.Controllers;

[ApiController]
[Route("api/users")]
public class UsersController : ControllerBase
{
    private readonly IUserRepository _repository;
    private readonly IPasswordHasher _passwordHasher;

    public UsersController(IUserRepository repository, IPasswordHasher passwordHasher)
    {
        _repository = repository;
        _passwordHasher = passwordHasher;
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

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<UserSummaryResponse>> Create(CreateAccountRequest request)
    {
        var existing = await _repository.GetByEmailAsync(request.Email);
        if (existing is not null)
            return Conflict(new { message = "A user with this email already exists." });

        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = request.Email,
            PasswordHash = _passwordHasher.Hash(request.Password),
            Role = request.Role,
            CreatedAt = DateTime.UtcNow
        };
        await _repository.AddAsync(user);

        return Ok(new UserSummaryResponse(user.Id, user.Email, user.Role.ToString(), user.IsActive));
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

public record CreateAccountRequest(string Email, string Password, Role Role);