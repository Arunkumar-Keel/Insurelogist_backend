import express from 'express';
import passport from 'passport';
import { registerUser, verifyEmail, resendVerificationEmail, login, logout, requestPasswordReset, resetPassword } from '../../controllers/auth/authController.js';
import { getRedirectUrl } from '../../services/auth/authService.js';
import { validateRequest } from '../../../../libs/middlewares/validateMiddleware.js';
import { emailSchema, loginSchema, passwordResetSchema, registerSchema } from '../../validations/userValidation.js';

const router = express.Router();

router.post('/register-user', validateRequest(registerSchema), registerUser);

router.post('/verify-email', verifyEmail);
router.post('/resend-verification-email',  validateRequest(emailSchema), resendVerificationEmail);

router.post('/login', validateRequest(loginSchema), login);
router.get('/logout', logout);

router.post('/request-password-reset', validateRequest(emailSchema), requestPasswordReset)
router.post('/reset-password', validateRequest(passwordResetSchema), resetPassword)

router.get('/oauth2/google', passport.authenticate('google', 
  {
    scope: [ "profile", "email",   "https://www.googleapis.com/auth/classroom.courses", "https://www.googleapis.com/auth/classroom.rosters",], 
    accessType: "offline",    
    passReqToCallback: true
  }));

router.get('/oauth2/google/callback', passport.authenticate('google', { successRedirect: '/api/auth/oauth2/success', failureRedirect: '/api/auth/oauth2/failure' }));

router.get("/oauth2/success", (req, res) => {
  if (!req.user) {
    return res.redirect(`${process.env.CLIENT_URL}/auth/callback?status=failure`);
  }

  const { role } = req.user;
  const redirectUrl = getRedirectUrl(role);

  res.redirect(`${process.env.CLIENT_URL}/auth/callback?status=success&redirectUrl=${redirectUrl}`);
});

router.get("/oauth2/failure", (req, res) => {
  res.redirect(`${process.env.CLIENT_URL}/auth/callback?status=failure`);
});

export default router;