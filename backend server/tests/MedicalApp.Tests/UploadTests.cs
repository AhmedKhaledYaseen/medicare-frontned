using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;

namespace MedicalApp.Tests;

public class UploadTests : IClassFixture<TestFactory>
{
    private readonly TestFactory _factory;
    public UploadTests(TestFactory f) => _factory = f;

    private static readonly byte[] Png = { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0 };

    private static MultipartFormDataContent Form(byte[] bytes, string name)
    {
        var content = new ByteArrayContent(bytes);
        content.Headers.ContentType = new MediaTypeHeaderValue("image/png");
        return new MultipartFormDataContent { { content, "file", name } };
    }

    [Fact]
    public async Task Fake_image_with_png_extension_is_rejected()
    {
        var c = _factory.CreateClient();
        var r = await c.PostAsync("/api/upload/license", Form(System.Text.Encoding.UTF8.GetBytes("<script>alert(1)</script>"), "x.png"));
        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
    }

    [Fact]
    public async Task Real_license_is_private_and_only_admin_can_read_it()
    {
        var c = _factory.CreateClient();
        var up = await c.PostAsync("/api/upload/license", Form(Png, "license.png"));
        Assert.Equal(HttpStatusCode.OK, up.StatusCode);
        var url = (await up.Json()).GetProperty("data").GetProperty("url").GetString()!;
        var path = new Uri(url).AbsolutePath;
        Assert.StartsWith("/api/upload/license/", path);

        // Not served as a public static file, and anonymous / patient requests are refused.
        Assert.Equal(HttpStatusCode.NotFound, (await c.GetAsync("/uploads/licenses/" + Path.GetFileName(path))).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await c.GetAsync(path)).StatusCode);

        var reg = await c.PostAsJsonAsync("/api/auth/register/patient", Helpers.PatientDto("01177777777"));
        var pt = (await reg.Json()).GetProperty("data").GetProperty("token").GetString()!;
        Assert.Equal(HttpStatusCode.Forbidden, (await _factory.CreateClient().WithToken(pt).GetAsync(path)).StatusCode);

        var adminToken = await Helpers.LoginToken(_factory.CreateClient(), "01000000000", "AdminTest#1234");
        var ok = await _factory.CreateClient().WithToken(adminToken).GetAsync(path);
        Assert.Equal(HttpStatusCode.OK, ok.StatusCode);
        Assert.Equal("image/png", ok.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task Profile_image_upload_requires_login()
    {
        var c = _factory.CreateClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await c.PostAsync("/api/upload/profile-image", Form(Png, "a.png"))).StatusCode);
    }
}
