import {
    BatchGetBuildsCommand,
    CodeBuildClient,
    StartBuildCommand,
    StartBuildCommandInput
} from "@aws-sdk/client-codebuild";

import { env } from "~/env";
import type { DeploymentConfiguration } from ".";

// Create a client instance (ensure the region and credentials are configured)
const codebuildClient = new CodeBuildClient({
    region: "us-east-2",
    credentials: {
        accessKeyId: env.AWS_ACCESS_KEY,
        secretAccessKey: env.AWS_SECRET_KEY,
    }
});

export async function BuildDockerImage(config: DeploymentConfiguration) {
    // Parameters for starting the build
    const params: StartBuildCommandInput = {
        projectName: "multyxcodebuild1",
        sourceLocationOverride: `${env.S3_BUCKET}/${config.gameId}/build.zip`,
        imageOverride: "aws/codebuild/standard:6.0",
        timeoutInMinutesOverride: 5
    };
  
    const command = new StartBuildCommand(params);
    return await codebuildClient.send(command);
}

export async function CheckBuildStatus(buildId: string) {
    const command = new BatchGetBuildsCommand({
        ids: [buildId],
    });
  
    const response = await codebuildClient.send(command);
    return response.builds?.[0]?.buildStatus;
}