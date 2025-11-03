import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { FileStorageProvider, FileUploadResult } from '@app/shared/interfaces/file-upload.interface';

export class S3Provider implements FileStorageProvider {
  private s3: S3Client;

  constructor(
    private bucket: string,
    accessKeyId: string,
    secretAccessKey: string,
    region: string,
  ) {
    this.s3 = new S3Client({
      region,
      credentials: { accessKeyId, secretAccessKey },
    });
  }

  async upload(file: Buffer, filename: string, mimetype: string): Promise<FileUploadResult> {
    const key = `uploads/${Date.now()}-${filename}`;
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: file,
        ContentType: mimetype,
      }),
    );

    return {
      url: `https://${this.bucket}.s3.${this.s3.config.region}.amazonaws.com/${key}`,
      key,
      size: file.length,
      mimetype,
    };
  }

  async delete(key: string): Promise<void> {
    await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }
}
