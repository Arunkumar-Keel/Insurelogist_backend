import { 
  S3Client, 
  PutObjectCommand, 
  DeleteObjectCommand, 
  HeadObjectCommand,
  GetObjectCommand
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { FileStorageProvider, FileUploadResult, UploadOptions, FileUploadError, FileUploadErrorCode } from '@app/shared/interfaces/file-upload.interface';
import { Logger } from '@nestjs/common';

export class S3Provider implements FileStorageProvider {
  private readonly logger = new Logger(S3Provider.name);
  private s3Client: S3Client;

  constructor(
    private bucket: string,
    private accessKeyId: string,
    private secretAccessKey: string,
    private region: string,
    private cdnUrl?: string // Optional CloudFront URL
  ) {
    this.s3Client = new S3Client({
      region,
      credentials: { accessKeyId, secretAccessKey },
    });
    
    this.logger.log(`S3Provider initialized for bucket: ${bucket} in region: ${region}`);
    if (cdnUrl) {
      this.logger.log(`Using CloudFront CDN: ${cdnUrl}`);
    }
  }

  async upload(
    file: Buffer,
    filename: string,
    mimetype: string,
    options?: UploadOptions
  ): Promise<FileUploadResult> {
    try {
      const uploadPath = options?.uploadPath || 'default';
      const storageKey = `${uploadPath}/${filename}`;

      const metadata = options?.metadata || {};
      
      const command = new PutObjectCommand({
        Bucket: this.bucket,
        Key: storageKey,
        Body: file,
        ContentType: mimetype,
        Metadata: metadata,
        ACL: options?.isPublic ? 'public-read' : 'private',
      });

      await this.s3Client.send(command);
      
      this.logger.log(`File uploaded to S3: ${storageKey}`);

      return {
        filename,
        storageKey,
        size: file.length,
        mimetype,
        originalName: options?.metadata?.originalName || filename,
        uploadedAt: new Date(),
      };
    } catch (error) {
      this.logger.error(`S3 upload failed (accessKeyId=${this.accessKeyId}): ${error.message}`);
      throw new FileUploadError(
        `S3 upload failed: ${error.message}`,
        FileUploadErrorCode.UPLOAD_FAILED,
        { originalError: error }
      );
    }
  }

  async delete(storageKey: string): Promise<void> {
    try {
      const command = new DeleteObjectCommand({ 
        Bucket: this.bucket, 
        Key: storageKey 
      });
      
      await this.s3Client.send(command);
      
      this.logger.log(`File deleted from S3: ${storageKey}`);
    } catch (error) {
      this.logger.error(`S3 deletion failed: ${error.message}`);
      throw new FileUploadError(
        `S3 deletion failed: ${error.message}`,
        FileUploadErrorCode.DELETE_FAILED,
        { originalError: error }
      );
    }
  }

  async exists(storageKey: string): Promise<boolean> {
    try {
      const command = new HeadObjectCommand({ 
        Bucket: this.bucket, 
        Key: storageKey 
      });
      
      await this.s3Client.send(command);
      return true;
    } catch {
      return false;
    }
  }

  async getSignedUrl(storageKey: string, expiresIn: number = 3600): Promise<string> {
    try {
      const command = new GetObjectCommand({
        Bucket: this.bucket,
        Key: storageKey,
      });
      
      const signedUrl = await getSignedUrl(this.s3Client, command, { expiresIn });
      
      this.logger.log(`Generated signed URL for: ${storageKey}`);
      
      return signedUrl;
    } catch (error) {
      this.logger.error(`Failed to generate signed URL: ${error.message}`);
      throw new FileUploadError(
        `Failed to generate signed URL: ${error.message}`,
        FileUploadErrorCode.SIGNED_URL_FAILED,
        { originalError: error }
      );
    }
  }

  async readFile(storageKey: string): Promise<Buffer> {
    try {
      const command = new GetObjectCommand({ Bucket: this.bucket, Key: storageKey });
      const response = await this.s3Client.send(command);
      const chunks: Buffer[] = [];
      for await (const chunk of response.Body as any) {
        chunks.push(Buffer.from(chunk));
      }
      return Buffer.concat(chunks);
    } catch (error) {
      this.logger.error(`S3 read failed: ${error.message}`);
      throw new FileUploadError(
        `S3 read failed: ${error.message}`,
        FileUploadErrorCode.UPLOAD_FAILED,
        { originalError: error }
      );
    }
  }

  /**
   * Build S3 URL (public or CloudFront)
   */
  buildS3Url(storageKey: string): string {
    if (this.cdnUrl) {
      return `${this.cdnUrl}/${storageKey}`;
    }
    
    return `https://${this.bucket}.s3.${this.region}.amazonaws.com/${storageKey}`;
  }
}
