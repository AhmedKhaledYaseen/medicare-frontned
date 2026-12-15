using System.ComponentModel.DataAnnotations.Schema;

namespace MedicalApp.API.Models.Entities
{
    public class RefreshToken : BaseEntity
    {
        public int UserId { get; set; }

        /// <summary>SHA-256 hash (hex) of the refresh token. The raw token is never stored.</summary>
        public string Token { get; set; } = string.Empty;

        /// <summary>Raw token, only present in memory right after creation. Not stored.</summary>
        [NotMapped]
        public string? RawToken { get; set; }

        public DateTime ExpiresAt { get; set; }

        public string CreatedByIp { get; set; } = string.Empty;

        public bool IsRevoked { get; set; }

        public DateTime? RevokedAt { get; set; }

        public string? ReplacedByToken { get; set; }

        [ForeignKey(nameof(UserId))]
        public User? User { get; set; }
    }
}
