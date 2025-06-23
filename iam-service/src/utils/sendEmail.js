import fs from 'fs';
import path from 'path';
import transporter from '../config/transporter.js';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const sendMail = async (toEmail, subject, templateName, replacements) => {
  try {    
    let emailTemplate = fs.readFileSync(
      path.join(__dirname, `../views/${templateName}.html`),
      'utf8'
    );
    
    emailTemplate = emailTemplate.replace(
      /{{#if (\w+)}}([\s\S]*?){{\/if}}/g,
      (match, key, content) => (replacements[key] ? content : '')
    );

    for (const key in replacements) {
      const regex = new RegExp(`{{${key}}}`, 'g');
      emailTemplate = emailTemplate.replace(regex, replacements[key] || '');
    }

    const mailOptions = {
      from: `Cummings Tamil School <${process.env.NODEMAIL_MAIL}>`,
      to: toEmail,
      subject,
      html: emailTemplate,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Email sent: ${info.response}`);
  } catch (error) {
    console.error(`Error sending email: ${error.message}`);
    throw error;
  }
};
