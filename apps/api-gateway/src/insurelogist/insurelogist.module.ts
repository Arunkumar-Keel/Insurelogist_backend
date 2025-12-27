import { Module } from "@nestjs/common";
import { KeyValueCategoryModule } from "./crm/key-value-category/key-value-category.module";
import { KeyValueStoreModule } from "./crm/key-value-store/key-value-store.module";
import { LeadModule } from "./crm/lead/lead.module";
import { VerificationModule } from "./verification/verification.module";

@Module({
  imports: [    
    KeyValueCategoryModule,
    KeyValueStoreModule,
    LeadModule,
    VerificationModule,
  ],
})
export class InsurelogistModule {}
