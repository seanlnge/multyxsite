import {
    PutObjectCommand,
    S3Client,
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

export async function StoreServerFiles(gameId: number, serverFiles: FolderStructure) {
    const commands: PutObjectCommand[] = [];

    function recurse(folder: FolderStructure, path: string[] = []) {
        for(const child of folder.children) {
            const childPath = [...path, child.name];

            if("children" in child) {
                recurse(child, childPath);
                continue;
            }

            const s3Key = gameId + '/' + childPath.join('/');
            commands.push(new PutObjectCommand({
                Bucket: env.S3_BUCKET,
                Key: s3Key,
                Body: child.content,
                ContentType: 'application/zip',
            }));
        }
    }
    recurse(serverFiles);

    await Promise.all(commands.map(command => s3Client.send(command)));
    return gameId + '/server.zip';
}