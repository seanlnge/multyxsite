import { LambdaClient, InvokeCommand } from "@aws-sdk/client-lambda";
import { env } from "~/env";

const lambdaClient = new LambdaClient({
    region: "us-east-2",
    credentials: {
        accessKeyId: env.AMAZON_ACCESS_KEY,
        secretAccessKey: env.AMAZON_SECRET_KEY
    }
});

export async function PullFromGitHub(
    gameId: number,
    type: "client" | "server",
    githubUser: string,
    githubRepo: string,
    githubFolder: string,
    githubBranch: string
) {
    const command = new InvokeCommand({
        FunctionName: "multyx_pull_from_github",
        Payload: JSON.stringify({
            gameId,
            type,
            githubUser,
            githubRepo,
            githubFolder,
            githubBranch
        })
    });

    try {
        const response = await lambdaClient.send(command);
        const result = JSON.parse(new TextDecoder().decode(response.Payload)) as { error?: string };
        
        if (result.error) {
            throw new Error(result.error);
        }
        
        return result;
    } catch (error) {
        console.error("Error invoking Lambda function:", error);
        throw error;
    }
}
