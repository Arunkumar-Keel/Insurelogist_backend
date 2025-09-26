import { CoverageType } from "@prisma/client";

export interface CoverageValue {
  iplCoverageId:string;
  name:string;
  coverageType:CoverageType;
  description:string;
  autoApply:boolean;
  mandatory:boolean;
  active:boolean;
  deleted:boolean;
}