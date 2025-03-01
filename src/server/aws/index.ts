import type { FolderStructure } from "../workspace";
import { DeleteClientFiles, DeleteServerFiles, StoreClientFiles, StoreServerFiles } from "./s3";
import { GetRunningSpaceData } from "./redis";
import { CheckDeployFlowStatus, StartDeployFlow, StartUndeployFlow } from "./sfn";

export type DeploymentConfiguration = {
    spaceId: number;
    region: string;
    technology: "javascript" | "typescript";
    runCommand: string;
    serverFiles: FolderStructure;
    clientFiles: FolderStructure;
};

export const aws = {
    s3: {
        StoreServerFiles,
        StoreClientFiles,
        DeleteServerFiles,
        DeleteClientFiles
    },
    sfn: {
        StartDeployFlow,
        StartUndeployFlow,
        CheckDeployFlowStatus
    },
    redis: {
        GetRunningSpaceData
    }
};