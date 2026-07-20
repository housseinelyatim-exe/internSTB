namespace Notification.Application;

public static class StatusLabels
{
    public static string French(string status) => status switch
    {
        "Submitted" => "Soumise",
        "Reviewed" => "En cours d'examen",
        "Accepted" => "Acceptée",
        "Rejected" => "Refusée",
        _ => status,
    };
}
