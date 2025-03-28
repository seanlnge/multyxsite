import { LambdaClient, InvokeCommand } from "@aws-sdk/client-lambda";
import { env } from "~/env";

const lambdaClient = new LambdaClient({
    region: "us-east-2",
    credentials: {
        accessKeyId: env.AWS_ACCESS_KEY,
        secretAccessKey: env.AWS_SECRET_KEY
    }
});

export async function PullFromGitHub(
    gameId: number,
    space: "client" | "server",
    githubUsername: string,
    githubRepo: string,
    directoryPath: string
) {
    const command = new InvokeCommand({
        FunctionName: "multyx_pull_from_github",
        Payload: JSON.stringify({
            gameId,
            space,
            githubUsername,
            githubRepo,
            directoryPath
        })
    });

    try {
        const response = await lambdaClient.send(command);
        const result = JSON.parse(new TextDecoder().decode(response.Payload));
        
        if (result.error) {
            throw new Error(result.error);
        }
        
        return result;
    } catch (error) {
        console.error("Error invoking Lambda function:", error);
        throw error;
    }
}
