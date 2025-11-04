import { 
  S3Client, 
  PutObjectCommand, 
  DeleteObjectCommand, 
  HeadObjectCommand,
} from '@aws-sdk/client-s3';
import { FileStorageProvider, FileUploadResult, UploadOptions } from '@app/shared/interfaces/file-upload.interface';
import { createHmac } from 'crypto';

export class S3Provider implements FileStorageProvider {
  private s3: S3Client;

  constructor(
    private bucket: string,
    private accessKeyId: string,
    private secretAccessKey: string,
    private region: string,
    private cdnUrl?: string
  ) {
    this.s3 = new S3Client({
      region,
      credentials: { accessKeyId, secretAccessKey },
    });
  }

  async upload(
    file: Buffer,
    filename: string,
    mimetype: string,
    options?: UploadOptions
  ): Promise<FileUploadResult> {
    const keyParts: string[] = [];
    
    if (options?.module) {
      keyParts.push(options.module);
    }
    
    if (options?.subDirectory) {
      keyParts.push(options.subDirectory);
    }
    
    keyParts.push(filename);
    const key = keyParts.join('/');

    const metadata = options?.metadata || {};
    if (options?.module) {
      metadata.module = options.module;
    }

    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: file,
        ContentType: mimetype,
        Metadata: metadata,
        ACL: options?.isPublic ? 'public-read' : 'private',
      }),
    );

    const url = this.cdnUrl 
      ? `${this.cdnUrl}/${key}`
      : `https://${this.bucket}.s3.${this.region}.amazonaws.com/${key}`;

    return {
      url,
      key,
      size: file.length,
      mimetype,
      module: options?.module,
      originalName: filename,
      uploadedAt: new Date(),
    };
  }

  async delete(key: string): Promise<void> {
    await this.s3.send(
      new DeleteObjectCommand({ 
        Bucket: this.bucket, 
        Key: key 
      })
    );
  }

  async exists(key: string): Promise<boolean> {
    try {
      await this.s3.send(
        new HeadObjectCommand({ 
          Bucket: this.bucket, 
          Key: key 
        })
      );
      return true;
    } catch {
      return false;
    }
  }

  // Manual implementation of signed URLs using AWS Signature V4
  async getSignedUrl(key: string, expiresIn = 3600): Promise<string> {
    const date = new Date();
    const dateStamp = date.toISOString().slice(0, 10).replace(/-/g, '');
    const amzDate = date.toISOString().replace(/[:-]|\.\d{3}/g, '');
    
    const credential = `${this.accessKeyId}/${dateStamp}/${this.region}/s3/aws4_request`;
    
    const params = new URLSearchParams({
      'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
      'X-Amz-Credential': credential,
      'X-Amz-Date': amzDate,
      'X-Amz-Expires': expiresIn.toString(),
      'X-Amz-SignedHeaders': 'host',
    });

    const canonicalUri = `/${key}`;
    const canonicalQueryString = params.toString();
    const canonicalHeaders = `host:${this.bucket}.s3.${this.region}.amazonaws.com\n`;
    const signedHeaders = 'host';
    
    const canonicalRequest = [
      'GET',
      canonicalUri,
      canonicalQueryString,
      canonicalHeaders,
      signedHeaders,
      'UNSIGNED-PAYLOAD',
    ].join('\n');

    const stringToSign = [
      'AWS4-HMAC-SHA256',
      amzDate,
      `${dateStamp}/${this.region}/s3/aws4_request`,
      this.sha256(canonicalRequest),
    ].join('\n');

    const signature = this.getSignatureKey(
      this.secretAccessKey,
      dateStamp,
      this.region,
      's3',
      stringToSign,
    );

    const signedUrl = `https://${this.bucket}.s3.${this.region}.amazonaws.com${canonicalUri}?${canonicalQueryString}&X-Amz-Signature=${signature}`;
    
    return signedUrl;
  }

  private sha256(data: string): string {
    return createHmac('sha256', 'AWS4' + this.secretAccessKey)
      .update(data)
      .digest('hex');
  }

  private getSignatureKey(
    key: string,
    dateStamp: string,
    region: string,
    service: string,
    stringToSign: string,
  ): string {
    const kDate = createHmac('sha256', 'AWS4' + key).update(dateStamp).digest();
    const kRegion = createHmac('sha256', kDate).update(region).digest();
    const kService = createHmac('sha256', kRegion).update(service).digest();
    const kSigning = createHmac('sha256', kService).update('aws4_request').digest();
    
    return createHmac('sha256', kSigning).update(stringToSign).digest('hex');
  }
}