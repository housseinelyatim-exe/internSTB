using Amazon.S3;
using Amazon.S3.Model;
using Application.Application.Interfaces;
using Microsoft.Extensions.Configuration;

namespace Application.Infrastructure;

public class S3CvStorageService : ICvStorageService
{
    private readonly IAmazonS3 _s3Client;
    private readonly string _bucketName;

    public S3CvStorageService(IAmazonS3 s3Client, IConfiguration configuration)
    {
        _s3Client = s3Client;
        _bucketName = configuration["Aws:S3BucketName"]!;
    }

    public async Task<string> UploadAsync(Stream fileStream, string fileName, string contentType, Guid internId)
    {
        var key = $"cvs/{internId}/{Guid.NewGuid()}_{fileName}";

        var request = new PutObjectRequest
        {
            BucketName = _bucketName,
            Key = key,
            InputStream = fileStream,
            ContentType = contentType
        };

        await _s3Client.PutObjectAsync(request);
        return key;
    }

    public string GetPresignedUrl(string key)
    {
        var request = new GetPreSignedUrlRequest
        {
            BucketName = _bucketName,
            Key = key,
            Expires = DateTime.UtcNow.AddMinutes(15)
        };

        return _s3Client.GetPreSignedURL(request);
    }
}