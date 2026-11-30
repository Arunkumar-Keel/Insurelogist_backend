import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { LocalProvider } from "./providers/local.provider";
import { S3Provider } from "./providers/s3.provider";
import {
  FileUploadResult,
  UploadOptions,
  FileUploadError,
  FileUploadErrorCode,
} from "@app/shared/interfaces/file-upload.interface";
import { FileUploadEngine } from "./providers/file-upload.engine";
import { FileValidationService } from "@app/shared/validation/file-validation.service";
import { uploadConfig } from "@app/shared/config/upload.config";
import { ResponseFactory } from "@app/shared/factories/response.factory";
import { RpcException } from "@nestjs/microservices";

@Injectable()
export class FileUploadService {
  private readonly logger = new Logger(FileUploadService.name);
  private engine: FileUploadEngine;

  constructor(
    private configService: ConfigService,
    private validationService: FileValidationService,
  ) {
    this.validateConfiguration();
    this.initializeEngine();
  }

  /**
   * Validate required environment variables on startup
   */
  private validateConfiguration(): void {
    const storageType = this.configService.get<string>("STORAGE_TYPE", "local");

    if (storageType === "s3") {
      const required = [
        "AWS_S3_BUCKET",
        "AWS_ACCESS_KEY_ID",
        "AWS_SECRET_ACCESS_KEY",
        "AWS_REGION",
      ];
      const missing = required.filter((key) => !this.configService.get(key));

      if (missing.length > 0) {
        throw new Error(`Missing S3 configuration: ${missing.join(", ")}`);
      }
    }

    if (storageType === "local") {
      const baseUrl = this.configService.get("FILE_BASE_URL");
      if (!baseUrl) {
        this.logger.warn(
          "FILE_BASE_URL not configured - URLs will be relative",
        );
      }
    }

    this.logger.log(`Storage type: ${storageType}`);
  }

  private initializeEngine(): void {
    const storageType = this.configService.get<string>("STORAGE_TYPE", "local");

    switch (storageType) {
      case "s3":
        this.engine = new FileUploadEngine(this.createS3Provider());
        this.logger.log("Initialized with S3 provider");
        break;
      case "local":
      default:
        this.engine = new FileUploadEngine(this.createLocalProvider());
        this.logger.log("Initialized with Local provider");
        break;
    }
  }

  private createS3Provider(): S3Provider {
    const bucket = this.configService.get<string>("AWS_S3_BUCKET")!;
    const accessKeyId = this.configService.get<string>("AWS_ACCESS_KEY_ID")!;
    const secretAccessKey = this.configService.get<string>(
      "AWS_SECRET_ACCESS_KEY",
    )!;
    const region = this.configService.get<string>("AWS_REGION", "us-east-1");
    const cdnUrl = this.configService.get<string>("AWS_CLOUDFRONT_URL");

    return new S3Provider(
      bucket,
      accessKeyId,
      secretAccessKey,
      region,
      cdnUrl, // Optional CloudFront URL
    );
  }

  private createLocalProvider(): LocalProvider {
    const uploadDir = this.configService.get<string>(
      "UPLOAD_BASE_DIR",
      "uploads",
    );
    return new LocalProvider(uploadDir, this.configService);
  }

  /**
   * Get upload path from environment variable
   * @param pathEnvKey - Environment variable key (e.g., 'PATH_GENERAL_BANK')
   * @throws RpcException via ResponseFactory if path not configured
   */
  private getUploadPath(pathEnvKey: string): string {
    let path = this.configService.get<string>(pathEnvKey);

    // Changes made for Liberty: resolve alternate UPLOAD_/PATH_ env keys and optional subFolder for insurer uploads
    if (!path) {
      if (pathEnvKey.startsWith("UPLOAD_")) {
        path = this.configService.get<string>(
          pathEnvKey.replace(/^UPLOAD_/, "PATH_"),
        );
      } else if (pathEnvKey.startsWith("PATH_")) {
        path = this.configService.get<string>(
          pathEnvKey.replace(/^PATH_/, "UPLOAD_"),
        );
      }
    }

    if (!path) {
      path =
        this.configService.get<string>("UPLOAD_PATH_GENERAL_INSURER") ||
        this.configService.get<string>("PATH_GENERAL_INSURER") ||
        this.configService.get<string>("UPLOAD_INS_LEADS_POL_DOC") ||
        this.configService.get<string>("PATH_INS_LEADS_POL_DOC");
    }

    if (!path) {
      this.logger.error(`Upload path not configured: ${pathEnvKey}`);
      ResponseFactory.badRequest(
        `Upload path not configured. Please add ${pathEnvKey}=your/path to .env file`,
      );
    }

    return path;
  }

