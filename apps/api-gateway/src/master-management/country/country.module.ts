import { Module } from "@nestjs/common";
import { CountryService } from "./country.service";
import { CountryController } from "./country.controller";
import { FileUploadModule } from "@app/shared/uploads/file-upload/file-upload.module";
import { GrpcModule } from "@app/shared";

@Module({
  imports: [GrpcModule, FileUploadModule],
  controllers: [CountryController],
  providers: [CountryService],
})
export class CountryModule {}
