import "./src/env.js";

/** @type {import("next").NextConfig} */
const config = {
    images: {
        remotePatterns: [
            new URL('https://lh3.googleusercontent.com/**'),
            new URL('https://multyx.io/**'),
            new URL('https://multyxbucket.s3.us-east-2.amazonaws.com/**'),
        ],
    },
    reactStrictMode: false
};

export default config;
