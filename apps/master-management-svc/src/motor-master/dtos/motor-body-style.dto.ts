export class CreateBodyStyleDto {
  iplBodyStyleId: string;
  name: string;
  iplBodyTypeId: string;
  motorBodyTypeId: string;
  active?: boolean;
  deleted?: boolean;
  createdBy?: string;
  updatedBy?: string;
}

export class UpdateBodyStyleDto {
  name?: string;
  active?: boolean;
  iplBodyTypeId: string;
  deleted?: boolean;
  updatedBy?: string;
}
