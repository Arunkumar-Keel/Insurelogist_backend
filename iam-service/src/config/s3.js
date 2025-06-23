import { S3Client } from "@aws-sdk/client-s3";
import { fromEnv } from "@aws-sdk/credential-provider-env"; 

const s3 = new S3Client({
    endpoint: process.env.DO_ENDPOINT,
    region: "us-east-1",
    credentials: fromEnv(),
    forcePathStyle: true,
});

//console.log(fromEnv());


export default s3;