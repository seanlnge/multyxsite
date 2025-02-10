import { env } from "~/env";
import { DeploymentConfiguration } from ".";

const DOCKERFILE = `FROM $BUILD_IMAGE

WORKDIR /app

COPY $CONFIG_FILE_PATTERN ./

RUN $PRE_RUN_COMMANDS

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
      - docker build -t multyxecr:$BUILD_NAME .
      - docker tag multyxecr:$BUILD_NAME $AWS_ACCOUNT_ID.dkr.ecr.$AWS_DEFAULT_REGION.amazonaws.com/multyxecr:$BUILD_NAME
  post_build:
    commands:
      - echo Pushing the Docker image to ECR...
      - docker push $AWS_ACCOUNT_ID.dkr.ecr.$AWS_DEFAULT_REGION.amazonaws.com/multyxecr:$BUILD_NAME

artifacts:
  files:
    - '**/*'`;

export async function GenerateDockerImage(config: DeploymentConfiguration) {
    const runCommandStr = config.runCommand
        .split(" ")
        .map(part => `"${part}"`)
        .join(", ");

    const [configFilePattern, buildImage, ...preRunCommands] = (() => {
        if(config.technology == "javascript") return [
            "package*.json",
            "node:18-alpine",

            // Create package.json if it doesn't already exist, and install packages
            "([ -f package.json ] || npm init -y) && npm install"
        ];

        if(config.technology == "typescript") return [
            "package*.json tsconfig.json",
            "node:18-alpine",

            // Download tsc, create tsconfig.json, create package.json, and install packages
            "npm install typescript -g",
            "if [ ! -f tsconfig.json ]; then tsc --init; fi",
            "if [ ! -f package.json ]; then npm init -y; fi",
            "npm install --production",
        ];

        // Should never get here
        return [".", "node:18-alpine", "echo fuck"];
    })();

    return DOCKERFILE
        .replaceAll("$BUILD_IMAGE", buildImage)
        .replaceAll("$PRE_RUN_COMMANDS", preRunCommands.join("\nRUN "))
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
