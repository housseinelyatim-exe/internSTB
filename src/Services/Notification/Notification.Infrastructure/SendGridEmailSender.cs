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

    public async Task SendAsync(string toEmail, string subject, string body)
    {
        var client = new SendGridClient(_apiKey);
        var from = new EmailAddress(_fromEmail, _fromName);
        var to = new EmailAddress(toEmail);
        var msg = MailHelper.CreateSingleEmail(from, to, subject, body, $"<p>{body}</p>");

        var response = await client.SendEmailAsync(msg);
        if ((int)response.StatusCode >= 400)
        {
            var errorBody = await response.Body.ReadAsStringAsync();
            throw new InvalidOperationException($"SendGrid returned {response.StatusCode}: {errorBody}");
        }
    }
}