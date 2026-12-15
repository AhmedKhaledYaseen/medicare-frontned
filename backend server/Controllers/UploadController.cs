using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace MedicalApp.API.Controllers
{
    /// <summary>
    /// Handles file uploads (license images, profile images).
    /// Licenses are private: stored outside wwwroot and only readable by an Admin.
    /// Profile images are public, authenticated uploads under wwwroot/uploads/profiles.
    /// </summary>
    [Authorize]
    public class UploadController : BaseApiController
    {
        private readonly IWebHostEnvironment _env;

        public UploadController(IWebHostEnvironment env)
        {
            _env = env;
        }

        private string PrivateLicenseDir => Path.Combine(_env.ContentRootPath, "private-uploads", "licenses");

        /// <summary>
        /// Detects the real file type from its first bytes. The file name and the
        /// Content-Type header sent by the client are ignored.
        /// </summary>
        internal static string? DetectExtension(byte[] header, bool allowPdf)
        {
            if (header.Length >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF) return ".jpg";
            if (header.Length >= 8 && header[0] == 0x89 && header[1] == 0x50 && header[2] == 0x4E && header[3] == 0x47
                && header[4] == 0x0D && header[5] == 0x0A && header[6] == 0x1A && header[7] == 0x0A) return ".png";
            if (allowPdf && header.Length >= 5 && header[0] == 0x25 && header[1] == 0x50 && header[2] == 0x44
                && header[3] == 0x46 && header[4] == 0x2D) return ".pdf";
            return null;
        }

        private static async Task<byte[]> ReadHeaderAsync(IFormFile file)
        {
            var buffer = new byte[8];
            using var stream = file.OpenReadStream();
            var read = await stream.ReadAsync(buffer, 0, buffer.Length);
            return buffer.Take(read).ToArray();
        }

        /// <summary>
        /// Upload a license image or PDF for Doctor or Clinic registration.
        /// This stays open to anonymous callers because the file must exist before the
        /// account does (the registration request carries the returned url). It is
        /// limited by a strict per-IP rate limit, a real content check and a 5 MB cap.
        /// The file is stored privately and can only be opened by an Admin.
        /// </summary>
        [HttpPost("license")]
        [AllowAnonymous]
        [EnableRateLimiting("UploadRateLimit")]
        [RequestSizeLimit(6 * 1024 * 1024)]
        public async Task<IActionResult> UploadLicense(IFormFile file)
        {
            if (file == null || file.Length == 0)
                return BadRequest(new { isSuccess = false, message = "File is required" });

            if (file.Length > 5 * 1024 * 1024)
                return BadRequest(new { isSuccess = false, message = "File size must not exceed 5 MB" });

            var extension = DetectExtension(await ReadHeaderAsync(file), allowPdf: true);
            if (extension == null)
                return BadRequest(new { isSuccess = false, message = "Unsupported file type. Supported types: jpg, png, pdf" });

            Directory.CreateDirectory(PrivateLicenseDir);
            var fileName = $"{Guid.NewGuid()}{extension}";
            using (var stream = new FileStream(Path.Combine(PrivateLicenseDir, fileName), FileMode.CreateNew))
            {
                await file.CopyToAsync(stream);
            }

            var fileUrl = $"{Request.Scheme}://{Request.Host}/api/upload/license/{fileName}";
            return Ok(new { isSuccess = true, message = "File uploaded successfully", data = new { url = fileUrl } });
        }

        /// <summary>
        /// Download a stored license (Admin only).
        /// </summary>
        [HttpGet("license/{fileName}")]
        [Authorize(Roles = "Admin")]
        public IActionResult GetLicense(string fileName)
        {
            // Only plain generated names: no path separators or traversal.
            if (fileName != Path.GetFileName(fileName) || !Guid.TryParse(Path.GetFileNameWithoutExtension(fileName), out _))
                return NotFound();

            var path = Path.Combine(PrivateLicenseDir, fileName);
            if (!System.IO.File.Exists(path))
                return NotFound();

            var contentType = Path.GetExtension(fileName).ToLowerInvariant() switch
            {
                ".png" => "image/png",
                ".pdf" => "application/pdf",
                _ => "image/jpeg"
            };
            Response.Headers["X-Content-Type-Options"] = "nosniff";
            return PhysicalFile(path, contentType);
        }

        [HttpPost("profile-image")]
        [EnableRateLimiting("UploadRateLimit")]
        [RequestSizeLimit(4 * 1024 * 1024)]
        public async Task<IActionResult> UploadProfileImage(IFormFile file)
        {
            if (file == null || file.Length == 0)
                return BadRequest(new { isSuccess = false, message = "File is required" });

            if (file.Length > 3 * 1024 * 1024)
                return BadRequest(new { isSuccess = false, message = "File size must not exceed 3 MB" });

            var extension = DetectExtension(await ReadHeaderAsync(file), allowPdf: false);
            if (extension == null)
                return BadRequest(new { isSuccess = false, message = "Unsupported file type. Supported types: jpg, png" });

            var uploadsDir = Path.Combine(_env.ContentRootPath, "wwwroot", "uploads", "profiles");
            Directory.CreateDirectory(uploadsDir);

            var fileName = $"{Guid.NewGuid()}{extension}";
            using (var stream = new FileStream(Path.Combine(uploadsDir, fileName), FileMode.CreateNew))
            {
                await file.CopyToAsync(stream);
            }

            var fileUrl = $"{Request.Scheme}://{Request.Host}/uploads/profiles/{fileName}";
            return Ok(new { isSuccess = true, message = "Image uploaded successfully", data = new { url = fileUrl } });
        }
    }
}
