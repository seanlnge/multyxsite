import type { FolderStructure } from "../workspace";
import { BuildDockerImage } from "./codebuild";
import { StoreServerFiles } from "./s3";

export type DeploymentConfiguration = {
    gameId: number;
    region: string;
    openPort: number;
    technology: "javascript" | "typescript";
    runCommand: string;
    serverFiles: FolderStructure;
    clientFiles: FolderStructure;
};

export const aws = {
    s3: {
        StoreServerFiles
    },
    codebuild: {
        BuildDockerImage
    }
};