  /**
   * Upload raw buffer to configured path with exact or sanitized filename
   * @param buffer - File content buffer
   * @param filename - Target filename (e.g. `${proposalNumber}.pdf`)
   * @param mimetype - MIME type (defaults to 'application/pdf')
   * @param pathEnvKey - Environment variable key for upload path (defaults to 'UPLOAD_INS_LEADS_POL_DOC')
   * @param isPublic - Whether file should be publicly accessible
   * @param exactFilename - If true, uses filename directly
   */
  async uploadBuffer(
    buffer: Buffer,
    filename: string,
    mimetype: string = "application/pdf",
    pathEnvKey: string = "UPLOAD_INS_LEADS_POL_DOC",
    isPublic: boolean = true,
    exactFilename: boolean = true,
    subFolder?: string,
  ): Promise<FileUploadResult> {
    try {
      let uploadPath = this.getUploadPath(pathEnvKey);
      if (subFolder) {
        uploadPath = `${uploadPath.replace(/\/+$/, "")}/${subFolder.replace(/^\/+/, "")}`;
      }
      const finalFilename = exactFilename
        ? filename
        : this.validationService.sanitizeFilename(filename);

      const options: UploadOptions = {
        uploadPath,
        isPublic,
        metadata: {
          originalName: filename,
          pathEnvKey,
        },
      };

      const result = await this.engine.upload(
        buffer,
        finalFilename,
        mimetype,
        options,
      );

      const viewUrl = this.buildFileUrl(uploadPath, result.filename);
      this.logger.log(`Buffer uploaded: ${result.storageKey}`);

      return {
        ...result,
        url: viewUrl || result.filename,
      };
    } catch (error) {
      const accessKeyId = this.configService.get<string>("AWS_ACCESS_KEY_ID");
this.logger.error(
  `Buffer upload failed (AWS_ACCESS_KEY_ID=${accessKeyId}): ${error.message}`,
  error.stack,
);
      if (error instanceof RpcException) {
        throw error;
      }
      ResponseFactory.internalError(`Buffer upload failed: ${error.message}`);
    }
  }

  /**
   * Upload file to configured path
   * @param file - Multer file object
   * @param pathEnvKey - Environment variable key for upload path
   * @param isPublic - Whether file should be publicly accessible
   */
  async uploadFile(
    file: Express.Multer.File,
    pathEnvKey: string,
    isPublic: boolean = true,
  ): Promise<FileUploadResult> {
    try {
      // Validate path exists in .env
      const uploadPath = this.getUploadPath(pathEnvKey);

      // Get validation config (optional - falls back to default)
      const moduleName = pathEnvKey.replace("PATH_", "").toLowerCase();
      const config = uploadConfig[moduleName] || uploadConfig.default;

      // Validate file
      await this.validationService.validate(file, config.validation);

      // Sanitize filename
      const sanitizedFilename = this.validationService.sanitizeFilename(
        file.originalname,
      );

      const options: UploadOptions = {
        uploadPath,
        isPublic,
        metadata: {
          originalName: file.originalname,
          pathEnvKey,
        },
      };

      const result = await this.engine.upload(
        file.buffer,
        sanitizedFilename,
        file.mimetype,
        options,
      );
      const viewUrl = this.buildFileUrl(uploadPath, result.filename);

      this.logger.log(`File uploaded: ${result.storageKey}`);

      return {
        ...result,
        url: viewUrl || result.filename,
      };
    } catch (error) {
      console.error("====== FILE UPLOAD SERVICE ERROR ======");
      console.error(error);
      if (error?.response) console.error("Error Response:", error.response);
      console.error("=======================================");
      this.logger.error(`File upload failed: ${error.message}`, error.stack);

      // Re-throw if already an RpcException from ResponseFactory
      if (error instanceof RpcException) {
        throw error;
      }

      // Handle FileUploadError
      if (error instanceof FileUploadError) {
        switch (error.code) {
          case FileUploadErrorCode.FILE_TOO_LARGE:
            ResponseFactory.payloadTooLarge(error.message);
          case FileUploadErrorCode.INVALID_MIME_TYPE:
          case FileUploadErrorCode.INVALID_EXTENSION:
          case FileUploadErrorCode.VALIDATION_FAILED:
            ResponseFactory.validationError([
              { code: error.code, message: error.message },
            ]);
          default:
            ResponseFactory.internalError(error.message);
        }
      }

      // Generic error fallback
      ResponseFactory.internalError("File upload failed");
    }
  }

