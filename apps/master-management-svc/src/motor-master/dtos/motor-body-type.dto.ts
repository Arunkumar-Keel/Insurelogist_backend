export class CreateBodyTypeDto {
  name: string;
  isActive?: boolean;
}

export class UpdateBodyTypeDto {
  id: string;
  name: string;
  isActive?: boolean;
  deleted?: boolean;
  updatedBy?: string;
}
