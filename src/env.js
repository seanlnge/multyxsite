import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
    server: {
        AUTH_SECRET:
            process.env.NODE_ENV === "production"
            ? z.string()
            : z.string().optional(),
        GOOGLE_ID: z.string(),
        GOOGLE_SECRET: z.string(),
        GITHUB_ID: z.string(),
        GITHUB_SECRET: z.string(),
        DATABASE_URL: z.string().url(),
        NODE_ENV: z
            .enum(["development", "test", "production"])
            .default("development"),
        AUTH_URL: z.string().url().optional(),
        AMAZON_ACCESS_KEY: z.string(),
        AMAZON_SECRET_KEY: z.string(),
        S3_BUCKET: z.string(),
        REDIS_HOST: z.string(),
        REDIS_PORT: z.string(),
        REDIS_USERNAME: z.string(),
        REDIS_PASSWORD: z.string(),
        DEPLOY_SFN_ARN: z.string(),
        UNDEPLOY_SFN_ARN: z.string(),
        STRIPE_SECRET_KEY: z.string()
    },

    client: {},

    runtimeEnv: {
        NODE_ENV: process.env.NODE_ENV,
        AUTH_SECRET: process.env.AUTH_SECRET,
        AUTH_URL: process.env.AUTH_URL,

        GOOGLE_ID: process.env.GOOGLE_ID,
        GOOGLE_SECRET: process.env.GOOGLE_SECRET,
        GITHUB_ID: process.env.GITHUB_ID,
        GITHUB_SECRET: process.env.GITHUB_SECRET,

        DATABASE_URL: process.env.DATABASE_URL,
        AMAZON_ACCESS_KEY: process.env.AMAZON_ACCESS_KEY,
        AMAZON_SECRET_KEY: process.env.AMAZON_SECRET_KEY,
        S3_BUCKET: process.env.S3_BUCKET,

        REDIS_HOST: process.env.REDIS_HOST,
        REDIS_PORT: process.env.REDIS_PORT,
        REDIS_USERNAME: process.env.REDIS_USERNAME,
        REDIS_PASSWORD: process.env.REDIS_PASSWORD,

        DEPLOY_SFN_ARN: process.env.DEPLOY_SFN_ARN,
        UNDEPLOY_SFN_ARN: process.env.UNDEPLOY_SFN_ARN,

        STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY
    },

    skipValidation: !!process.env.SKIP_ENV_VALIDATION,
    emptyStringAsUndefined: true,
});
