import { DescribeExecutionCommand, SFNClient, StartExecutionCommand } from "@aws-sdk/client-sfn";
import { env } from "~/env";
import type { DeploymentConfiguration } from ".";
import { GetRunningGameData } from "./redis";
import type { Workspace } from "../db/schema";

const stepFunctionClient = new SFNClient({
    region: "us-east-2",
    credentials: {
        accessKeyId: env.AMAZON_ACCESS_KEY,
        secretAccessKey: env.AMAZON_SECRET_KEY
    }
});

const ExecutionArnMap = new Map<number, string>();

export async function StartDeployFlow(config: DeploymentConfiguration, workspace: Workspace) {
    const gameData = await GetRunningGameData(config.gameId);
    if(gameData) await StartUndeployFlow(config.gameId, true, "Restarting game with new deployment");

    const sfnInput = {
        gameId: config.gameId,
        vCPU: config.vCPU,
        gbRAM: config.gbRAM,
        terminationMinutes: config.terminationMinutes,
        maxPlayers: config.maxPlayers,
        forceSignIn: config.forceSignIn,
        version: config.version,
        nodes: workspace.nodes,
        codes: workspace.codes,
    };

    const exec = await stepFunctionClient.send(new StartExecutionCommand({
        stateMachineArn: env.DEPLOY_SFN_ARN,
        input: JSON.stringify(sfnInput)
    }));

    if(!exec.executionArn) return false;
    ExecutionArnMap.set(config.gameId, exec.executionArn);
    return true;
}

export async function StartUndeployFlow(gameId: number, terminate: boolean, reason?: string) {
    const gameData = await GetRunningGameData(gameId);
    if(gameData?.status != "running") return false;

    const sfnInput = {
        gameId: gameId,
        arn: gameData.arn,
        operation: terminate ? "stopping" : "pausing",
        reason: reason ?? (terminate ? "User requested termination" : "User requested pause")
    };

    const exec = await stepFunctionClient.send(new StartExecutionCommand({
        stateMachineArn: env.UNDEPLOY_SFN_ARN,
        input: JSON.stringify(sfnInput)
    }));

    if(!exec.executionArn) return false;
    ExecutionArnMap.set(gameId, exec.executionArn);
    return true;
}

export async function CheckDeployFlowStatus(gameId: number) {
    const gameData = await GetRunningGameData(gameId);
    if(gameData?.status == "running") {
        ExecutionArnMap.delete(gameId);
        return { status: "SUCCEEDED", error: null };
    }
    
    const executionArn = ExecutionArnMap.get(gameId);
    if(!executionArn) return { status: "FAILED", error: "Could not find deployment execution" };

    const command = new DescribeExecutionCommand({ executionArn });
    const response = await stepFunctionClient.send(command);
    // response.status is used in the return statement
    return { status: response.status, error: response.cause };
}