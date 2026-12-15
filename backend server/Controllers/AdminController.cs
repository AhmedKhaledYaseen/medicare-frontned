using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MedicalApp.API.Data.Repositories;
using MedicalApp.API.Helpers;
using MedicalApp.API.Models.Enums;

namespace MedicalApp.API.Controllers
{
    /// <summary>
    /// Admin-only: list users, review and approve Doctor / ClinicAdmin accounts.
    /// </summary>
    [Authorize(Roles = "Admin")]
    public class AdminController : BaseApiController
    {
        private readonly IUnitOfWork _unitOfWork;

        public AdminController(IUnitOfWork unitOfWork)
        {
            _unitOfWork = unitOfWork;
        }

        /// <summary>
        /// List users. Filters: search (name, phone, email), role, approved. Paginated (page, pageSize).
        /// </summary>
        [HttpGet("users")]
        public async Task<IActionResult> GetUsers(
            [FromQuery] string? search, [FromQuery] UserRole? role, [FromQuery] bool? approved,
            [FromQuery] int page = 1, [FromQuery] int pageSize = 50)
        {
            page = Math.Max(1, page);
            pageSize = Math.Clamp(pageSize, 1, 100);

            var query = _unitOfWork.Users.Query().AsNoTracking();
            if (role.HasValue) query = query.Where(u => u.Role == role.Value);
            if (approved.HasValue) query = query.Where(u => u.IsApproved == approved.Value);
            if (!string.IsNullOrWhiteSpace(search))
            {
                var s = search.Trim();
                query = query.Where(u => u.FullName.Contains(s) || u.PhoneNumber.Contains(s) || (u.Email != null && u.Email.Contains(s)));
            }

            var total = await query.CountAsync();
            var items = await query.OrderByDescending(u => u.CreatedAt)
                .Skip((page - 1) * pageSize).Take(pageSize)
                .Select(u => new
                {
                    u.Id, name = u.FullName, phone = u.PhoneNumber, u.Email,
                    role = u.Role.ToString(), u.IsActive, u.IsApproved,
                    signUpDate = u.CreatedAt,
                    bookingsCount = u.Patient != null
                        ? _unitOfWork.Appointments.Query().Count(a => a.PatientId == u.Patient.Id)
                        : 0
                })
                .ToListAsync();

            Response.Headers["X-Total-Count"] = total.ToString();
            return Ok(ApiResponse<object>.Success(new { items, total, page, pageSize }));
        }

        [HttpPost("users/{id:int}/approve")]
        public async Task<IActionResult> Approve(int id)
        {
            var user = await _unitOfWork.Users.GetByIdAsync(id);
            if (user == null) return NotFound(ApiResponse.Failure("User not found", 404));
            user.IsApproved = true;
            await _unitOfWork.CompleteAsync();
            return Ok(ApiResponse.Success("Account approved"));
        }

        /// <summary>Reject: the account stays in the database but can never sign in.</summary>
        [HttpPost("users/{id:int}/reject")]
        public async Task<IActionResult> Reject(int id)
        {
            var user = await _unitOfWork.Users.GetByIdAsync(id);
            if (user == null) return NotFound(ApiResponse.Failure("User not found", 404));
            if (user.Role == UserRole.Admin) return BadRequest(ApiResponse.Failure("Admin accounts cannot be rejected", 400));
            user.IsApproved = false;
            user.IsActive = false;
            await _unitOfWork.CompleteAsync();
            return Ok(ApiResponse.Success("Account rejected"));
        }
    }
}
