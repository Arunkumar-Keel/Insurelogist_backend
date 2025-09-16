export class CreateMakeDto {
  iplMakeId: string;
  name: string;
  logo?: string;  
  active?: boolean;
}

export class UpdateMakeDto {
  name?: string;
  logo?: string;  
  active?: boolean;
}
