export class CreateBodyStyleDto {
  name: string;
  motorBodyTypeId: string;
  isActive?: boolean;
}

export class UpdateBodyStyleDto {
  name?: string;
  isActive?: boolean;
  motorBodyTypeId: string;
}
