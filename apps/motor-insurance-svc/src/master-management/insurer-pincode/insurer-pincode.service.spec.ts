import { Test, TestingModule } from '@nestjs/testing';
import { InsurerPincodeService } from './insurer-pincode.service';

describe('InsurerPincodeService', () => {
  let service: InsurerPincodeService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [InsurerPincodeService],
    }).compile();

    service = module.get<InsurerPincodeService>(InsurerPincodeService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
