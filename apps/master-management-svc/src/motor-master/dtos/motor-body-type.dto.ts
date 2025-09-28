export class CreateBodyTypeDto {
  iplBodyTypeId: string;
  name: string;
  active?: boolean;
  deleted?: boolean;
  createdBy?: string;
  updatedBy?: string;
}

export class UpdateBodyTypeDto {
  name: string;
  active?: boolean;
  deleted?: boolean;
  updatedBy?: string;
}
