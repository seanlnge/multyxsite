const DOCKERFILE = `# Use light-weight language runtime for base image
FROM $BUILD_IMAGE

# Set the working directory
WORKDIR /app

# Copy all files into container
COPY . .

# Configure container installations before running
RUN $PRE_RUN_COMMANDS

# Open the port to let users connect to server
EXPOSE 8443

# Run the code
CMD [$RUN_COMMANDS]`;

export function GenerateDockerfile(runCommand: string, technology: string) {
    const runCommandStr = runCommand
        .split(" ")
        .map(part => `"${part}"`)
        .join(", ");

    const [buildImage, ...preRunCommands] = (() => {
        if(technology == "javascript") return [
            "node:18-alpine",

            // Create package.json if it doesn't already exist, and install packages
            "[ -f package.json ] || npm init -y",
            "npm install --production",
        ];

        if(technology == "typescript") return [
            "node:18-alpine",

            // Download tsc, create tsconfig.json, create package.json, and install packages
            "npm install typescript -g",
            "if [ ! -f tsconfig.json ]; then tsc --init; fi",
            "if [ ! -f package.json ]; then npm init -y; fi",
            "npm install --omit=dev",
            "tsc"
        ];

        // Should never get here
        return ["node:18-alpine", "echo fuck"];
    })();

    return DOCKERFILE
        .replaceAll("$BUILD_IMAGE", buildImage)
        .replaceAll("$PRE_RUN_COMMANDS", preRunCommands.join("\nRUN "))
        .replaceAll("$RUN_COMMANDS", runCommandStr);
}