import type { FolderStructure } from "../workspace";
import { StoreClientFiles, StoreServerFiles } from "./s3";
import { CacheRunningIp } from "./redis";
import { CheckDeployFlowStatus, StartDeployFlow } from "./sfn";

export type DeploymentConfiguration = {
    gameId: number;
    region: string;
    technology: "javascript" | "typescript";
    runCommand: string;
    serverFiles: FolderStructure;
    clientFiles: FolderStructure;
};

export const aws = {
    s3: {
        StoreServerFiles,
        StoreClientFiles
    },
    sfn: {
        StartDeployFlow,
        CheckDeployFlowStatus
    },
    redis: {
        CacheRunningIp
    }
};