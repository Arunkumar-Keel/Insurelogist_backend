import { Inject, Injectable } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import { SearchGeneralCountryDto, UpdateGeneralCountryDto, CreateGeneralCountryDto, DeleteCountriesDto } from '../../master-management/country/dto/country.dto';
import { CountryValue } from '../../master-management/country/interfaces/general-country.interface';
interface IMasterManagementServiceGrpc {

  createGeneralCountry(data: CreateGeneralCountryDto): Observable<CountryValue>;
  // gRPC service method signature
  listGeneralCountries(data: {
    page: number;
    limit: number;
    name?: string;
    code?: string;
    displayName?: string;
    active?: boolean;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;
    sortBy?: string;
    sortOrder?: string;
    searchTerm?: string;
    dropdown?: boolean;
  }): Observable<{
    items: CountryValue[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;


  getGeneralCountry(data: { id: string }): Observable<CountryValue>;
  GetCountryIplId(data: { iplCountryId: string }): Observable<CountryValue>;
  updateGeneralCountry(data: { id: string } & UpdateGeneralCountryDto): Observable<CountryValue>;
  deleteGeneralCountry(data: { ids: string[] }): Observable<any>;
  countrySearch(data: SearchGeneralCountryDto): Observable<{ items: SearchGeneralCountryDto[]; total: number }>;
}
@Injectable()
export class CountryService {
  private grpcService: IMasterManagementServiceGrpc;

  constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
  onModuleInit() {
    this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
  }


  async createGeneralCountry(dto: CreateGeneralCountryDto): Promise<CountryValue> {
    return await firstValueFrom(this.grpcService.createGeneralCountry(dto));
  }



  async getCountry(id: string) {
    return await firstValueFrom(this.grpcService.getGeneralCountry({ id }));
  }
  async getCountryIplId(iplCountryId: string) {
    return await firstValueFrom(this.grpcService.GetCountryIplId({ iplCountryId }));
  }
  async listCountry(
    pagination: {
      page?: number;
      limit?: number;
      name?: string;
      code?: string;
      active?: boolean;
      displayName?: string;
      createdBy?: string;
      updatedBy?: string;
      deleted?: boolean;
      sortBy?: string;
      searchTerm?: string;
      dropdown?: boolean;
    },
    sortBy: string = "createdAt",
    sortOrder: "asc" | "desc" = "desc",
    searchTerm?: string,
    dropdown: boolean = false
  ): Promise<{
    items: any[];
    total: number;
    currentPage: number;
    totalPages: number;
    limit: number;
  }> {
    // Default values if not provided
    const {
      page = 1,
      limit = 10,
      name,
      code,
      active,
      displayName,
      createdBy,
      updatedBy,
      deleted,
    } = pagination;
    // Prepare payload
    const payload = {
      page,
      limit,
      name,
      code,
      active,
      displayName,
      createdBy,
      updatedBy,
      deleted,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    };

    // Call gRPC service
    const res: any = await firstValueFrom(this.grpcService.listGeneralCountries(payload));

    const total = res.total ?? res.totalItems ?? res.items?.length ?? 0;

    return {
      items: res.items || [],
      total,
      currentPage: res.currentPage ?? page,
      limit: limit || 10,
      totalPages: res.totalPages ?? (limit ? Math.ceil(total / limit) : 1),
    };
  }





  async updateCountry(dto: UpdateGeneralCountryDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateGeneralCountry(dto));
  }

  async deleteCountry(dto: DeleteCountriesDto) {
    return await firstValueFrom(
      this.grpcService.deleteGeneralCountry({ ids: dto.ids })
    );
  }

  async countrySearch(searchDto: SearchGeneralCountryDto) {
    return await firstValueFrom(
      this.grpcService.countrySearch(searchDto)
    );
  }
}
