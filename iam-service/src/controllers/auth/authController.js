import passport from 'passport';
import { handleResponse } from '../../../../libs/middlewares/errorMiddleware.js';
import {verifyCaptcha, findUser, createUser, generateVerificationLink, verifyTokenAndUpdateService, destroyUserVerificationToken, getRedirectUrl} from '../../services/auth/authService.js';
import { sendMail } from '../../utils/sendEmail.js';


export const registerUser = async (req, res) => {
    const { fullName, username, email, mobileNo, password, captchaToken } = req.body;

    try {
        // const isHuman = await verifyCaptcha(captchaToken);
        // if (!isHuman) {
        //   return handleResponse(res, 400, 'Captcha verification failed. Please try again.', null, true);
        // }
        
        const existingUser = await findUser({email: email});

        if (existingUser) {
            return handleResponse(res, 400, 'Email already registered. Please login.', null, true);
        }

        const newUser = await createUser({ fullName, username, email, mobileNo, password, role:"student" });

        const verificationLink = await generateVerificationLink(newUser.id, 'email-verification');

        const replacements = {
          userName: username,
          verificationLink: verificationLink,
        };

        sendMail(email, "Verify Your Email", 'verifyEmail', replacements);        

        return handleResponse(res, 200, 'Registration successful');
    } catch (err) {
        console.error(err);
        return handleResponse(res, 500, 'Internal server error', err.message, true);
    }
};

export const verifyEmail = async (req, res) => {
    const { token } = req.body;        

    try {
        const result = await verifyTokenAndUpdateService(token);

        if (result.success) {
            return handleResponse(res, 200, "Email verified successfully");
        } else {
            return handleResponse(res, 400, result.message, null, true);
        }
    } catch (err) {        
        return handleResponse(res, 500, 'Internal server error', err.message, true);
    }
}

export const resendVerificationEmail = async (req, res) => {
    const {email} = req.body

    try {
        const user = await findUser({email:email});        

        if(!user) {
            return handleResponse(res, 400, "User not found. Please register.", null, true)
        }

        if (user.isVerified) {
            return handleResponse(res, 400, "Account already verified. Please login.", null, true)
        }

        await destroyUserVerificationToken(user.id)

        const verificationLink = await generateVerificationLink(user.id, 'email-verification');        
                
        const replacements = {
          userName: user.username,
          verificationLink: verificationLink,
        };

        sendMail(user.email, "Verify Your Email", 'verifyEmail', replacements);   

        return handleResponse(res, 200, "Verification mail sent successfully.")

    } catch (err) {
        return handleResponse(res, 500, 'Internal server error', err.message, true);
    }
}

export const login = (req, res, next) => {
    passport.authenticate('local', async (err, user, info) => {
      if (err) return handleResponse(res, 500, 'Internal server error', err.message, true);
  
      if (!user) {
        const message = info && info.message ? info.message : 'Invalid login credentials';
        return handleResponse(res, 400, 'Invalid login credentials', message, true);        
      }

      try {
        req.logIn(user, (err) => {
          if (err) return handleResponse(res, 500, 'Failed to login user', err.message, true);
  
          req.session.save((err) => {
            if (err) {
              if (err) return handleResponse(res, 500, 'Session error', err.message, true);
            }                        
  
            const redirectUrl = getRedirectUrl(user.role);
  
            return handleResponse(res, 200, 'Login successfully.', redirectUrl, false);
          });
        });
      } catch (err) {
        return handleResponse(res, 500, 'Internal server error', err.message, true);
      }
    })(req, res, next);
  };

export const logout = (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    req.session.destroy((err) => {
      if (err) return handleResponse(res, 500, 'Failed to destroy session', null, true);

      res.clearCookie('connect.sid', { path: '/' });
      return handleResponse(res, 200, 'Logout successfully.', null, false);
    });
  });
};

export const requestPasswordReset = async (req, res) => {
  const { email } = req.body;

  try {
    const user = await findUser({email:email});        

    if(!user) {
        return handleResponse(res, 400, "User not found. Please register.", null, true)
    }

    await destroyUserVerificationToken(user.id)

    const verificationLink = await generateVerificationLink(user.id, 'password-reset');

    const replacements = {
      userName: user.username,
      resetLink: verificationLink,
    };

    sendMail(user.email, "Reset Your Password", 'resetPassword', replacements);   

    return handleResponse(res, 200, 'Password reset email sent successfully', null, false);    
  } catch (err) {
    return handleResponse(res, 500, 'Internal server error', err.message, true);
  }
};

export const resetPassword = async (req, res) => {
  const { token, newPassword } = req.body;

  try {
    const verifiedUser = await verifyTokenAndUpdateService(token, newPassword)
    console.log(verifiedUser, "minee");
    
    if (!verifiedUser.success) return handleResponse(res, 400, 'Invalid or expired token', null, true);    

    return handleResponse(res, 200, 'Password reset successfully', null, false); 
  } catch (err) {
    return handleResponse(res, 500, 'Internal server error', err.message, true);
  }
};


