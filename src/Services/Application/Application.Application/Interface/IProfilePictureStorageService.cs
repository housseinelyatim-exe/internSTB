namespace Application.Application.Interfaces;
public interface IProfilePictureStorageService
{
    Task<string> UploadAsync(Stream fileStream, string fileName, Guid internId);
}