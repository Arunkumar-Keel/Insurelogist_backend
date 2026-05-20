import { Injectable, Logger, HttpStatus } from '@nestjs/common';
import { FileUploadService } from '@app/shared/uploads/file-upload/file-upload.service';
import { ResponseFactory } from '@app/shared';

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  // Mapping logical entity types to .env PATH keys
  private readonly entityMapping: Record<string, string> = {
    'lead_policy_doc': 'PATH_INS_LEADS_POL_DOC',
    'lead_quote_doc': 'PATH_INS_LEADS_QUOTE_DOC',
    'lead_payment_proof': 'PATH_INS_LEADS_PMT_PROOF',
    'posp_kyc_doc': 'PATH_POSP_KYC',
    'insurer_kyc_doc': 'PATH_INSURER_KYC_DOC',
    'general': 'PATH_GENERAL',
  };

  constructor(private readonly fileUploadService: FileUploadService) {}

  async uploadFile(file: Express.Multer.File, entityType: string) {
    const pathEnvKey = this.entityMapping[entityType];

    if (!pathEnvKey) {
      this.logger.error(`Invalid entity type: ${entityType}`);
      return ResponseFactory.error(
        `Invalid entityType: ${entityType}. Allowed: ${Object.keys(this.entityMapping).join(', ')}`,
        [],
        HttpStatus.BAD_REQUEST,
      );
    }

    try {
      this.logger.log(`Uploading file for entity: ${entityType} (PathKey: ${pathEnvKey})`);
      const result = await this.fileUploadService.uploadFile(file, pathEnvKey);
      return result;
    } catch (error) {
      this.logger.error(`Upload failed for entity ${entityType}: ${error.message}`);
      throw error;
    }
  }
}
