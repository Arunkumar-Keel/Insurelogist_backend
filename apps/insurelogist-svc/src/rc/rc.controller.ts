import { Controller } from '@nestjs/common';
import { RcService } from './rc.service';
import { GrpcMethod } from '@nestjs/microservices';
import { RawRCDto } from './dto/rc.dto';

@Controller('rc')
export class RcController {
  constructor(private readonly rcService: RcService) { }

  @GrpcMethod('InsurelogistService', 'CreateRto')
  async createRto(data: RawRCDto & { meta?: any }) {
    const rc = await this.rcService.createRto(data);

    // const response = {
    //   ...rc,
    //   raw: JSON.stringify(rc.raw),
    // };
 const response = {
    ...rc.vehicle,             
    raw: JSON.stringify(rc.rawRc.raw),  
  };
    return response;
  }

  @GrpcMethod('InsurelogistService', 'GetRcVehicle')
  async getRcVehicle(payload: { registrationNo: string }) {
    const { registrationNo } = payload;
    const vehicle = await this.rcService.getByRegistrationNo(registrationNo);
    if (!vehicle) {
    return {};
  }
    return vehicle;
  }

}
