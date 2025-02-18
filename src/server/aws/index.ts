import type { FolderStructure } from "../workspace";
import { BuildDockerImage, CheckBuildStatus } from "./codebuild";
import { DeployECSTask, CheckDeployStatus } from "./ecs";
import { StoreServerFiles } from "./s3";
import { CacheRunningIp } from "./redis";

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
        StoreServerFiles
    },
    codebuild: {
        BuildDockerImage,
        CheckBuildStatus,
    },
    ecs: {
        DeployECSTask,
        CheckDeployStatus
    },
    redis: {
        CacheRunningIp
    }
};