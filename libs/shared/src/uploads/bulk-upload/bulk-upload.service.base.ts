export abstract class BulkUploadServiceBase {
  abstract handleUpload(entity: string, fileBuffer: Buffer, filename: string): Promise<any>;
}
