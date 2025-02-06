import {
    PutObjectCommand,
    S3Client
} from "@aws-sdk/client-s3";

import { env } from "~/env";

import { FolderStructure } from "../workspace";

// Initialize AWS clients
const s3Client = new S3Client({
    region: "us-east-2",
    credentials: {
        accessKeyId: env.AWS_ACCESS_KEY,
        secretAccessKey: env.AWS_SECRET_KEY
    }
});

async function zipFolderStructure(files: FolderStructure) {
    return "zip file";
}

export async function StoreServerFiles(gameId: number, serverFiles: FolderStructure) {
    const fileContent = await zipFolderStructure(serverFiles);

    const putObjectCommand = new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: gameId + '/server.zip',
        Body: fileContent,
        ContentType: 'application/zip',
    });

    await s3Client.send(putObjectCommand);

    return gameId + '/server.zip';
}