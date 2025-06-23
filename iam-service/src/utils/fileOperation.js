import axios from 'axios';
import fs from 'fs';
import pathExt from 'path'
import { GetObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { DeleteObjectCommand} from '@aws-sdk/client-s3';
import { getUploadFolder } from '../config/multerS3.js';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = pathExt.dirname(__filename);

const setResponseHeaders = (res, fileName, contentType) => {
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Type', contentType || 'application/octet-stream');
  };
  
const streamFile = (data, res, next) => {
    data.pipe(res);
    data.on('error', (err) => next(err));
};

export const downloadFile = async (res, fileName, path, next) => {
    
  try {
    
    let response;

    if (process.env.NODE_ENV === 'development') {

      response = await axios({
        url: `${process.env.STORAGE_BASE_URL}${path}${fileName}`,
        method: 'GET',
        responseType: 'stream',
      });

    } else {

      const command = new GetObjectCommand({
        Bucket: process.env.DO_SPACES_BUCKET,
        Key: `${path}${fileName}`,
        ResponseContentDisposition: `attachment; filename="${fileName}"`,
      });

      const signedUrl = await getSignedUrl(s3, command, { expiresIn: 300 });

      response = await axios({
        url: signedUrl,
        method: 'GET',
        responseType: 'stream',
      });
    }
    
    setResponseHeaders(res, fileName, response.headers['content-type']);

    streamFile(response.data, res, next);
  } catch (err) {
    throw err;
  }
};


export const deleteFile = async ({path=null, field=null, fileName}) => {

  console.log(path, field, fileName, "ygfyusegfd");
  

    const fullPath = path ? path : getUploadFolder(field)
    const key = `${fullPath}${fileName}`    
    
    try {
        if (process.env.NODE_ENV === 'development') {     
            const filePath = pathExt.join(__dirname, '..', key); 
            
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
                console.log(`Deleted local file: ${filePath}`);
            }
        } else {      
        const command = new DeleteObjectCommand({
            Bucket: process.env.DO_SPACES_BUCKET,
            Key: key,
        });

        await s3.send(command);      
        }
    } catch (err) {    
        throw err;
    }
};


export const checkFileExists = async ({ path = null, field = null, fileName }) => {
    const fullPath = path ? path : getUploadFolder(field);
    const key = `${fullPath}${fileName}`;

    try {
        if (process.env.NODE_ENV === 'development') {            
            const filePath = pathExt.join(__dirname, '..', key);
            if (fs.existsSync(filePath)) {
                console.log(`File exists locally: ${filePath}`);
                return true;
            } else {
                console.warn(`Local file not found: ${filePath}`);
                return false;
            }
        } else {            
            const command = new HeadObjectCommand({
                Bucket: process.env.DO_SPACES_BUCKET,
                Key: key,
            });

            await s3.send(command);            
            return true;
        }
    } catch (err) {
        if (err.name === 'NotFound') {            
            return false;
        }
        throw err;
    }
};