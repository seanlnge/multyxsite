import { DescribeExecutionCommand, SFNClient, StartExecutionCommand } from "@aws-sdk/client-sfn";
import { env } from "~/env";
import type { DeploymentConfiguration } from ".";
import { GetRunningGameData, client, ConnectRedis } from "./redis";
import type { Workspace } from "../db/schema";
import type { WorkspaceNode } from "../workspace/nodes";

type DeployFlowInput = DeploymentConfiguration & {
    nodes: WorkspaceNode[];
    codes: string[];
    undeployFirst?: boolean;
    undeployArn?: string;
    vCPU: number;
    gbRAM: number;
};

const stepFunctionClient = new SFNClient({
    region: "us-east-2",
    credentials: {
        accessKeyId: env.AMAZON_ACCESS_KEY,
        secretAccessKey: env.AMAZON_SECRET_KEY
    }
});

async function SetExecutionArn(gameId: number, executionArn: string) {
    await ConnectRedis();
    await client.set(`execution:${gameId}`, executionArn);
}

async function GetExecutionArn(gameId: number): Promise<string | null> {
    await ConnectRedis();
    return await client.get(`execution:${gameId}`);
}

async function DeleteExecutionArn(gameId: number) {
    await ConnectRedis();
    await client.del(`execution:${gameId}`);
}

export async function StartDeployFlow(config: DeploymentConfiguration, workspace: Workspace) {
    const sfnInput: DeployFlowInput = {
        gameId: config.gameId,
        vCPU: 128,
        gbRAM: 256,
        terminationMinutes: config.terminationMinutes,
        maxPlayers: config.maxPlayers,
        forceSignIn: config.forceSignIn,
        version: config.version,
        nodes: workspace.nodes ?? [],
        codes: workspace.codes,
    };
    
    const gameData = await GetRunningGameData(config.gameId);
    if(gameData) {
        sfnInput.undeployFirst = true;
        sfnInput.undeployArn = gameData.arn;
    };

    const exec = await stepFunctionClient.send(new StartExecutionCommand({
        stateMachineArn: env.DEPLOY_SFN_ARN,
        input: JSON.stringify(sfnInput)
    }));

    if(!exec.executionArn) return false;
    await SetExecutionArn(config.gameId, exec.executionArn);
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
    await SetExecutionArn(gameId, exec.executionArn);
    return true;
}

export async function CheckDeployFlowStatus(gameId: number) {
    const gameData = await GetRunningGameData(gameId);
    if(gameData?.status == "running") {
        await DeleteExecutionArn(gameId);
        return { status: "SUCCEEDED", error: null };
    }
    
    const executionArn = await GetExecutionArn(gameId);
    if(!executionArn) return { status: "FAILED", error: "Could not find deployment execution" };

    const command = new DescribeExecutionCommand({ executionArn });
    const response = await stepFunctionClient.send(command);
    // response.status is used in the return statement
    return { status: response.status, error: response.cause };
}