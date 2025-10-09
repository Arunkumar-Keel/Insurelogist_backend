export class CreateBodyStyleDto {
  name: string;
  iplBodyTypeId: string;
  motorBodyTypeId: string;
  active?: boolean;
}

export class UpdateBodyStyleDto {
  name?: string;
  active?: boolean;
  iplBodyTypeId: string;
  updatedBy?: string;
}
