import { DescribeExecutionCommand, SFNClient, StartExecutionCommand } from "@aws-sdk/client-sfn";
import { env } from "~/env";
import type { DeploymentConfiguration } from ".";
import { GetRunningIp } from "./redis";

const stepFunctionClient = new SFNClient({
    region: "us-east-2",
    credentials: {
        accessKeyId: env.AWS_ACCESS_KEY,
        secretAccessKey: env.AWS_SECRET_KEY
    }
});

const ExecutionArnMap: Map<number, string> = new Map();

export async function StartDeployFlow(config: DeploymentConfiguration) {
    const sfnInput = {
        gameId: config.gameId,
        pollTime: 6,
        region: config.region
    }

    const exec = await stepFunctionClient.send(new StartExecutionCommand({
        stateMachineArn: env.STEP_FUNCTION_ARN,
        input: JSON.stringify(sfnInput)
    }));

    if(!exec.executionArn) return false;
    ExecutionArnMap.set(config.gameId, exec.executionArn);
    return true;
}

export async function CheckDeployFlowStatus(gameId: number) {
    const running = await GetRunningIp(gameId);
    if(running) return "RUNNING";
    
    const executionArn = ExecutionArnMap.get(gameId);
    if(!executionArn) return "FAILED";

    const command = new DescribeExecutionCommand({ executionArn });
    const response = await stepFunctionClient.send(command);
    return response.status;
}