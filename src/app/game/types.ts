import type { DeploymentCache } from "~/server/aws/redis";

export type ClientDeploymentCache = Omit<DeploymentCache, "ip" | "arn">;