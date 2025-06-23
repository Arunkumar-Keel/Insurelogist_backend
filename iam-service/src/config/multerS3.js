import multer from "multer";
import multerS3 from "multer-s3";
import dotenv from "dotenv";
import s3 from "./s3.js"

dotenv.config();

export const getUploadFolder = (fieldName) => {

    const folderMapping = {
        eventImage: process.env.EVENT_IMAGE,
        volunteerResume: process.env.VOLUNTEER_RESUME,
        accreditationImg: process.env.ACCREDIATION_IMG,   
        sobImage: process.env.SOB_IMG,
        complaintAttachment: process.env.COMPLAINT_ATTACHMENT,
        document: process.env.DOCUMENT,
        birthCertificate: process.env.BIRTHCERTIFICATE,
        medicalRecord: process.env.MEDICALRECORD
    };

    return folderMapping[fieldName] || "default/";
};

export const FILE_RULES = {
    eventImage: {
        allowedTypes: ["image/jpeg", "image/png", "image/svg+xml", "image/webp", "image/gif"],
        sizeLimit: 50 * 1024 * 1024,
    },
    volunteerResume: {
        allowedTypes: ["application/pdf", "application/msword"],
        sizeLimit: 50 * 1024 * 1024,
    },
    accreditationImg: {
        allowedTypes: ["image/jpeg", "image/png", "image/svg+xml", "image/webp", "image/gif"],
        sizeLimit: 50 * 1024 * 1024,
    },
    sobImage: {
        allowedTypes: ["image/jpeg", "image/png", "image/svg+xml", "image/webp", "image/gif"],
        sizeLimit: 50 * 1024 * 1024,
    },
    complaintAttachment: {
        allowedTypes: ["image/jpeg", "image/png", "image/svg+xml", "image/webp", "application/pdf", "application/msword", "image/gif"],
        sizeLimit: 50 * 1024 * 1024,
    },
    document: {
        allowedTypes: [    
            "image/jpeg", "image/png", "image/svg+xml", "image/webp", "image/gif",
    
            "application/pdf", 
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/vnd.ms-excel",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "application/vnd.ms-powerpoint",
            "application/vnd.openxmlformats-officedocument.presentationml.presentation",
            "text/plain",
    
            "audio/mpeg",
            "audio/ogg", 
            "audio/wav",
    
            "video/mp4", 
            "video/ogg", 
            "video/webm"
        ],
        sizeLimit: 100 * 1024 * 1024,
    },
    birthCertificate: {
        allowedTypes: ["image/jpeg", "image/png", "image/svg+xml", "image/webp", "application/pdf", "application/msword", "image/gif"],
        sizeLimit: 50 * 1024 * 1024,
    },
    medicalRecord: {
        allowedTypes: ["image/jpeg", "image/png", "image/svg+xml", "image/webp", "application/pdf", "application/msword", "image/gif"],
        sizeLimit: 50 * 1024 * 1024,
    },
    
};

const fileFilter = (req, file, cb) => {
    const fieldName = file.fieldname;
    const rules = FILE_RULES[fieldName];    
    
    if (!rules) {
        return cb(new Error("Invalid field name."), false);
    }

    if (!rules.allowedTypes.includes(file.mimetype)) {
        const uploadErr = new Error("This file type is not supported")
        uploadErr.message = {
            message: "File type is not supported",
            allowedFileTypes:rules.allowedTypes.join(", ")}
        return cb((uploadErr), false);
    }

    cb(null, true);
};

const storage = process.env.NODE_ENV === "production" ? 
    multerS3({
        s3: s3,
        bucket: process.env.DO_SPACES_BUCKET,
        acl: "public-read",
        contentType: multerS3.AUTO_CONTENT_TYPE,
        key: (req, file, cb) => {
            const originalName = file.originalname.split(".")[0]; 
            const fileExtension = file.originalname.split(".").pop();
            const timestamp = Date.now();
            const folder = getUploadFolder(file.fieldname);
            const fileName = `./${folder}${originalName}_${timestamp}.${fileExtension}`;
            cb(null, fileName);
        },
    }) 
    : 
    multer.diskStorage({
        destination: (req, file, cb) => {                        
            const folder = `./${getUploadFolder(file.fieldname)}`;
            fs.mkdirSync(folder, { recursive: true });
            cb(null, folder);
        },
        filename: (req, file, cb) => {
            const originalName = file.originalname.split(".")[0]; 
            const fileExtension = file.originalname.split(".").pop();
            const timestamp = Date.now();
            const fileName = `${originalName}_${timestamp}.${fileExtension}`; 
            cb(null, fileName);
        }
    });


const upload = multer({
        storage,
        fileFilter,
        limits: {
            fileSize: 50 * 1024 * 1024,
        },
    });

export default upload;