  /**
   * Build public URL for file access
   * @param pathEnvKey - Environment variable key for upload path
   * @param filename - Just the filename
   */
  buildFileUrl(pathEnvKeyOrPath: string, filename: string): string | null {
    if (!filename) return null;

    try {
      let uploadPath = pathEnvKeyOrPath;
      if (
        pathEnvKeyOrPath &&
        (pathEnvKeyOrPath.startsWith("PATH_") || pathEnvKeyOrPath.startsWith("UPLOAD_")) &&
        !pathEnvKeyOrPath.includes("/")
      ) {
        uploadPath = this.getUploadPath(pathEnvKeyOrPath);
      }
      const storageType = this.configService.get<string>(
        "STORAGE_TYPE",
        "local",
      );

      if (storageType === "s3") {
        return this.buildS3Url(uploadPath, filename);
      }

      return this.buildLocalUrl(uploadPath, filename);
    } catch (error) {
      this.logger.error(`Failed to build file URL: ${error.message}`);
      return null;
    }
  }

  private buildS3Url(uploadPath: string, filename: string): string {
    const cdnUrl = this.configService.get<string>("AWS_CLOUDFRONT_URL");

    if (cdnUrl) {
      return `${cdnUrl}/${uploadPath}/${filename}`;
    }

    const bucket = this.configService.get<string>("AWS_S3_BUCKET");
    const region = this.configService.get<string>("AWS_REGION", "us-east-1");
    return `https://${bucket}.s3.${region}.amazonaws.com/${uploadPath}/${filename}`;
  }

  private buildLocalUrl(uploadPath: string, filename: string): string {
    const baseUrl = this.configService.get<string>("FILE_BASE_URL", "");

    if (!baseUrl) {
      return `/${uploadPath}/${filename}`;
    }

    const cleanBaseUrl = baseUrl.replace(/\/$/, "");
    return `${cleanBaseUrl}/${uploadPath}/${filename}`;
  }

  /**
   * Read a stored file and return its content as a Buffer
   * @param storageKey - full storage path (e.g. "kyc/insurer-docs/abc.jpg")
   */
  async readFileAsBuffer(storageKey: string): Promise<Buffer> {
    this.logger.log(`Reading file as buffer: ${storageKey}`);
    return this.engine.readFile(storageKey);
  }

  /**
   * Delete file from storage
   */
  async deleteFile(pathEnvKey: string, filename: string): Promise<void> {
    if (!filename) return;

    try {
      const uploadPath = this.getUploadPath(pathEnvKey);
      const storageKey = `${uploadPath}/${filename}`;

      const exists = await this.engine.exists(storageKey);

      if (!exists) {
        this.logger.warn(`File not found for deletion: ${storageKey}`);
        return;
      }

      await this.engine.delete(storageKey);
      this.logger.log(`File deleted: ${storageKey}`);
    } catch (error) {
      this.logger.error(`Failed to delete file: ${error.message}`, error.stack);

      // Re-throw if already an RpcException
      if (error instanceof RpcException) {
        throw error;
      }

      ResponseFactory.internalError(`File deletion failed: ${error.message}`);
    }
  }

  /**
   * Check if file exists in storage
   */
  async fileExists(pathEnvKey: string, filename: string): Promise<boolean> {
    if (!filename) return false;

    try {
      const uploadPath = this.getUploadPath(pathEnvKey);
      const storageKey = `${uploadPath}/${filename}`;
      return await this.engine.exists(storageKey);
    } catch (error) {
      this.logger.error(`Failed to check file existence: ${error.message}`);
      return false;
    }
  }

  /**
   * Get signed URL for private S3 files
   */
  async getSignedUrl(
    pathEnvKey: string,
    filename: string,
    expiresIn: number = 3600,
  ): Promise<string | null> {
    if (!filename) return null;

    try {
      const uploadPath = this.getUploadPath(pathEnvKey);
      const storageKey = `${uploadPath}/${filename}`;
      return await this.engine.getSignedUrl(storageKey, expiresIn);
    } catch (error) {
      this.logger.error(`Failed to generate signed URL: ${error.message}`);
      return null;
    }
  }
}
