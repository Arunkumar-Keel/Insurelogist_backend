import { Injectable } from '@nestjs/common';
import { CreateInsurerCountryDto } from './dto/insurer-country.dto';

@Injectable()
export class InsurerCountryService {
  create(createInsurerCountryDto: CreateInsurerCountryDto) {
    return 'This action adds a new insurerCountry';
  }

  findAll() {
    return `This action returns all insurerCountry`;
  }

  findOne(id: number) {
    return `This action returns a #${id} insurerCountry`;
  }

  

  remove(id: number) {
    return `This action removes a #${id} insurerCountry`;
  }
}
