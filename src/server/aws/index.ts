import type { FolderStructure } from "../workspace";
import { DeleteClientFiles, DeleteServerFiles, StoreClientFiles, StoreServerFiles } from "./s3";
import { GetRunningSpaceData } from "./redis";
import { CheckDeployFlowStatus, StartDeployFlow, StartUndeployFlow } from "./sfn";
import type { VCPUOptions } from "../db/schema";
import { GenerateBuildspec, GenerateDockerImage } from "./buildfiles";

export type DeploymentConfiguration = {
    spaceId: number;
    region: string;
    technology: "javascript" | "typescript";
    runCommand: string;
    serverFiles: FolderStructure;
    clientFiles: FolderStructure;
    vCPU: typeof VCPUOptions[number];
    gbRAM: string;
    terminationMinutes: number;
    maxPlayers: number;
    forceSignIn: boolean;
};

export const aws = {
    build: {
        GenerateBuildspec,
        GenerateDockerImage,
    },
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