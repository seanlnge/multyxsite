export const VERIFY_FUNCTION = `_multyx.verify = (condition, data={}) => {
    if(condition.state === "update") return [{ [condition.uuid]: { state: "update", data } }];
    const node = _multyx.nodes[condition.uuid];
    const events = _multyx.events[condition.uuid];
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
      this._emit("open");
    }

    if (data?.type === "BROWSER_WS_SERVER_CLOSE") {
      this.readyState = _MultyxWebSocketClient.CLOSED;
      this._emit("close");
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

export const SAFE_STRINGIFY = `const _safeStringify = (obj) => {
    if (obj === null) return 'null';
    if (obj === undefined) return 'undefined';
    if (typeof obj !== 'object') return String(obj);
    
    const seen = new WeakSet();
    try {
        return JSON.stringify(obj, (key, value) => {
            if (typeof value === 'object' && value !== null) {
                if (seen.has(value)) return '[Circular]';
                seen.add(value);
            }
            if (typeof value === 'function') return '[Function]';
            if (typeof value === 'symbol') return '[Symbol]';
            return value;
        });
    } catch (e) {
        return '[Object]';
    }
};`;