import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

const transporter = nodemailer.createTransport(
    process.env.NODE_ENV === 'production'
      ? {
          host: process.env.NODEMAIL_HOST || 'smtp.office365.com',
          port: process.env.NODEMAIL_PORT || 587,
          secure: false,
          auth: {
            user: process.env.NODEMAIL_MAIL,
            pass: process.env.NODEMAIL_PASS
          }
        }
      : {
          service: 'gmail',
          auth: {
            user: process.env.NODEMAIL_MAIL,
            pass: process.env.NODEMAIL_PASS
          }
        }
  );
  
export default transporter;