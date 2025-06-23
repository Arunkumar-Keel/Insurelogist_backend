// import { FILE_RULES } from '../config/multerS3.js';
import { deleteFile } from '../../iam-service/src/utils/fileOperation.js';

export const errorHandler = async (err, req, res, next) => {

  try {    
    if (req.files) {
        for (const field in req.files) {
            for (const file of req.files[field]) {
                await deleteFile({ field: file.fieldname, fileName: file.filename });
            }
        }
    }
        
    if (req.file) {
        await deleteFile({ field: req.file.fieldname, fileName: req.file.filename });
    }

} catch (deleteErr) {
    return next(deleteErr);
}    

  return handleResponse(res, err.status || 500, err.message || "Internal Server Error", err, true);
};

export const handleResponse = (res = null, status, message, data = null, isError = false) => {
    const response = isError
      ? { error: message } 
      : { success: true, message };
  
    if (data) {
      response.data = data;
    }
  
    if (res) {      
      return res.status(status).json(response);
    }
      
    if (isError) {
      console.error(`Error ${status}: ${message}`);
      if (data) {
        console.error('data:', data);
      }
    } else {
      console.log(`Success ${status}: ${message}`);
      if (data) {
        console.log('data:', data);
      }
    }
  };

// export const checkFileSize = (req, res, next) => {
//   if (!req.files && !req.file) {
//       return next();
//   }

//   const files = req.files ? Object.values(req.files).flat() : [req.file];

//   for (const file of files) {
//       const fieldName = file.fieldname;
//       const rules = FILE_RULES[fieldName];

//       if (rules && file.size > rules.sizeLimit) {
//           return handleResponse(
//               res,
//               400,
//               "File upload failed.",
//               `File size exceeds the allowed limit of ${rules.sizeLimit / (1024 * 1024)}MB.`,
//               true
//           );
//       }
//   }

//   next();
// };


export const multerErrorHandler = (err, req, res, next) => {
  if (err) {              
      return handleResponse(res, 400,  "File upload failed.", {error: err.message}, true );
  }
  next();
};
