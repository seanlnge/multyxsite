import * as basic from "./basic";
import * as groups from "./groups";
import * as workflow from "./workflow";
import * as changes from "./changes";
import * as nodes from "./nodes";

export const actions = {
    ...basic,
    ...nodes,
    ...groups,
    ...workflow,
    ...changes
};