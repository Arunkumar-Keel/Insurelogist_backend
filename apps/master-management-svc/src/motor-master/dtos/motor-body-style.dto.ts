export class CreateBodyStyleDto {
  name: string;
  motorBodyTypeId: string;
  active?: boolean;
}

export class UpdateBodyStyleDto {
  name?: string;
  active?: boolean;
  motorBodyTypeId: string;
}
