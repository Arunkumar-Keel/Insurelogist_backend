import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { Op } from "sequelize";
import db from '../../database/models/index.js';
import { generateUniqueId } from '../../utils/utilFn.js';

const { User, VerificationToken, Role, UserRoles } = db;

export const verifyCaptcha = async (captchaToken) => {
    const secretKey = process.env.CAPTCHA_SECRET_KEY;
    const verificationURL = `https://www.google.com/recaptcha/api/siteverify?secret=${secretKey}&response=${captchaToken}`;

    try {
        const response = await axios.post(verificationURL);      
        
        return response.data.success;
    } catch (error) {
        //console.error('Captcha verification failed:', error);
        return false;
    }
};

export const getRedirectUrl = (role) => {
  const roleRedirects = {
    staff: "/staff",
    admin: "/admin",
    "super-admin": "/admin",
    student: "/student",
  };

  return roleRedirects[role] || "/student";
};


export const findUser = async ({ email, id, googleId }) => {
    const whereClause = {};

    if (email) whereClause.email = email.toLowerCase();
    if (id) whereClause.id = id;
    if (googleId) whereClause.googleId = googleId;
    
    const user = await global.dbQuery.findOne(User, whereClause, [
      {
          model: Role,
          through: { attributes: [] },
          attributes: ['name'],
      }
  ], { raw: true, nest: true });

    if (!user) return null;

    const { Roles, ...userWithoutRoles } = user;

    return {
        ...userWithoutRoles,
        role: Roles?.name || null,
    };
};

// console.log(await findUser({email:"123.com"}));


export const generateHash = async (data) => {
  const saltRounds = 10;
  return await bcrypt.hash(data, saltRounds);
}

export const createUser = async ({ fullName, username, email, mobileNo=null, password=null, roleName="student", googleId=null, oauthRefreshToken=null, isVerified=false  }) => {
    const lowerCasedEmail = email.toLowerCase();

    let hashedPassword = null;
    if (password) {
        hashedPassword = await generateHash(password);
    }

    const userId = generateUniqueId(6, "CTS", true);

    const transaction = await User.sequelize.transaction();

    try {
        const verifiedStatus = roleName === "super-admin" ? true : isVerified;


        const user = await global.dbQuery.create(User, 
          {
            userId,
            username,
            fullName,
            mobileNo,
            email: lowerCasedEmail,
            password: hashedPassword,
            googleId: googleId,
            oauthRefreshToken,
            isVerified: verifiedStatus
          }, 
          {transaction}
        );
        
        const role = await global.dbQuery.findOne(Role, { name: roleName }, [], {transaction});

        if (!role) {
            throw new Error("Role not found");
        }
        
        await dbQuery.create(UserRoles, {
            userId: user.id,
            roleId: role.id,
        }, 
        {transaction}
        );
        
        await transaction.commit();

        return user;
    } catch (error) {
        await transaction.rollback();
        throw error;
    }
};

export const createSuperAdmin = async ({ fullName, username, email, mobileNo, password }) => {
  try {    
    const existingUser = await findUser({email:email})        

    if (!existingUser) {        
        await createUser({ 
            fullName: fullName, 
            username: username, 
            email: email, 
            mobileNo: mobileNo, 
            password: password, 
            roleName: "super-admin" 
        });

        console.log("Super-admin created successfully.");
    } else {
        console.log("Super-admin already exists. Skipping creation.");
    }
} catch (error) {
    console.error("Error in initializing super-admin:", error);
}
} 

export const updateUser = async (userId, updatedFields) => {
  try {
      const updatedUser = await global.dbQuery.update(
          User,
          updatedFields,
          { id: userId }
      );

      return updatedUser[0] || null;
  } catch (error) {
      throw new Error(`User update failed: ${error.message}`);
  }
};

export const generateVerificationLink = async (userId, type) => {
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = await generateHash(verificationToken);
    const expiry = Date.now() + 3600000;

    await global.dbQuery.create(VerificationToken, {
        userId,
        token: hashedToken,
        expiry,
        type
    });

    let verificationLink; 
    if (type === "email-verification"){
    verificationLink = `${process.env.CLIENT_URL}/auth/verify-email?token=${verificationToken}`;
    } else if (type === "password-reset") {
    verificationLink = `${process.env.CLIENT_URL}/auth/reset-password?token=${verificationToken}`;
    }

    return verificationLink;
};

export const verifyTokenAndUpdateService = async (token, newPassword) => {
  try {
    const tokenRecords = await global.dbQuery.findAll(VerificationToken, 
        {     
            expiry: { [Op.gt]: new Date() }
        },
        [{ model: User, required: true }]
    );        

    if (!tokenRecords || tokenRecords.length === 0) {
      return { success: false, message: "Invalid or expired token" };
    }

    let tokenRecord = null;
    for (const record of tokenRecords) {
      const isMatch = await bcrypt.compare(token, record.token);
      if (isMatch) {
        tokenRecord = record;
        break;
      }
    }    

    if (!tokenRecord) {
      return { success: false, message: "Invalid or expired token" };
    }

    if (tokenRecord.type === "email-verification") {
      await tokenRecord.User.update({ isVerified: true });
      await tokenRecord.destroy();
    } else if (tokenRecord.type === "password-reset") {
      const hashedPassword = await generateHash(newPassword);
      await tokenRecord.User.update({ password: hashedPassword });
      await tokenRecord.destroy();            
    }

    return { success: true, message: "Token verified and data updated successfully"};
  } catch (error) {
    console.error(error);
    throw new Error("Internal server error");
  }
};

export const destroyUserVerificationToken = async (userId) => {
  try {      
      const existingToken = await global.dbQuery.findOne(VerificationToken, { userId });

      if (!existingToken) {
          console.log("No existing verification token found, continuing...");
          return;
      }
      
      await global.dbQuery.destroy(VerificationToken, { userId });      
      
  } catch (error) {
    throw new Error("Internal server error");
  }
};

