import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { status } from '@grpc/grpc-js/build/src';
import { RpcException } from '@nestjs/microservices';
import type { ClientGrpc } from '@nestjs/microservices';

interface MasterService {
  GetInsurerByIplId(data: { iplInsurerId: string }): any;
  GetStateIplId(data: { iplStateId: string }): any;
  GetCountryIplId(data: { iplCountryId: string }): any;
  GetDistrictIplId(data: { iplDistrictId: string }): any;
  GetCityIplId(data: { iplCityId: string }): any;
  GetAddonIplId(data: { iplAddonId: string }): any;


}

@Injectable()
export class InsurerValidationService implements OnModuleInit {
  private masterService: any;

  constructor(
    @Inject('MASTER_MANAGEMENT_PACKAGE') private readonly client: ClientGrpc,
  ) { }

  onModuleInit() {
    this.masterService = this.client.getService<any>('MasterManagementService');
  }
  async verifyInsurer(iplInsurerId: string) {
    try {
      const insurer = await this.masterService.GetInsurerByIplId({ iplInsurerId }).toPromise();
      if (!insurer) throw new Error('Insurer not found');
      return insurer;
    } catch (err) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Insurer with ID ${iplInsurerId} does not exist in Master`,
      });
    }
  }


  // Validate IPL State
  async verifyState(iplStateId: string) {
    try {
      const state = await this.masterService.GetStateIplId({ iplStateId }).toPromise();
      if (!state) throw new Error('State not found');
      return state;
    } catch (err) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `State with ID ${iplStateId} does not exist in Master`,
      });
    }
  }


  // Validate IPL Country
  async verifyCountry(iplCountryId: string) {
    try {
      const country = await this.masterService.GetCountryIplId({ iplCountryId }).toPromise();
      if (!country) throw new Error('Country not found');
      return country;
    } catch (err) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Country with ID ${iplCountryId} does not exist in Master`,
      });
    }
  }

  // Validate IPL District
  async verifyDistrict(iplDistrictId: string) {
    try {
      const district = await this.masterService.GetDistrictIplId({ iplDistrictId }).toPromise();
      if (!district) throw new Error('Country not found');
      return district;
    } catch (err) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `District with ID ${iplDistrictId} does not exist in Master`,
      });
    }
  }

  // Validate IPL City
  async verifyCity(iplCityId: string) {
    try {
      const city = await this.masterService.GetCityIplId({ iplCityId }).toPromise();
      if (!city) throw new Error('City not found');
      return city;
    } catch (err) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `City with ID ${iplCityId} does not exist in Master`,
      });
    }
  }

   // Validate IPL Addon
  async verifyAddon(iplAddonId: string) {
    try {
      const addon = await this.masterService.GetAddonIplId({ iplAddonId }).toPromise();
      if (!addon) throw new Error('Addon not found');
      return addon;
    } catch (err) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Addon with ID ${iplAddonId} does not exist in Master`,
      });
    }
  }
}