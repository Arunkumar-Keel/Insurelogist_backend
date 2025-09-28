import * as Joi from 'joi';

export const rootEnvValidationSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'prod', 'test').default('development'),
  // SERVICE: Joi.string().required(),
  // PORT: Joi.number().default(3000),
  // DATABASE_URL: Joi.string().uri().required(),
  // LOCAL: Joi.string().valid('true', 'false').default('false'),  
});
