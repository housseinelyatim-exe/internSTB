namespace Application.Application.Interfaces;

public interface ICvStorageService
{
    Task<string> UploadAsync(Stream fileStream, string fileName, string contentType, Guid internId);
    string GetPresignedUrl(string key);
}