using Identity.Application.Interfaces;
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

    [HttpGet("{id}")]
    public async Task<ActionResult<UserSummaryResponse>> GetById(Guid id)
    {
        var user = await _repository.GetByIdAsync(id);
        if (user is null)
            return NotFound();

        return Ok(new UserSummaryResponse(user.Id, user.Email, user.Role.ToString()));
    }
}

public record UserSummaryResponse(Guid Id, string Email, string Role);