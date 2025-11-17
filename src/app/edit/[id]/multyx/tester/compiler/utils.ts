// Converts any string into a camelCase variable name
export function variableName(name: string) {
    const result = name
        .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr) => chr.toUpperCase()) // capitalize after non-alphanum
        .replace(/^[^a-zA-Z]+/, "") // remove leading non-letters
        .replace(/[^a-zA-Z0-9_]/g, ""); // remove all non-alphanum or underscore characters
    
    return result.charAt(0).toUpperCase() + result.slice(1);
}

export function wrap(code: string) {
    return code.split("\n").map(l => "\t" + l).join("\n");
}