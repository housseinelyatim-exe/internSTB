using System.Net;
using Microsoft.Extensions.Configuration;
using Notification.Application.Interfaces;
using SendGrid;
using SendGrid.Helpers.Mail;

namespace Notification.Infrastructure;

public class SendGridEmailSender : IEmailSender
{
    private readonly string _apiKey;
    private readonly string _fromEmail;
    private readonly string _fromName;

    public SendGridEmailSender(IConfiguration configuration)
    {
        _apiKey = configuration["SendGrid:ApiKey"]!;
        _fromEmail = configuration["SendGrid:FromEmail"]!;
        _fromName = configuration["SendGrid:FromName"] ?? "InternSTB";
    }

    public async Task SendAsync(string toEmail, string subject, string body, string? actionUrl = null, string? actionLabel = null)
    {
        var client = new SendGridClient(_apiKey);
        var from = new EmailAddress(_fromEmail, _fromName);
        var to = new EmailAddress(toEmail);
        var htmlBody = EmailTemplate.Render(subject, body, actionUrl, actionLabel);
        var msg = MailHelper.CreateSingleEmail(from, to, subject, body, htmlBody);

        var response = await client.SendEmailAsync(msg);
        if ((int)response.StatusCode >= 400)
        {
            var errorBody = await response.Body.ReadAsStringAsync();
            throw new InvalidOperationException($"SendGrid returned {response.StatusCode}: {errorBody}");
        }
    }
}

internal static class EmailTemplate
{
    private const string BrandBlue = "#1D4ED8";
    private const string TextDark = "#111827";
    private const string TextMuted = "#6B7280";
    private const string Border = "#E5E7EB";
    private const string PageBackground = "#F3F4F6";
    private const string LogoUrl = "https://res.cloudinary.com/yjul0ri2/image/upload/v1784572489/email-assets/stb-logo.png";
    private const string BannerUrl = "https://res.cloudinary.com/yjul0ri2/image/upload/v1784572491/email-assets/stb-banner.jpg";

    public static string Render(string subject, string body, string? actionUrl, string? actionLabel)
    {
        var paragraphsHtml = string.Join(
            "",
            body.Replace("\r\n", "\n")
                .Split("\n\n", StringSplitOptions.RemoveEmptyEntries)
                .Select(p => $"<p style=\"margin:0 0 16px;font-size:15px;line-height:1.6;color:{TextDark};\">{EncodeParagraph(p)}</p>"));

        var buttonHtml = string.IsNullOrWhiteSpace(actionUrl)
            ? ""
            : $"""
               <table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 8px;">
                 <tr>
                   <td style="border-radius:8px;background:{BrandBlue};">
                     <a href="{WebUtility.HtmlEncode(actionUrl)}"
                        style="display:inline-block;padding:12px 28px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">
                       {WebUtility.HtmlEncode(actionLabel ?? "Ouvrir")}
                     </a>
                   </td>
                 </tr>
               </table>
               """;

        return $"""
            <!doctype html>
            <html lang="fr">
              <body style="margin:0;padding:0;background:{PageBackground};font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:{PageBackground};padding:32px 16px;">
                  <tr>
                    <td align="center">
                      <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid {Border};">
                        <tr>
                          <td style="background:{BrandBlue};padding:20px 32px;">
                            <img src="{LogoUrl}" alt="STB Bank" height="28" style="display:block;height:28px;width:auto;border:0;" />
                          </td>
                        </tr>
                        <tr>
                          <td style="line-height:0;">
                            <img src="{BannerUrl}" alt="Siège de la STB" width="560" style="display:block;width:100%;max-width:560px;height:auto;border:0;" />
                          </td>
                        </tr>
                        <tr>
                          <td style="padding:32px;">
                            <h1 style="margin:0 0 16px;font-size:20px;font-weight:700;color:{TextDark};">{WebUtility.HtmlEncode(subject)}</h1>
                            {paragraphsHtml}
                            {buttonHtml}
                          </td>
                        </tr>
                        <tr>
                          <td style="padding:20px 32px;border-top:1px solid {Border};">
                            <p style="margin:0;font-size:12px;line-height:1.5;color:{TextMuted};">
                              Cet e-mail a été envoyé automatiquement par la plateforme InternSTB de la Société Tunisienne de Banque.
                              Merci de ne pas répondre directement à ce message.
                            </p>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>
              </body>
            </html>
            """;
    }

    private static string EncodeParagraph(string paragraph) =>
        WebUtility.HtmlEncode(paragraph).Replace("\n", "<br/>");
}