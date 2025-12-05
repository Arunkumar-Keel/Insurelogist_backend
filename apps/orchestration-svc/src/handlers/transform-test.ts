// import { NestFactory } from '@nestjs/core';
// import { TestModule } from './test.module';
// import { TransformService } from './transform.handler';

// async function run() {
//   const app = await NestFactory.createApplicationContext(TestModule);
//   const transformService = app.get(TransformService);

//   const internalData = {
//     customerName: "john doe",
//     email: "john@example.com",
//     age: 25
//   };

//   const mappings = [
//     { fieldId: "field-uuid-1", transformFnId: "tf-uuid-1" }
//   ];

//   const result = await transformService.transformInternalToExternal(internalData, mappings);

//   console.log("OUTPUT =>", result);

//   await app.close();
// }

// run();
