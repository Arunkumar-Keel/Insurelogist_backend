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


  async createGeneralCountry(dto: CreateGeneralCountryDto) {
    return await firstValueFrom(this.grpcService.createGeneralCountry(dto));
  }



  async getCountry(id: string) {
    return await firstValueFrom(this.grpcService.getGeneralCountry({ id }));
  }
  
 async listCountry(
  pagination: {
    page: number;
    limit: number;
    name?: string;
    code?: string;
    active?:boolean;
    displayName?: string;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;
    sortBy?: string;
    searchTerm?: string;
    filter?: Record<string, any>;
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
  const { page, limit, ...filters } = pagination;

  // Call gRPC method
  const res = await firstValueFrom(
    this.grpcService.listGeneralCountries({
      page,
      limit,
      ...filters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown
    })
  );

  const total = (res as any).total ?? res.totalItems ?? 0;

  return {
    items: res.items || [],
    total,
    currentPage: res.currentPage || page,
    totalPages: res.totalPages || Math.ceil(total / limit),
    limit,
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
