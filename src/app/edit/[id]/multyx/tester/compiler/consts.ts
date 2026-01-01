export const VERIFY_FUNCTION = `_multyx.verify = (condition, data={}) => {
    if(condition.state === "update") return [{ [condition.uuid]: { state: "update", data } }];
    const node = _multyx.nodes[condition.uuid];
    const events = _multyx.activeEvents[condition.uuid];
    if(!events || !node) return [];
    const results: any[] = [];

    const getResult = (s, d) => {
        const valid = condition.positive === s;
        if(condition.and && valid) return _multyx.verify(condition.and, d);
        if(condition.or && !valid) return _multyx.verify(condition.or, {});
        return valid ? [d] : [];
    };

    for(const event of events) {
        const state = event.state === condition.state || condition.state === "truthy";
        const result = getResult(state, { [condition.uuid]: event });
        if(result.length) results.push(...result);
    }

    return results;
}`;

export const DISPLAY_LIFECYCLE = `// Display Lifecycle Manager
const _displayLifecycle = {
    currentSpace: null,
    displayInitializers: {}, // { displayId: [initializeFunction1, initializeFunction2, ...] }
    displayUpdates: {}, // { displayId: [updateFunction1, updateFunction2, ...] }

    registerInitializer: function(displayId, initializeFn) {
        if (!this.displayInitializers[displayId]) {
            this.displayInitializers[displayId] = [];
        }
        this.displayInitializers[displayId].push(initializeFn);
    },
    
    registerUpdate: function(displayId, updateFn) {
        if (!this.displayUpdates[displayId]) {
            this.displayUpdates[displayId] = [];
        }
        this.displayUpdates[displayId].push(updateFn);
    },

    runInitializers: function() {
        if(multyx.space && this.displayInitializers[multyx.space]) {
            for(const initializeFn of this.displayInitializers[multyx.space]) {
                try {
                    initializeFn();
                } catch (e) {
                    console.error('Display initialize error:', e);
                }
            }
        }
    },
    
    runUpdates: function() {
        if(multyx.space !== this.currentSpace) {
            this.runInitializers();
            this.currentSpace = multyx.space;
        }

        if (multyx.space && this.displayUpdates[multyx.space]) {
            for (const updateFn of this.displayUpdates[multyx.space]) {
                try {
                    updateFn();
                } catch (e) {
                    console.error('Display update error:', e);
                }
            }
        }
    }
}
    
if(multyx && multyx.loop) multyx.loop(() => _displayLifecycle.runUpdates());`;

export const BrowserWebsocketObject = `class _MultyxWebSocketClient {
  constructor(url, protocols) {
    this.url = url;
    this.protocols = protocols;
    this.readyState = _MultyxWebSocketClient.CONNECTING;

    this._eventHandlers = {
      open: [],
      message: [],
      close: [],
      error: [],
    };

    // Connect to the iframe server
    window.parent.postMessage(
      {
        type: "BROWSER_WS_CONNECT",
        url,
      },
      "*"
    );

    window.addEventListener("message", this._handleMessage.bind(this));
  }

  _handleMessage(event) {
    const data = event.data;

    if (data?.type === "BROWSER_WS_SERVER_SEND") {
      this._emit("message", { data: data.payload });
    }

    if (data?.type === "BROWSER_WS_SERVER_OPEN") {
      this.readyState = _MultyxWebSocketClient.OPEN;
      console.log("[CLIENT] > WebSocket Client Initialized");
      this._emit("open");
    }

    if (data?.type === "BROWSER_WS_SERVER_CLOSE") {
      this.readyState = _MultyxWebSocketClient.CLOSED;
      this._emit("close");
    }

    if(event.data?.type === "CONSOLE_INPUT") {
      try {
        const result = eval(event.data.command);
        console.log("<", result);
      } catch(error) {
        console.error("< " + error);
      }
    }
  }

  send(data) {
    window.parent.postMessage(
      {
        type: "BROWSER_WS_MESSAGE",
        payload: data,
      },
      "*"
    );
  }

  close() {
    this.readyState = _MultyxWebSocketClient.CLOSING;
    window.parent.postMessage({ type: "BROWSER_WS_CLOSE" }, "*");
    this.readyState = _MultyxWebSocketClient.CLOSED;
  }

  addEventListener(evt, handler) {
    this._eventHandlers[evt].push(handler);
  }

  removeEventListener(evt, handler) {
    this._eventHandlers[evt] =
      this._eventHandlers[evt].filter((h) => h !== handler);
  }

  _emit(evt, arg) {
    for (const handler of this._eventHandlers[evt]) {
      handler(arg);
    }

    // Fire .onopen, .onmessage, etc.
    const prop = "on" + evt;
    if (this[prop]) this[prop](arg);
  }
}

// WebSocket readyState constants
_MultyxWebSocketClient.CONNECTING = 0;
_MultyxWebSocketClient.OPEN = 1;
_MultyxWebSocketClient.CLOSING = 2;
_MultyxWebSocketClient.CLOSED = 3;

// *** OVERRIDE GLOBAL WEBSOCKET ***
window.WebSocket = _MultyxWebSocketClient;
`;

