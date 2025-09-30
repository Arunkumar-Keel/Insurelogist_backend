import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { InsurerCountryService } from './insurer-country.service';
import { CreateInsurerCountryDto } from './dto/insurer-country.dto';

@Controller('insurer-country')
export class InsurerCountryController {
  constructor(private readonly insurerCountryService: InsurerCountryService) {}

  @Post()
  create(@Body() createInsurerCountryDto: CreateInsurerCountryDto) {
    return this.insurerCountryService.create(createInsurerCountryDto);
  }

  @Get()
  findAll() {
    return this.insurerCountryService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.insurerCountryService.findOne(+id);
  }

 

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.insurerCountryService.remove(+id);
  }
}
