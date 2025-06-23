import fs from 'fs';
import { handleResponse } from "./errorMiddleware.js";

export const validateRequest = (schema) => {
    return (req, res, next) => {
        const { error } = schema.validate(req.body, { abortEarly: false });

        if (error) {
            const validationError = new Error("Validation failed");            
            validationError.required = error.details.map((err) => err.message);
            validationError.status = 400;
            return next(validationError);
        }
        next();
    };
};

export const validateQueryRequest = (schema) => {
    return (req, res, next) => {
        const { error } = schema.validate(req.query, { abortEarly: false });

        if (error) {
            const validationError = new Error("Validation failed");            
            validationError.required = error.details.map((err) => err.message);
            validationError.status = 400;
            return next(validationError);
        }
        next();
    };
};