export const CONTINUE_HANDLER = `_multyx.continue = async (nodeId, triggerId, parentId, depth) => {
    if(_multyx.pauseNext || _multyx.breakpoints.has(nodeId) && window.parent && window.parent !== window) {
        _multyx.paused = true;
        window.parent.postMessage({ type: "PAUSED", payload: { nodeId, triggerId, parentId, depth } }, '*');
        await new Promise(resolve => {
            function handler(event) {
                if (event.data?.type === "MULTYX_CONTINUE" || event.data?.type === "MULTYX_STEP") {
                    window.removeEventListener("message", handler);
                    resolve();
                }
            }
            window.addEventListener("message", handler);
        });
        _multyx.paused = false;
    }
    window.parent.postMessage({ type: "SERVER_NODE_LOG", payload: { id: nodeId, depth, triggerId, parentId, run: _multyx.getFrame() } }, '*');
};
window.addEventListener("message", (event) => {
    if(event.data?.type === "ADD_BREAKPOINT") {
        _multyx.breakpoints.add(event.data.payload);
    }
    if(event.data?.type === "REMOVE_BREAKPOINT") {
        _multyx.breakpoints.delete(event.data.payload);
    }
    if(event.data?.type === "PAUSE") {
        _multyx.pauseNext = true;
    }
    if(event.data?.type === "MULTYX_CONTINUE") {
        _multyx.pauseNext = false;
    }
});
`;

export const SAFE_STRINGIFY = `const stringifyArgs = (args) => {
    const visited = new WeakSet();
    
    const stringify = (value, depth = 0) => {
        if (depth > 50) return '[Max Depth]';
        
        if (value === null) return 'null';
        if (value === undefined) return 'undefined';
        
        const type = typeof value;
        
        if (type === 'string') return value;
        if (type === 'number' || type === 'boolean') return String(value);
        if (type === 'function') {
            const name = value.name || 'anonymous';
            return \`[Function: \${name}]\`;
        }
        if (type === 'symbol') {
            try {
                return value.toString();
            } catch {
                return '[Symbol]';
            }
        }
        
        if (type === 'template') {
            if (visited.has(value)) return '[Circular]';
            visited.add(value);
            
            try {
                if (Array.isArray(value)) {
                    const items = [];
                    for (let i = 0; i < value.length; i++) {
                        const str = stringify(value[i], depth + 1);
                        items.push(str);
                    }
                    visited.delete(value);
                    return \`[\${items.join(', ')}]\`;
                }
                
                if (value instanceof Error) {
                    visited.delete(value);
                    const name = value.name || 'Error';
                    const message = value.message || '';
                    return \`\${name}: \${message}\`;
                }
                
                if (value instanceof Date) {
                    visited.delete(value);
                    return value.toString();
                }
                
                if (value instanceof RegExp) {
                    visited.delete(value);
                    return value.toString();
                }

                if(Symbol.for("_multyxitem") in value) {
                    visited.delete(value);
                    return "MultyxItem<" + stringify(value.value, depth + 1) + ">";
                }
                
                // Handle plain objects
                const keys = Object.keys(value);
                const props = [];
                
                for (const key of keys) {
                    let propValue;
                    try {
                        propValue = value[key];
                    } catch (e) {
                        props.push(\`\${key}: [Error accessing property]\`);
                        continue;
                    }
                    const str = stringify(propValue, depth + 1);
                    props.push(\`\${key}: \${str}\`);
                }
                
                visited.delete(value);
                
                if (props.length === 0) {
                    // Empty object - check constructor
                    const constructor = value.constructor?.name;
                    if (constructor && constructor !== 'Object') {
                        return \`[object \${constructor}]\`;
                    }
                    return '{}';
                }
                
                return \`{\${props.join(', ')}}\`;
            } catch (e) {
                visited.delete(value);
                // Try to get constructor name
                try {
                    const constructor = value?.constructor?.name;
                    if (constructor) {
                        return \`[object \${constructor}]\`;
                    }
                } catch {}
                return '[Object]';
            }
        }
        
        // Fallback
        try {
            const str = String(value);
            return str;
        } catch (e) {
            return '[Unable to stringify]';
        }
    };
    
    const result = args.map(arg => {
        const str = stringify(arg);
        return str;
    }).join(' ');
    
    return result;
};`;

export const SERVER_CONSOLE_LOG_HANDLER = `${SAFE_STRINGIFY}
const _multyxOriginalConsoleLog = console.log;
console.log = (...args) => {
    _multyxOriginalConsoleLog(...args);
    if(window.parent && window.parent !== window) {
        window.parent.postMessage({
            type: "SERVER_CONSOLE_LOG",
        payload: stringifyArgs(args)
        }, '*');
    }
};
const _multyxOriginalConsoleError = console.error;
console.error = (...args) => {
    _multyxOriginalConsoleError(...args);
    if(window.parent && window.parent !== window) {
        window.parent.postMessage({
            type: "SERVER_CONSOLE_LOG",
            payload: stringifyArgs(args)
        }, '*');
    }
};
`;

export const CLIENT_CONSOLE_LOG_HANDLER = `${SAFE_STRINGIFY}
const _multyxOriginalConsoleLog = console.log;
console.log = (...args) => {
    _multyxOriginalConsoleLog(...args);
    if(window.parent && window.parent !== window) {
        window.parent.postMessage({
            type: "CLIENT_CONSOLE_LOG",
            payload: stringifyArgs(args)
        }, '*');
    }
};
const _multyxOriginalConsoleError = console.error;
console.error = (...args) => {
    _multyxOriginalConsoleError(...args);
    if(window.parent && window.parent !== window) {
        window.parent.postMessage({
            type: "CLIENT_CONSOLE_LOG",
            payload: stringifyArgs(args)
        }, '*');
    }
};`

export const RUNTIME_ERROR_HANDLER = `window.onerror = function (message, source, lineno, colno, error) {
    window.parent.postMessage({
        type: "IFRAME_RUNTIME_ERROR",
        message,
        source,
        lineno,
        colno,
        stack: error?.stack
    }, "*");
    return true;
};`;