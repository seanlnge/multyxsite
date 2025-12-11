import TriggerNode from "../nodes/workflow/triggernode";
import LoopNode from "../nodes/workflow/loopnode";
import IfNode from "../nodes/workflow/ifnode";
import ScriptNode from "./scriptnode";
import ActionNode from "../nodes/workflow/actionnode";

export const nodeTypes = {
    triggerNode: TriggerNode,
    loopNode: LoopNode,
    ifNode: IfNode,
    scriptNode: ScriptNode,
    actionNode: ActionNode,
};
