import { DescribeNetworkInterfacesCommand, EC2Client } from "@aws-sdk/client-ec2";
import { env } from "~/env";

const ec2Client = new EC2Client({
    region: "us-east-2",
    credentials: {
        accessKeyId: env.AWS_ACCESS_KEY,
        secretAccessKey: env.AWS_SECRET_KEY
    }
});

export async function GetPublicIP(eniId: string) {
    // Query the EC2 API for the ENI's details
    const describeENICommand = new DescribeNetworkInterfacesCommand({
        NetworkInterfaceIds: [eniId],
    });
    const eniResponse = await ec2Client.send(describeENICommand);

    const networkInterface = eniResponse.NetworkInterfaces?.[0];
    if (!networkInterface) {
        return { status: "failed", reason: "No network interface found with the provided ID" };
    }

    // The public IP (if assigned) is available in the Association object
    const publicIp = networkInterface.Association?.PublicIp;
    if (!publicIp) {
        return { status: "failed", reason: "No public IP assigned to deployment" };
    }

    return { status: "succeeded", ip: publicIp };
}