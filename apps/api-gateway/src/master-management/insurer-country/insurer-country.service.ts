import { Injectable } from '@nestjs/common';
import { CreateInsurerCountryDto } from './dto/insurer-country.dto';
import { UpdateInsurerCountryDto } from './dto/update-insurer-country.dto';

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

  update(id: number, updateInsurerCountryDto: UpdateInsurerCountryDto) {
    return `This action updates a #${id} insurerCountry`;
  }

  remove(id: number) {
    return `This action removes a #${id} insurerCountry`;
  }
}
