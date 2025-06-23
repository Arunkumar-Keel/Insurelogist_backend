import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import GoogleStrategy from 'passport-google-oauth2';
import bcrypt from 'bcrypt';
import { createUser, findUser, updateUser } from '../../services/auth/authService.js'


passport.serializeUser((user, cb) => {
  process.nextTick(() => cb(null, user.id));
});

passport.deserializeUser(async (id, cb) => {
  try {
    const user = await findUser({id:id})

    if (user) {
      cb(null, user);
    } else {
      cb(new Error('User not found'));
    }
  } catch (err) {
    cb(err);
  }
});

passport.use(
  'local',
  new LocalStrategy(
    { usernameField: 'email', passwordField: 'password' },
    async (email, password, cb) => {
      try {
        const user = await findUser({email:email});                

        if (!user) {
          return cb(null, false, { message: 'Incorrect email.' });
        }

        if (!user.password) {
          return cb(null, false, { message: 'The email address is already in use by another account.' });
        }

        const valid = await bcrypt.compare(password, user.password);
        if (valid) {
          return cb(null, user);
        } else {
          return cb(null, false, { message: 'Incorrect password.' });
        }
      } catch (err) {
        return cb(err);
      }
    }
  )
);

passport.use(
  'google',
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID ,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,            
    },
    async (accessToken, refreshToken, profile, cb) => {      
      console.log(accessToken, "access");
      console.log(refreshToken, "reftoken");
      
      try {
        const googleId = profile.id;
        const email = profile.emails[0].value;
        const firstName = profile.name.givenName;
        const lastName = profile.name.familyName;
        const fullName = firstName + ' ' + lastName;

        const user = await findUser({googleId:googleId});   

        if (user) {
          return cb(null, user);
        } else {          
          const user = await findUser({email:email});   

          if (user) {
            const updatedUser = await updateUser(user.id, { googleId, oauthRefreshToken:refreshToken, isVerified: true });

            return cb(null, updatedUser || user); 
          } else {               
                     
           const newUser = await createUser({          
              fullName,
              username: fullName,
              email,              
              googleId: googleId,
              oauthRefreshToken:refreshToken,
              isVerified: true,              
            });  

            return cb(null, newUser);
          }
        }
      } catch (err) {
        return cb(err);
      }
    }
  )
);