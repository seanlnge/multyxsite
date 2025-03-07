import { DescribeExecutionCommand, SFNClient, StartExecutionCommand } from "@aws-sdk/client-sfn";
import { env } from "~/env";
import type { DeploymentConfiguration } from ".";
import { GetRunningSpaceData } from "./redis";
import { DeleteClientFiles, DeleteServerFiles } from "./s3";

const stepFunctionClient = new SFNClient({
    region: "us-east-2",
    credentials: {
        accessKeyId: env.AWS_ACCESS_KEY,
        secretAccessKey: env.AWS_SECRET_KEY
    }
});

const ExecutionArnMap: Map<number, string> = new Map();

export async function StartDeployFlow(config: DeploymentConfiguration, buildServer: boolean) {
    const spaceData = await GetRunningSpaceData(config.spaceId);
    if(spaceData?.status == "running") await StartUndeployFlow(config.spaceId, true);

    const sfnInput = {
        spaceId: config.spaceId,
        region: config.region,
        vCPU: config.vCPU,
        gbRAM: config.gbRAM,
        terminationMinutes: config.terminationMinutes,
        maxPlayers: config.maxPlayers,
        forceSignIn: config.forceSignIn,
        buildServer
    };

    const exec = await stepFunctionClient.send(new StartExecutionCommand({
        stateMachineArn: env.DEPLOY_SFN_ARN,
        input: JSON.stringify(sfnInput)
    }));

    if(!exec.executionArn) return false;
    ExecutionArnMap.set(config.spaceId, exec.executionArn);
    return true;
}

export async function StartUndeployFlow(spaceId: number, terminate: boolean) {
    const spaceData = await GetRunningSpaceData(spaceId);
    if(spaceData?.status != "running") return false;

    const sfnInput = {
        spaceId: spaceId,
        arn: spaceData.arn,
        operation: terminate ? "deleting" : "pausing"
    };

    const exec = await stepFunctionClient.send(new StartExecutionCommand({
        stateMachineArn: env.UNDEPLOY_SFN_ARN,
        input: JSON.stringify(sfnInput)
    }));

    if(!exec.executionArn) return false;
    ExecutionArnMap.set(spaceId, exec.executionArn);
    return true;
}

export async function CheckDeployFlowStatus(spaceId: number) {
    const spaceData = await GetRunningSpaceData(spaceId);
    if(spaceData?.status == "running") {
        ExecutionArnMap.delete(spaceId);
        return "SUCCEEDED";
    }
    
    const executionArn = ExecutionArnMap.get(spaceId);
    if(!executionArn) return "FAILED";

    const command = new DescribeExecutionCommand({ executionArn });
    const response = await stepFunctionClient.send(command);
    return response.status;
}