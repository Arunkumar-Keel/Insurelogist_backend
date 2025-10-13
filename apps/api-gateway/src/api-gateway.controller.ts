import { Controller, Get, SetMetadata } from "@nestjs/common";

@Controller("/")
export class ApiGatewayController {
  @Get()
  @SetMetadata("bypassResponseInterceptor", true)
  getWelcomeMessage() {
    return `
      <h1>Welcome to the IPL API Gateway</h1>
      <p>Swagger Docs: <a href="/docs">/docs</a></p>
    `;
  }
}
