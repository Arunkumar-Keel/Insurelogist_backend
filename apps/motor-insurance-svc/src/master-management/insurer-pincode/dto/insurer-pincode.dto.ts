import { PartialType } from "@nestjs/mapped-types";


export class CreateInsurerPincodeDto {
    iplPincodeId: string
    iplInsurerId: string
    insurerCityId: string;
    cityId: string;
    insurerDistrictId: string;
    districtId: string;
    insurerStateId: string;
    stateId: string;
    insurerCountryId: string;
    countryId: string;
    pinCode: string;
    active?: boolean;
}

export class UpdateInsurerPincodeDto extends PartialType(CreateInsurerPincodeDto) { }