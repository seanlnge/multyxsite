import type { FolderStructure } from "../workspace";
import { BuildDockerImage } from "./codebuild";
import { StoreServerFiles } from "./s3";
import { env } from "~/env";

export type DeploymentConfiguration = {
    gameId: number;
    buildImage: string;
    region: string;
    openPort: number;
    technology: "javascript" | "typescript";
    runCommand: string;
    serverFiles: FolderStructure;
    clientFiles: FolderStructure;
};

const DOCKERFILE = `FROM $BUILD_IMAGE

WORKDIR /app

COPY $CONFIG_FILE_PATTERN ./

RUN $PRE_RUN_COMMAND

COPY . .

EXPOSE $OPEN_PORT

CMD [$RUN_COMMANDS]`;

const BUILDSPEC = `version: 0.2

phases:
  pre_build:
    commands:
      - echo Logging in to Amazon ECR...
      - aws ecr get-login-password --region $AWS_DEFAULT_REGION | docker login --username AWS --password-stdin $AWS_ACCOUNT_ID.dkr.ecr.$AWS_DEFAULT_REGION.amazonaws.com
  build:
    commands:
      - echo Building the Docker image...
      - docker build -t $BUILD_NAME .
      - docker tag $BUILD_NAME:latest $AWS_ACCOUNT_ID.dkr.ecr.$AWS_DEFAULT_REGION.amazonaws.com/$BUILD_NAME:latest
  post_build:
    commands:
      - echo Pushing the Docker image to ECR...
      - docker push $AWS_ACCOUNT_ID.dkr.ecr.$AWS_DEFAULT_REGION.amazonaws.com/$BUILD_NAME:latest

artifacts:
  files:
    - '**/*'`;

export async function GenerateDockerImage(config: DeploymentConfiguration) {
    const runCommandStr = config.runCommand
        .split(" ")
        .map(part => `"${part}"`)
        .join(", ");

    const [configFilePattern, preRunCommand] = (() => {
        // If package.json doesn't exist create it, and install packages
        if(config.technology == "javascript") return [
            "package*.json",
            "([ -f package.json ] || npm init -y) && npm install"
        ];

        // If package.json doesn't exist create it, if tsconfig.json doesn't exist create it, and install packages
        if(config.technology == "typescript") return [
            "package*.json tsconfig.json",
            "([ -f package.json ] || npm init -y) && ([ -f tsconfig.json ] || tsc --init) && npm install"
        ];

        // Should never get here
        return [".", "echo fuck"];
    })();

    return DOCKERFILE
        .replaceAll("$BUILD_IMAGE", config.buildImage)
        .replaceAll("$PRE_RUN_COMMAND", preRunCommand)
        .replaceAll("$CONFIG_FILE_PATTERN", configFilePattern)
        .replaceAll("$OPEN_PORT", config.openPort.toString())
        .replaceAll("$RUN_COMMANDS", runCommandStr);
}

export async function GenerateBuildspec(config: DeploymentConfiguration) {
    return BUILDSPEC
        .replaceAll("$BUILD_NAME", "build-" + config.gameId)
        .replaceAll("$AWS_DEFAULT_REGION", config.region)
        .replaceAll("$AWS_ACCOUNT_ID", env.AWS_CODEBUILD_ROLE_ID);
}

export const aws = {
    s3: {
        StoreServerFiles
    },
    codebuild: {
        BuildDockerImage
    }
};