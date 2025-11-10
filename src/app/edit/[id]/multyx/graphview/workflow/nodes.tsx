import RaceNode from "./racenode";
import SwitchNode from "./switchnode";
import TriggerNode from "./triggernode";
import CallNode from "./callnode";
import ReceiverNode from "./receivernode";
import RaceCaseNode from "./racecasenode";
import SwitchCaseNode from "./switchcasenode";
import RandomNode from "./randomnode";
import SequentialNode from "./sequentialnode";
import ContextBlockNode from "./contextblocknode";
import LoopNode from "./loopnode";
import IfNode from "./ifnode";
import DirectorNode from "./directornode";
import ScriptNode from "./scriptnode";
import ActionNode from "./actionnode";

export const nodeTypes = {
    raceNode: RaceNode,
    switchNode: SwitchNode,
    triggerNode: TriggerNode,
    callNode: CallNode,
    receiverNode: ReceiverNode,
    raceCase: RaceCaseNode,
    switchCase: SwitchCaseNode,
    randomNode: RandomNode,
    sequentialNode: SequentialNode,
    loopNode: LoopNode,
    ifNode: IfNode,
    directorNode: DirectorNode,
    scriptNode: ScriptNode,
    actionNode: ActionNode,
    contextBlock: ContextBlockNode
};