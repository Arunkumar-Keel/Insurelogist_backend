import { Module } from '@nestjs/common';
import { CountryService } from './country.service';
import { CountryController } from './country.controller';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { FileUploadModule } from '@app/shared/uploads/file-upload/file-upload.module';

@Module({
  imports:[AuditModule, FileUploadModule],
  controllers: [CountryController],
  providers: [CountryService],
})
export class CountryModule {}
