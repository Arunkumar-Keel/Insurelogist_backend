import Joi from "joi";

export const registerSchema = Joi.object({
    fullName: Joi.string().trim().min(2).max(50).required(),
    username: Joi.string().trim().min(2).max(50).required(),
    email: Joi.string().email().required(),
    mobileNo: Joi.string().pattern(/^\+?[0-9]{10,15}$/) .message("Mobile number must be 10 to 15 digits, optionally with a '+' with country code").required(),
    password: Joi.string().pattern(/^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,20}$/).required().messages({
        "string.pattern.base": "Password must be 8-20 characters long and include at least one letter, one number, and one special character.",
        "string.empty": "Password is required."
    }),
    confirmPassword: Joi.string().valid(Joi.ref('password')).required().messages({
        "any.only": "Confirm password must match the password."
    })    
});

export const emailSchema = Joi.object({
    email: Joi.string().email().required(),
});

export const loginSchema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
});

export const passwordResetSchema = Joi.object({
    token: Joi.string().optional(),
    newPassword: Joi.string().pattern(/^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,20}$/).required().messages({
        "string.pattern.base": "Password must be 8-20 characters long and include at least one letter, one number, and one special character.",
        "string.empty": "Password is required."
    }),
    confirmPassword: Joi.string().valid(Joi.ref('newPassword')).required().messages({
        "any.only": "Confirm password must match new password."
    })    
});