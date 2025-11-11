export class CreateModelDto {
  name: string;
  motorCategoryId: string;
  motorMakeId: string;
  isActive?:boolean;
}

export class UpdateModelDto {
  name?: string;
   motorCategoryId: string;
  motorMakeId: string;
  isActive?: boolean;
}
