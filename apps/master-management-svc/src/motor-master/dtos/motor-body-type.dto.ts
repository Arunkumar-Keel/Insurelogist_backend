export class CreateBodyTypeDto {
  name: string;
  active?: boolean;
}

export class UpdateBodyTypeDto {
  id: string;
  name: string;
  active?: boolean;
  deleted?: boolean;
  updatedBy?: string;
}
