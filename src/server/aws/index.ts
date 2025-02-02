import {
    EC2Client,
    RunInstancesCommand,
    DescribeInstancesCommand,
    StartInstancesCommand,
    TerminateInstancesCommand,
    _InstanceType,
    RunInstancesCommandInput,
    EC2ClientConfig
} from "@aws-sdk/client-ec2";

import { env } from "~/env";

const ec2 = new EC2Client({
    region: "us-east-1",
    accessKeyId: env.AWS_ACCESS_KEY,
    secretAccessKey: env.AWS_SECRET_KEY
} as EC2ClientConfig);

async function deploy(instanceType: typeof _InstanceType[keyof typeof _InstanceType], s3Bucket: string, s3Key: string) {
    const params: RunInstancesCommandInput = {
        ImageId: "",
        InstanceType: instanceType,
        MinCount: 1,
        MaxCount: 1,
        KeyName: "",
        SecurityGroupIds: [],
        TagSpecifications: [
            {
                ResourceType: "instance",
                Tags: [{ Key: "", Value: "" }]
            }
        ],
    };

    const deployCommand = new RunInstancesCommand(params);
    const deployResponse = await ec2.send(deployCommand);
    const instanceId = deployResponse.Instances?.[0]?.InstanceId;

    if(!instanceId) return null;

    const publicIp = deployResponse.Instances?.[0]?.PublicIpAddress;
    if(!publicIp) return null;

    return { publicIp, instanceId };
}

async function start(instanceId: string) {
    const command = new StartInstancesCommand({ InstanceIds: [instanceId] });
    await ec2.send(command);
}

async function terminate(instanceId: string) {
    const command = new TerminateInstancesCommand({ InstanceIds: [instanceId] });
    await ec2.send(command);
}

async function undeploy(instanceId: string) {
    await terminate(instanceId);
}

export const aws = {
    deploy,
    undeploy,
    start,
    terminate
};