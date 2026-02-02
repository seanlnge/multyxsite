export const DOCKERFILE = `FROM 152767833004.dkr.ecr.us-east-2.amazonaws.com/multyxecr:base AS builder
WORKDIR /app

# install any other dependencies
COPY package.json ./
RUN npm install

# copy code
COPY . .

# build
RUN npx tsc

# production image
FROM 152767833004.dkr.ecr.us-east-2.amazonaws.com/multyxecr:base AS runner
WORKDIR /app
ENV NODE_ENV=production

# copy necessary files
COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist

# expose port for ws.multyx.io
EXPOSE 8443
CMD ["node", "dist/index.js"]`;

export const DOCKER_IGNORE = `node_modules/
dist/
.env
.gitignore
.git/
.github/
.vscode/
.idea/
.DS_Store
.env.local
.env.development.local
.env.test.local
.env.production.local
.dockerignore
`;

export const BUILDSPEC = `version: 0.2

phases:
  pre_build:
    commands:
      - echo Logging in to Amazon ECR...
      - aws ecr get-login-password --region $AWS_DEFAULT_REGION | docker login --username AWS --password-stdin $AWS_ACCOUNT_ID.dkr.ecr.$AWS_DEFAULT_REGION.amazonaws.com
  build:
    commands:
      - echo Building the Docker image...
      - docker build -t multyxecr:$BUILD_NAME .
      - docker tag multyxecr:$BUILD_NAME $AWS_ACCOUNT_ID.dkr.ecr.$AWS_DEFAULT_REGION.amazonaws.com/multyxecr:$BUILD_NAME
  post_build:
    commands:
      - echo Pushing the Docker image to ECR...
      - docker push $AWS_ACCOUNT_ID.dkr.ecr.$AWS_DEFAULT_REGION.amazonaws.com/multyxecr:$BUILD_NAME

artifacts:
  files:
    - '**/*'`;

export const PACKAGE_JSON = `{
    "name": "multyx",
    "version": "1.0.0",
    "main": "dist/index.js",
    "type": "commonjs",
    "dependencies": {
        "multyx": "latest"
    },
    "devDependencies": {
        "typescript": "^5.6.2"
    },
    "scripts": {
        "start": "node dist/index.js"
    }
}`;

export const TSCONFIG_JSON = `{
    "compilerOptions": {
        "target": "esnext",
        "module": "commonjs",
        "skipLibCheck": true,
        "outDir": "./dist"
    },
    "include": ["index.ts"]
}`;

export const ExtensionToContentType: Record<string, string> = {
    "html": "text/html",
    "css": "text/css",
    "js": "text/javascript",
    "json": "application/json",
    "png": "image/png",
    "jpg": "image/jpeg",
    "jpeg": "image/jpeg",
    "webp": "image/webp",
    "ts": "application/x-typescript",
    "py": "text/x-python",
    "rb": "text/x-ruby",
    "php": "text/x-php",
    "java": "text/x-java",
    "c": "text/x-c",
    "cpp": "text/x-c++",
    "cs": "text/x-csharp",
    "tsx": "application/x-typescript",
    "jsx": "application/x-javascript",
    "md": "text/markdown",
    "txt": "text/plain",
    "csv": "text/csv",
    "xml": "application/xml",
    "yaml": "text/yaml",
    "yml": "text/yaml",
    "toml": "text/toml",
    "lock": "text/plain",
};

export const ENGINE_INIT = `import _Multyx from "multyx";

function _randomUUID(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = Math.random() * 16 | 0;
        const v = c == 'x' ? r : (r & 0x3 | 0x8); // Ensures 'y' is 8, 9, A, or B
        return v.toString(16);
    });
}

type _PlayerSchema = {
	cameraPosition: { x: number, y: number };
	cameraRotation: number;
	cameraWidth: number;
	cameraHeight: number;
};

type _BaseInternalPlayerSchema = {
	id: string;
	mousePosition: { x: number, y: number };
	mouseDown: boolean;
};

type _BaseTeamSchema = {
	id: string;
	clients: _Multyx.Client[];
};

type _EntitySharedSchema = {
	id: string;
	sprite: string;
	position: { x: number, y: number };
	width: number;
	height: number;
	layer: number;
};

type _EntityInternalSchema = {
	forces: { x: number, y: number };
	friction: number;
	gravity: number;
	angle: number;
};

type _EntitySchema = _EntitySharedSchema & _EntityInternalSchema;

type _EntityRef = _EntitySchema & { __ref?: true };
type _EntityLike = _EntityRef | _EntitySchema;

type _UiSharedSchema = {
	id: string;
	type: "text" | "box" | "button";
	text: string;
	fontFamily: string;
	fontSize: number;
	color: string;
	backgroundColor: string;
	width: number;
	height: number;
	borderRadius: number;
	padding: number;
	position: { x: number, y: number };
	anchoredEntityId: string | undefined;
};

type _UiInternalSchema = { [key: string]: unknown };

type _UiSchema = _UiSharedSchema & _UiInternalSchema;

type _UiRef = _UiSchema & { __ref?: true };
type _UiLike = _UiRef | _UiSchema;

type _RefKind = "entity" | "ui";

type _Event = { delete: () => void };

class _Engine {
	private multyx: _Multyx.MultyxServer;

	private onJoinCallbacks: ((client: _Multyx.Client) => void)[] = [];
	private onGameStartCallbacks: (() => void)[] = [];
	private onUpdateCallbacks: ((deltaTime: number) => void)[] = [];
	private refCaches: { entity: Map<string, _EntityRef>; ui: Map<string, _UiRef> } = {
		entity: new Map(),
		ui: new Map(),
	};
	private entityInternal: Map<string, _EntityInternalSchema> = new Map();
	private uiInternal: Map<string, _UiInternalSchema> = new Map();
	private entityProxyCache: Map<string, _EntitySchema> = new Map();
	private uiProxyCache: Map<string, _UiSchema> = new Map();
	private entitySharedKeys = new Set<string>(["id", "sprite", "position", "width", "height", "layer"]);
	private uiSharedKeys = new Set<string>([
		"id",
		"type",
		"text",
		"fontFamily",
		"fontSize",
		"color",
		"backgroundColor",
		"width",
		"height",
		"borderRadius",
		"padding",
		"position",
		"anchoredEntityId",
	]);
	private playerSharedKeys = new Set<string>(["cameraPosition", "cameraRotation", "cameraWidth", "cameraHeight"]);
	private lifecyclesByKind: { entity: Map<string, Set<() => void>>; ui: Map<string, Set<() => void>> } = {
		entity: new Map(),
		ui: new Map(),
	};
	private playerLifecycles: Map<string, Set<() => void>> = new Map();

	stop() {}

	private players: { [key: string]: {
		client: _Multyx.Client;
		schema: _InternalPlayerSchema;
	} } = {};

	private teams: { [key: string]: {
		team: _Multyx.MultyxTeam;
		schema: _BaseTeamSchema;
	} } = {};

	private proxifyShared(schema: { _shared: Object, [key: string | symbol]: any }): unknown {
		return new Proxy(schema, {
			get(target, prop) {
				if(prop in target) return target[prop];
				return target._shared[prop];
			},
			set(target, prop, value) {
				if(prop in target) {
					target[prop] = value;
				} else {
					target._shared[prop] = value;
				}
				return true;
			},
		});
	}

	private createSelectiveProxy<TShared extends Record<string, unknown>, TInternal extends Record<string, unknown>>(
		shared: TShared,
		internal: TInternal,
		sharedKeys: Set<string>
	): TShared & TInternal {
		const sharedRecord = shared as Record<string, unknown>;
		const internalRecord = internal as Record<string, unknown>;
		return new Proxy({} as TShared & TInternal, {
			get: (_target, prop) => {
				if (typeof prop === "symbol") return undefined;
				const key = prop.toString();
				if (sharedKeys.has(key)) return sharedRecord[key];
				return internalRecord[key];
			},
			set: (_target, prop, value) => {
				if (typeof prop === "symbol") return false;
				const key = prop.toString();
				if (sharedKeys.has(key)) {
					sharedRecord[key] = value;
				} else {
					internalRecord[key] = value;
				}
				return true;
			},
		});
	}

	private getSharedStore(kind: _RefKind) {
		return kind === "entity" ? this.multyx.all.self.objects : this.multyx.all.self.elements;
	}

	private getInternalStore(kind: _RefKind) {
		return kind === "entity" ? this.entityInternal : this.uiInternal;
	}

	private getById<T>(kind: _RefKind, id: string): T | undefined {
		if (kind === "entity") {
			const shared = this.multyx.all.self.objects[id] as _EntitySharedSchema | undefined;
			const internal = this.entityInternal.get(id);
			if (!shared || !internal) return undefined;
			const cached = this.entityProxyCache.get(id);
			if (cached) return cached as T;
			const proxy = this.createSelectiveProxy(shared, internal, this.entitySharedKeys);
			this.entityProxyCache.set(id, proxy as _EntitySchema);
			return proxy as T;
		}
		const shared = this.multyx.all.self.elements[id] as _UiSharedSchema | undefined;
		const internal = this.uiInternal.get(id);
		if (!shared || !internal) return undefined;
		const cached = this.uiProxyCache.get(id);
		if (cached) return cached as T;
		const proxy = this.createSelectiveProxy(shared, internal, this.uiSharedKeys);
		this.uiProxyCache.set(id, proxy as _UiSchema);
		return proxy as T;
	}

	private resolveById<T>(kind: _RefKind, ref: { id: string } | undefined): T | undefined {
		if (!ref) return undefined;
		return this.getById<T>(kind, ref.id);
	}

	private createRef(kind: _RefKind, id: string): _EntityRef | _UiRef {
		const cache = this.refCaches[kind] as Map<string, _EntityRef | _UiRef>;
		const cached = cache.get(id);
		if (cached) return cached;
		const item = this.getById<_EntitySchema | _UiSchema>(kind, id);
		const ref = this.createPathRef(kind, id, [], (item as object) ?? {});
		cache.set(id, ref);
		return ref;
	}

	private createPathRef(kind: _RefKind, id: string, path: (string | symbol)[], target: object = {}): _EntityRef | _UiRef {
		const proxy = new Proxy(target as _EntityRef, {
			get: (_target, prop) => {
				if (prop === "id") return id;
				if (prop === "__ref") return true;
				if (typeof prop === "symbol") return undefined;
				const item = this.getById<_EntitySchema | _UiSchema>(kind, id);
				if (!item) return undefined;
				let current: unknown = item;
				for (const key of path) {
					if (!current || typeof current !== "object") return undefined;
					if (typeof key === "symbol") return undefined;
					current = (current as Record<string, unknown>)[key];
				}
				if (!current || typeof current !== "object") return undefined;
				let value = (current as Record<string, unknown>)[prop];
				if (value && typeof value === "object" && (value as any).valueOf && typeof (value as any).valueOf === "function") {
					const unwrapped = (value as any).valueOf();
					if (unwrapped !== value) {
						value = unwrapped;
					}
				}
				if (value && typeof value === "object") return this.createPathRef(kind, id, [...path, prop], value as object);
				return value;
			},
			set: (_target, prop, value) => {
				if (prop === "id" || prop === "__ref" || typeof prop === "symbol") return false;
				const item = this.getById<_EntitySchema | _UiSchema>(kind, id);
				if (!item) return true;
				let current: unknown = item;
				for (const key of path) {
					if (!current || typeof current !== "object") return true;
					if (typeof key === "symbol") return true;
					current = (current as Record<string, unknown>)[key];
				}
				if (!current || typeof current !== "object") return true;
				(current as Record<string, unknown>)[prop] = value;
				return true;
			},
		});
		return proxy as _EntityRef | _UiRef;
	}

	private bindLifecycleById(kind: _RefKind, id: string, stopper: () => void) {
		if (!this.getById<_EntitySchema | _UiSchema>(kind, id)) {
			stopper();
			return;
		}
		const lifecycles = this.lifecyclesByKind[kind] ?? new Map<string, Set<() => void>>();
		const stoppers = lifecycles.get(id) ?? new Set<() => void>();
		stoppers.add(stopper);
		lifecycles.set(id, stoppers);
		this.lifecyclesByKind[kind] = lifecycles;
	}

	private cleanupById(kind: _RefKind, id: string) {
		const lifecycles = this.lifecyclesByKind[kind];
		const stoppers = lifecycles.get(id);
		if (stoppers) {
			stoppers.forEach(stop => stop());
			stoppers.clear();
			lifecycles.delete(id);
		}
		this.refCaches[kind].delete(id);
		if (kind === "entity") {
			this.entityInternal.delete(id);
			this.entityProxyCache.delete(id);
		} else {
			this.uiInternal.delete(id);
			this.uiProxyCache.delete(id);
		}
	}

	private bindPlayerLifecycleById(id: string, stopper: () => void) {
		if (!this.players[id]) {
			stopper();
			return;
		}
		const stoppers = this.playerLifecycles.get(id) ?? new Set<() => void>();
		stoppers.add(stopper);
		this.playerLifecycles.set(id, stoppers);
	}

	private cleanupPlayer(id: string) {
		const stoppers = this.playerLifecycles.get(id);
		if (stoppers) {
			stoppers.forEach(stop => stop());
			stoppers.clear();
			this.playerLifecycles.delete(id);
		}
		delete this.players[id];
	}

	private getEntityById(id: string): _EntitySchema | undefined {
		return this.getById<_EntitySchema>("entity", id);
	}

	private resolveEntity(entity: _EntityLike | undefined): _EntitySchema | undefined {
		return this.resolveById<_EntitySchema>("entity", entity);
	}

	private createEntityRef(id: string): _EntityRef {
		return this.createRef("entity", id) as _EntityRef;
	}

	private bindEntityLifecycleById(id: string, stopper: () => void) {
		this.bindLifecycleById("entity", id, stopper);
	}

	private bindEntityLifecycle(entity: _EntityLike | undefined, stopper: () => void) {
		const id = entity?.id;
		if (!id) return;
		this.bindEntityLifecycleById(id, stopper);
	}

	private bindEntitiesLifecycle(entities: Array<_EntityLike | undefined>, stopper: () => void) {
		entities.forEach(entity => this.bindEntityLifecycle(entity, stopper));
	}

	private cleanupEntity(id: string) {
		this.cleanupById("entity", id);
	}

	private getUiById(id: string): _UiSchema | undefined {
		return this.getById<_UiSchema>("ui", id);
	}

	private resolveUi(ui: _UiLike | undefined): _UiSchema | undefined {
		return this.resolveById<_UiSchema>("ui", ui);
	}

	private createUiRef(id: string): _UiRef {
		return this.createRef("ui", id) as _UiRef;
	}

	private bindUiLifecycleById(id: string, stopper: () => void) {
		this.bindLifecycleById("ui", id, stopper);
	}

	private bindUiLifecycle(ui: _UiLike | undefined, stopper: () => void) {
		const id = ui?.id;
		if (!id) return;
		this.bindUiLifecycleById(id, stopper);
	}

	private cleanupUi(id: string) {
		this.cleanupById("ui", id);
	}

	private runForAnyClient(callback: (client: _Multyx.Client) => (() => void) | void) {
		const stoppers = new Map<string, () => void>();
		const wrappedCallback = (client: _Multyx.Client) => {
			const stopper = callback(client);
			if(typeof stopper == "function") {
				stoppers.set(client.uuid, stopper);
				this.bindPlayerLifecycleById(client.uuid, stopper);
			}
		};
		this.multyx.all.clients.forEach(wrappedCallback);
		this.onJoinCallbacks.push(wrappedCallback);

		return () => {
			const index = this.onJoinCallbacks.indexOf(wrappedCallback);
			if(index !== -1) this.onJoinCallbacks.splice(index, 1);
			stoppers.forEach(s => s());
			stoppers.clear();
		};
	}

	constructor() {
		this.multyx = new _Multyx.MultyxServer(() => {
			console.log("Game started at " + new Date().toISOString());
		});

		this.multyx.on(_Multyx.Events.Connect, (client) => {
			client.self.schema = {
				cameraPosition: { x: 0, y: 0 },
				cameraRotation: 0,
				cameraWidth: 160,
				cameraHeight: 80,
			};
			client.self.objects = {};
			client.self.elements = {};
			this.multyx.all.addClient(client);

			const sharedPlayer = client.self.schema as _PlayerSchema;
			const internalPlayer: _BaseInternalPlayerSchema = {
				id: client.uuid,
				mousePosition: client.controller.state.mouse,
				get mouseDown() { return client.controller.state.mouse.down },
			};
			this.players[client.uuid] = {
				client,
				schema: this.createSelectiveProxy(sharedPlayer, internalPlayer, this.playerSharedKeys) as _InternalPlayerSchema,
			};

			this.onJoinCallbacks.forEach(callback => callback(client));
		});

		this.multyx.on(_Multyx.Events.Disconnect, (client) => {
			this.cleanupPlayer(client.uuid);
		});

		this.multyx.all.self.schema = {};
		this.multyx.all.self.elements = {};
		this.multyx.all.self.objects = {};

		const all = this.multyx.all;
		this.teams[all.uuid] = {
			team: all,
			schema: this.proxifyShared({
				_shared: all.self.schema,
				id: all.uuid,
				get clients() { return all.clients },
			}) as _BaseTeamSchema,
		}
	}

	async _startCallbacks() {
		await new Promise(resolve => setInterval(this.multyx.lastFrame ? resolve : () => {}, 100));
		this.onGameStartCallbacks.forEach(callback => callback());
	}

	registerEntity(sprite: string) {
		return {
			id: _randomUUID(),
			sprite,
			position: { x: 0, y: 0 },
			forces: { x: 0, y: 0 },
			friction: 0,
			gravity: 0,
			width: 10,
			height: 10,
			angle: 0,
			layer: 0,
		}
	}

	registerTeam(name: string) {
		const team = new _Multyx.MultyxTeam(name);
		team.self.schema = {};
		team.self.objects = {};
		team.self.elements = {};

		this.teams[team.uuid] = {
			team,
			schema: this.proxifyShared({
				_shared: team.self.schema,
				id: team.uuid,
				get clients() { return team.clients },
			}) as _BaseTeamSchema,
		};
		return this.teams[team.uuid].schema;
	}

	registerUi(params: { [key: string]: unknown } = {}) {
		return {
			id: _randomUUID(),
			type: params?.type ?? "text",
			text: params?.text ?? "Hello World",
			fontFamily: params?.fontFamily ?? "Inter",
			fontSize: params?.fontSize ?? 24,
			color: params?.color ?? "#000000",
			backgroundColor: params?.backgroundColor ?? "#1e293b",
			width: params?.width ?? 240,
			height: params?.height ?? 80,
			borderRadius: params?.borderRadius ?? 8,
			padding: params?.padding ?? 8,
			position: params?.position ?? { x: 0, y: 0 },
			anchoredEntityId: params?.anchoredEntityId ?? undefined,
		} as _UiSchema;
	}

	createUi(template: _UiSchema | undefined, params: { [key: string]: unknown } = {}) {
		const id = _randomUUID();
		const typedParams = params as Partial<_UiSharedSchema>;
		const obj: _UiSharedSchema = {
			id,
			type: typedParams.type ?? template?.type ?? "text",
			text: typedParams.text ?? template?.text ?? "Hello World",
			fontFamily: typedParams.fontFamily ?? template?.fontFamily ?? "Inter",
			fontSize: typedParams.fontSize ?? template?.fontSize ?? 24,
			color: typedParams.color ?? template?.color ?? "#000000",
			backgroundColor: typedParams.backgroundColor ?? template?.backgroundColor ?? "#1e293b",
			width: typedParams.width ?? template?.width ?? 240,
			height: typedParams.height ?? template?.height ?? 80,
			borderRadius: typedParams.borderRadius ?? template?.borderRadius ?? 8,
			padding: typedParams.padding ?? template?.padding ?? 8,
			position: typedParams.position ?? { x: 0, y: 0 },
			anchoredEntityId: typedParams.anchoredEntityId ?? undefined,
		};

		this.uiInternal.set(id, {});
		this.multyx.all.self.elements[id] = obj;
		return this.createUiRef(id);
	}

	destroyUi(ui: _UiLike | undefined) {
		const id = ui?.id;
		if (!id) return;
		this.cleanupUi(id);
		delete this.multyx.all.self.elements[id];
	}

	anchorUi(ui: _UiLike | undefined, entity: _EntityLike | undefined) {
		const resolvedUi = this.resolveUi(ui);
		if (!resolvedUi || !entity) return;
		resolvedUi.anchoredEntityId = entity.id;
	}

	setUiText(ui: _UiLike | undefined, text: string) {
		const resolvedUi = this.resolveUi(ui);
		if (!resolvedUi) return;
		resolvedUi.text = text;
	}

	setUiFontSize(ui: _UiLike | undefined, size: number) {
		const resolvedUi = this.resolveUi(ui);
		if (!resolvedUi) return;
		resolvedUi.fontSize = size;
	}

	setUiPosition(ui: _UiLike | undefined, position: { x: number; y: number }) {
		const resolvedUi = this.resolveUi(ui);
		if (!resolvedUi) return;
		resolvedUi.position = position;
	}

	trigger(condition: () => boolean, callback: () => void) {
		const event = this.multyx.on(_Multyx.Events.Update, () => {
			// must have type coercion, since a may be a MultyxValue<false> (which is truthy)
			if(condition() == true) callback();
		});
		return () => event.delete();
	}

	whileEntityExists(entity: _EntityLike | undefined, callback: (entity: _EntityRef) => void) {
        const id = entity?.id;
		const event = id ? this.multyx.on(_Multyx.Events.Update, () => {
            if(this.getEntityById(id)) {
                callback(this.createEntityRef(id));
            }
        }) : this.multyx.on(_Multyx.Events.Update, () => {
			this.entityInternal.forEach((_value, entityId) => {
				callback(this.createEntityRef(entityId));
			});
        });
		const stop = () => event.delete();
		if (id) this.bindEntityLifecycleById(id, stop);
		return stop;
	}

	gameStart(callback: () => void) {
		this.onGameStartCallbacks.push(callback);

		return () => {
			const index = this.onGameStartCallbacks.indexOf(callback);
			if(index !== -1) this.onGameStartCallbacks.splice(index, 1);
		};
	}

	gameUpdate(callback: () => void) {
		const event = this.multyx.on(_Multyx.Events.Update, () => callback());
		return () => event.delete();
	}

	playerJoin(player: _InternalPlayerSchema | undefined, callback: (player: _InternalPlayerSchema, engine?: _Engine & { stop: () => void }) => void) {
		if(player) return () => {}; // doesn't make sense to join a player already in the game

		const event = this.multyx.on(_Multyx.Events.Connect, (client) => {
			const playerSchema = this.players[client.uuid]?.schema;
			if (!playerSchema) return;
			const listenerEngine = listenerProxy(this);
			this.bindPlayerLifecycleById(client.uuid, () => listenerEngine.stop());
			callback.call(listenerEngine, playerSchema, listenerEngine);
		});
		return () => event.delete();
	}

	playerLeave(player: _InternalPlayerSchema | undefined, callback: (player: _InternalPlayerSchema) => void) {
		if (player && !this.players[player.id]) return () => {};
		const event = this.multyx.on(_Multyx.Events.Disconnect, (client) => {
			if(player) {
				if(player.id == client.uuid) callback(player);
			} else {
				callback(this.players[client.uuid].schema)
			}
		});
		return () => event.delete();
	}

	playerClicks(player: _InternalPlayerSchema | undefined, callback: (player: _InternalPlayerSchema) => void) {
		if(player) {
			const playerRecord = this.players[player.id];
			if (!playerRecord) return () => {};
			const event = playerRecord.client.controller.listenTo(_Multyx.Input.MouseDown, () => callback(player));
			const stop = () => {
				if (Array.isArray(event)) event.forEach(e => e.delete());
				else event.delete();
			};
			this.bindPlayerLifecycleById(player.id, stop);
			return stop;
		} else {
			return this.runForAnyClient(client => {
				const event = client.controller.listenTo(_Multyx.Input.MouseDown, () => {
					const schema = this.players[client.uuid]?.schema;
					if(schema) callback(schema);
				});
				return () => {
					if (Array.isArray(event)) event.forEach(e => e.delete());
					else event.delete();
				};
			});
		}
	}

	playerMouseMove(player: _InternalPlayerSchema | undefined, callback: (player: _InternalPlayerSchema) => void) {
		if(player) {
			const playerRecord = this.players[player.id];
			if (!playerRecord) return () => {};
			const event = playerRecord.client.controller.listenTo(_Multyx.Input.MouseMove, () => callback(player));
			const stop = () => {
				if (Array.isArray(event)) event.forEach(e => e.delete());
				else event.delete();
			};
			this.bindPlayerLifecycleById(player.id, stop);
			return stop;
		} else {
			return this.runForAnyClient(client => {
				const event = client.controller.listenTo(_Multyx.Input.MouseMove, () => {
					const schema = this.players[client.uuid]?.schema;
					if(schema) callback(schema);
				});
				return () => {
					if (Array.isArray(event)) event.forEach(e => e.delete());
					else event.delete();
				};
			});
		}
	}

	playerKeyPress(player: _InternalPlayerSchema | undefined, key: string, callback: (player: _InternalPlayerSchema) => void) {
		if(key.length == 1) key = key.toLowerCase();
		if(player) {
			const playerRecord = this.players[player.id];
			if (!playerRecord) return () => {};
			const event = playerRecord.client.controller.listenTo(key, (state) => {
				if(!state.keys[key]) return;
				callback(player);
			});
			const stop = () => {
				if (Array.isArray(event)) event.forEach(e => e.delete());
				else event.delete();
			};
			this.bindPlayerLifecycleById(player.id, stop);
			return stop;
		} else {
			return this.runForAnyClient(client => {
				const event = client.controller.listenTo(key, (state) => {
					if(!state.keys[key]) return;
					const schema = this.players[client.uuid]?.schema;
					if(schema) callback(schema);
				});
				return () => {
					if (Array.isArray(event)) event.forEach(e => e.delete());
					else event.delete();
				};
			});
		}
	}

	playerKeyRelease(player: _InternalPlayerSchema | undefined, key: string, callback: (player: _InternalPlayerSchema) => void) {
		if(key.length == 1) key = key.toLowerCase();
		if(player) {
			const playerRecord = this.players[player.id];
			if (!playerRecord) return () => {};
			const event = playerRecord.client.controller.listenTo(key, (state) => {
				if(state.keys[key]) return;
				callback(player);
			});
			const stop = () => {
				if (Array.isArray(event)) event.forEach(e => e.delete());
				else event.delete();
			};
			this.bindPlayerLifecycleById(player.id, stop);
			return stop;
		} else {
			return this.runForAnyClient(client => {
				const event = client.controller.listenTo(key, (state) => {
					if(state.keys[key]) return;
					const schema = this.players[client.uuid]?.schema;
					if(schema) callback(schema);
				});
				return () => {
					if (Array.isArray(event)) event.forEach(e => e.delete());
					else event.delete();
				};
			});
		}
	}

	playerIsPressing(player: _InternalPlayerSchema | undefined, key: string, callback: (player: _InternalPlayerSchema) => void) {
		if(key.length == 1) key = key.toLowerCase();

		if(player) {
			const playerRecord = this.players[player.id];
			if (!playerRecord) return () => {};
			const listenEvent = playerRecord.client.controller.listenTo(key);
			const event = this.multyx.on(_Multyx.Events.Update, () => {
				if(playerRecord.client.controller.state.keys[key]) {
					callback(player);
				}
			});
			const stop = () => {
				event.delete();
				if (listenEvent) {
					if (Array.isArray(listenEvent)) listenEvent.forEach(e => e.delete());
					else listenEvent.delete();
				}
			};
			this.bindPlayerLifecycleById(player.id, stop);
			return stop;
		} else {
			return this.runForAnyClient(client => {
				const listenEvent = client.controller.listenTo(key);
				const event = this.multyx.on(_Multyx.Events.Update, () => {
					if(client.controller.state.keys[key]) {
						const schema = this.players[client.uuid]?.schema;
						if(schema) callback(schema);
					}
				});
				return () => {
					event.delete();
					if (listenEvent) {
						if (Array.isArray(listenEvent)) listenEvent.forEach(e => e.delete());
						else listenEvent.delete();
					}
				};
			});
		};
	}

	playerClicksOn(player: _InternalPlayerSchema | undefined, object: _EntityLike, callback: (player: _InternalPlayerSchema) => void) {
		const objectId = object.id;
		if(player) {
			const playerRecord = this.players[player.id];
			if (!playerRecord) return () => {};
			if (!this.getEntityById(objectId)) return () => {};
			const client = playerRecord.client;
			const event = client.controller.listenTo(_Multyx.Input.MouseDown, () => {
				const entity = this.getEntityById(objectId);
				if (!entity) return;
				if(client.controller.state.mouse.x >= entity.position.x && client.controller.state.mouse.x <= entity.position.x + entity.width &&
					client.controller.state.mouse.y >= entity.position.y && client.controller.state.mouse.y <= entity.position.y + entity.height) {
					callback(player);
				}
			});
			const stop = () => {
				if (Array.isArray(event)) event.forEach(e => e.delete());
				else event.delete();
			};
			this.bindEntityLifecycleById(objectId, stop);
			this.bindPlayerLifecycleById(player.id, stop);
			return stop;
		} else {
			const stop = this.runForAnyClient(client => {
				const event = client.controller.listenTo(_Multyx.Input.MouseDown, () => {
					const entity = this.getEntityById(objectId);
					if (!entity) return;
					if(client.controller.state.mouse.x >= entity.position.x && client.controller.state.mouse.x <= entity.position.x + entity.width &&
						client.controller.state.mouse.y >= entity.position.y && client.controller.state.mouse.y <= entity.position.y + entity.height) {
						const schema = this.players[client.uuid]?.schema;
						if(schema) callback(schema);
					}
				});
				return () => {
					if (Array.isArray(event)) event.forEach(e => e.delete());
					else event.delete();
				};
			});
			this.bindEntityLifecycleById(objectId, stop);
			return stop;	
		}
	}

	private _isTouching(a: _EntityLike, b: _EntityLike) {
		const entityA = this.resolveEntity(a);
		const entityB = this.resolveEntity(b);
		if (!entityA || !entityB) return false;
		return Math.abs(entityA.position.x - entityB.position.x) < (entityA.width + entityB.width) / 2 &&
			   Math.abs(entityA.position.y - entityB.position.y) < (entityA.height + entityB.height) / 2;
	}

	whenStartsTouching(entity1: _EntityLike | undefined, entity2: _EntityLike | undefined, callback: () => void) {
		if(!entity1 || !entity2) return () => {};
		let wasTouching = this._isTouching(entity1, entity2);
		const event = this.multyx.on(_Multyx.Events.Update, () => {
			const isTouching = this._isTouching(entity1, entity2);
			if(isTouching && !wasTouching) {
				callback();
			}
			wasTouching = isTouching;
		});
		const stop = () => event.delete();
		this.bindEntitiesLifecycle([entity1, entity2], stop);
		return stop;
	}

	async loopFor(times: number, callback: () => void) {
		for(let i = 0; i < times; i++) await callback();
	}

	async loopOverPlayers(_player: _InternalPlayerSchema, callback: (player: _InternalPlayerSchema) => void) {
		for (const client of this.multyx.all.clients) {
			const schema = this.players[client.uuid]?.schema;
			if(schema) await callback(schema);
		}
	}

	async loopForIndex(_index: any, start: number, end: number, callback: (index: number) => void) {
		if(start < end) for(let i = start; i < end; i++) await callback(i);
		else for(let i = start; i > end; i--) await callback(i);
	}

	async loopWhile(condition: () => boolean, callback: () => void) {
		while(condition()) await callback();
	}

	async loopOverList(_item: any, list: any[], callback: (item: any) => void) {
		for(const item of list) await callback(item);
	}

	async loopEverySeconds(seconds: number, callback: () => Promise<void>) {
		while(true) {
			await callback();
			await this.waitForSeconds(seconds);
		}
	}

	async loopEveryMilliseconds(milliseconds: number, callback: () => Promise<void>) {
		while(true) {
			await callback();
			await this.waitForMilliseconds(milliseconds);
		}
	}

	emptyList<T>(list: T[]) {
		list.length = 0;
	}

	addToList<T>(item: T, list: T[]) {
		list.push(item);
		if (item && typeof item === "object" && (item as any).__ref) {
			const entityRef = item as unknown as _EntityRef;
			this.bindEntityLifecycleById(entityRef.id, () => {
				this.removeFromList(item, list);
			});
		}
	}

	removeFromList<T>(item: T, list: T[]) {
		const index = list.indexOf(item);
		if(index !== -1) list.splice(index, 1);
	}

	async if(condition: () => boolean, callback: () => void) {
		if(condition()) await callback();
	}

	async ifTouching(entity1: _EntityLike | undefined, entity2: _EntityLike | undefined, callback: () => void) {
		if(!entity1 || !entity2) return;
		if(this._isTouching(entity1, entity2)) await callback();
	}

	waitForSeconds(seconds: number) {
		return new Promise<void>(resolve => setTimeout(resolve, seconds * 1000));
	}

	waitForMilliseconds(milliseconds: number) {
		return new Promise<void>(resolve => setTimeout(resolve, milliseconds));
	}

	waitUntil(condition: () => boolean) {
		return new Promise<void>(resolve => {
			const event = this.multyx.on(_Multyx.Events.Update, () => {
				if(condition()) {
					event.delete();
					resolve();
				}
			});
		});
	}

	create(entity: _EntitySchema, params: { [key: string]: any }) {
		const id = _randomUUID();
		const shared: _EntitySharedSchema = {
			id,
			sprite: entity.sprite,
			position: params.position ?? { x: 0, y: 0 },
			width: params.width ?? entity.width,
			height: params.height ?? entity.height,
			layer: params.layer ?? entity.layer ?? 0,
		};
		const internal: _EntityInternalSchema & Record<string, unknown> = {
			forces: { x: 0, y: 0 },
			friction: params.friction ?? entity.friction,
			gravity: params.gravity ?? entity.gravity,
			angle: params.angle ?? entity.angle,
			...params,
		};

		this.entityInternal.set(id, internal);
		this.multyx.all.self.objects[id] = shared;
		const multyxObj = this.getEntityById(id);
		if (!multyxObj) return this.createEntityRef(id);
		const updateEvent = this.multyx.on(_Multyx.Events.Update, () => {
			if (multyxObj.gravity) multyxObj.forces.y -= multyxObj.gravity * this.multyx.deltaTime;
			if (multyxObj.friction) {
				multyxObj.forces.x *= Math.pow(1 - multyxObj.friction, this.multyx.deltaTime);
				multyxObj.forces.y *= Math.pow(1 - multyxObj.friction, this.multyx.deltaTime);
			}
			multyxObj.position.x += multyxObj.forces.x * this.multyx.deltaTime;
			multyxObj.position.y += multyxObj.forces.y * this.multyx.deltaTime;
		})

		this.bindEntityLifecycleById(id, () => updateEvent.delete());
		return this.createEntityRef(id);
	}

	addForce(object: _EntityLike, force: { x: number, y: number }) {
		const entity = this.resolveEntity(object);
		if (!entity) return;
		entity.forces.x += force.x;
		entity.forces.y += force.y;
	}

	setForce(object: _EntityLike, force: { x: number, y: number }) {
		const entity = this.resolveEntity(object);
		if (!entity) return;
		entity.forces.x = force.x;
		entity.forces.y = force.y;
	}

	applyFriction(object: _EntityLike, amount: number) {
		const entity = this.resolveEntity(object);
		if (!entity) return;
		entity.friction = amount;
	}

	applyGravity(object: _EntityLike, amount: number) {
		const entity = this.resolveEntity(object);
		if (!entity) return;
		entity.gravity = amount;
	}

	removeAllForces(object: _EntityLike) {
		const entity = this.resolveEntity(object);
		if (!entity) return;
		entity.forces.x = 0;
		entity.forces.y = 0;
	}

	destroy(object: _EntityLike | undefined) {
		const id = object?.id;
		if (!id) return;
		this.cleanupEntity(id);
		delete this.multyx.all.self.objects[id];
	}

	moveObject(object: _EntityLike, position: { x: number, y: number }) {
		const entity = this.resolveEntity(object);
		if (!entity) return;
		entity.position = position;
	}

	moveObjectLeft = (object: _EntityLike, units: number) => {
		const entity = this.resolveEntity(object);
		if (entity) entity.position.x -= units;
	};
	moveObjectRight = (object: _EntityLike, units: number) => {
		const entity = this.resolveEntity(object);
		if (entity) entity.position.x += units;
	};
	moveObjectUp = (object: _EntityLike, units: number) => {
		const entity = this.resolveEntity(object);
		if (entity) entity.position.y += units;
	};
	moveObjectDown = (object: _EntityLike, units: number) => {
		const entity = this.resolveEntity(object);
		if (entity) entity.position.y -= units;
	};

	rotateObject(object: _EntityLike, degrees: number) {
		const entity = this.resolveEntity(object);
		if (!entity) return;
		entity.angle += degrees;
	}

	rotateObjectTo(object: _EntityLike, degrees: number) {
		const entity = this.resolveEntity(object);
		if (!entity) return;
		entity.angle = degrees;
	}

	faceObject(object: _EntityLike, target: { x: number, y: number }) {
		const entity = this.resolveEntity(object);
		if (!entity) return;
		entity.angle = Math.atan2(target.y - entity.position.y, target.x - entity.position.x) * (180 / Math.PI);
	}

	moveObjectDirection(object: _EntityLike, units: number, direction: { x: number, y: number }) {
		const entity = this.resolveEntity(object);
		if (!entity) return;
		const angle = Math.atan2(direction.y - entity.position.y, direction.x - entity.position.x);
		entity.position.x += units * Math.cos(angle);
		entity.position.y += units * Math.sin(angle);
	}
	
	cameraFollow(player: _InternalPlayerSchema | undefined, object: _EntityLike) {
		const entity = this.resolveEntity(object);
		if (!entity) return;
		const obj = entity.position as unknown as _Multyx.MultyxObject<{ x: number, y: number }>;
		const players = player ? [player] : this.multyx.all.clients.map(client => this.players[client.uuid].schema);
		players.forEach(player => {
			player.cameraPosition.x = entity.position.x;
			player.cameraPosition.y = entity.position.y;
		});
		const xEvent = obj.onWrite("x", value => players.forEach(player => player.cameraPosition.x = value));
		const yEvent = obj.onWrite("y", value => players.forEach(player => player.cameraPosition.y = value));
		const stop = () => {
			xEvent.delete();
			yEvent.delete();
		};
		this.bindEntityLifecycleById(entity.id, stop);
		if (player) this.bindPlayerLifecycleById(player.id, stop);
	}

	cameraLookAt(player: _InternalPlayerSchema | undefined, object: _EntityLike) {
		const entity = this.resolveEntity(object);
		if (!entity) return;
		const players = player ? [player] : this.multyx.all.clients.map(client => this.players[client.uuid].schema);
		players.forEach(player => player.cameraPosition.x = entity.position.x);
		players.forEach(player => player.cameraPosition.y = entity.position.y);
	}

	cameraZoom(player: _InternalPlayerSchema | undefined, amount: number) {
		const players = player ? [player] : this.multyx.all.clients.map(client => this.players[client.uuid].schema);
		players.forEach(player => player.cameraWidth *= amount);
		players.forEach(player => player.cameraHeight *= amount);
	}

	cameraSetPosition(player: _InternalPlayerSchema | undefined, position: { x: number, y: number }) {
		const players = player ? [player] : this.multyx.all.clients.map(client => this.players[client.uuid].schema);
		players.forEach(player => player.cameraPosition = position);
	}

	reloadPlayer(player: _InternalPlayerSchema) {
		const client = this.players[player.id]?.client;
		if(client) client.send("reload");
	}
}

const _operations = {
	number: {
		add: (a: number, b: number) => a + b,
		subtract: (a: number, b: number) => a - b,
		multiply: (a: number, b: number) => a * b,
		divide: (a: number, b: number) => a / b,
		modulo: (a: number, b: number) => a % b,
		round: (a: number) => Math.round(a),
		abs: (a: number) => Math.abs(a),
		floor: (a: number) => Math.floor(a),
		ceil: (a: number) => Math.ceil(a),
		sqrt: (a: number) => Math.sqrt(a),
		power: (a: number, b: number) => Math.pow(a, b),
		sin: (a: number) => Math.sin(a * Math.PI / 180),
		cos: (a: number) => Math.cos(a * Math.PI / 180),
		toNumber: (a: any) => Number(a),
		random: (min: number, max: number) => Math.random() * (max - min) + min,
		randomInt: (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min,
		getDirection: (x: number, y: number) => Math.atan2(y, x),
		getX: (v: { x: number; y: number }) => v?.x,
		getY: (v: { x: number; y: number }) => v?.y,
		distance: (v1: { x: number; y: number }, v2: { x: number; y: number }) => Math.sqrt((v1?.x - v2?.x) ** 2 + (v1?.y - v2?.y) ** 2),
		length: (list: any[]) => list?.length,
		magnitude: (v: { x: number; y: number }) => Math.sqrt(v?.x ** 2 + v?.y ** 2),
	},
	string: {
		concat: (a: string, b: string) => a + b,
		substring: (s: string, start: number, end: number) => s.substring(start, end),
		toString: (a: any) => String(a),
		getId: (obj: { id: string }) => obj?.id,
	},
	boolean: {
		and: (a: any, b: any): boolean => a && b,
		or: (a: any, b: any): boolean => a || b,
		not: (a: any): boolean => !a,
		equals: (a: any, b: any): boolean => a == b,
		notEquals: (a: any, b: any): boolean => a != b,
		greaterThan: (a: any, b: any): boolean => a > b,
		lessThan: (a: any, b: any): boolean => a < b,
		toBoolean: (a: any): boolean => !!a,
		contains: (list: any[], item: any): boolean => list?.includes(item),
	},
	vector: {
		vector: (x: number, y: number) => ({ x, y }),
		add: (v1: { x: number; y: number }, v2: { x: number; y: number }) => ({ x: v1.x + v2.x, y: v1.y + v2.y }),
		subtract: (v1: { x: number; y: number }, v2: { x: number; y: number }) => ({ x: v1.x - v2.x, y: v1.y - v2.y }),
		multiply: (v: { x: number; y: number }, n: number) => ({ x: v.x * n, y: v.y * n }),
		divide: (v: { x: number; y: number }, n: number) => ({ x: v.x / n, y: v.y / n }),
		randomVectorCircle: (radius: number) => {
			const angle = Math.random() * Math.PI * 2;
			const r = Math.sqrt(Math.random()) * radius;
			return { x: Math.cos(angle) * r, y: Math.sin(angle) * r };
		},
		normalize: (v: { x: number; y: number }) => {
			const mag = Math.sqrt(v.x ** 2 + v.y ** 2);
			return mag == 0 ? { x: 0, y: 0 } : { x: v.x / mag, y: v.y / mag };
		},
		getPosition: (obj: { position: { x: number; y: number } }) => obj.position,
	},
	list: {
		concat: (a: any[], b: any[]) => a?.concat(b),
		slice: (list: any[], start: number, end: number) => list?.slice(start, end),
	},
	team: {},
	entity: {},
	player: {},
	agent: {},
	any: {},
	function: {},
};

const _baseEngine = new _Engine();
const _engine = _baseEngine;

function listenerProxy(engine: _Engine) {
	const _stoppers: (() => void)[] = [];
	return new Proxy(engine, {
		get(target, prop) {
			if(prop == "_stoppers") return _stoppers;
			if(prop == "stop") return () => {
				_stoppers.forEach(s => s());
				_stoppers.length = 0;
			};
			const value = (target as any)[prop];
			if(typeof value == "function") {
				return (...args: any[]) => {
					const res = value.apply(target, args);
					if(typeof res == "function") _stoppers.push(res);
					return res;
				};
			}
			return value;
		},
	}) as _Engine & { _stoppers: (() => void)[], stop: () => void };
}

/* START GENERATED CODE */`;

export const HTML_ENTITY = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Multyx Game</title>
    <script src="https://cdn.jsdelivr.net/npm/multyx-client@latest/multyx.js"></script>
    <style>
        body { margin: 0; padding: 0; overflow: hidden; }
		canvas { width: 100vw; height: 100vh; }
    </style>
</head>
<body>
	<canvas id="multyx-canvas"></canvas>
    <script>
		const mousePos = { x: 0, y: 0 };
		document.addEventListener('mousemove', function(e) {
			mousePos.x = e.clientX;
			mousePos.y = e.clientY;
		});

        const multyx = new Multyx({ port: 8443, secure: true, uri: "ws.multyx.io/%GAME_ID%" });
		multyx.on("reload", () => window.location.reload());
    </script>
	<script>
		const entityList = [
			%ENTITY_LIST%
		];
	</script>
	<script>
        const canvas = document.getElementById("multyx-canvas");
		const ctx = canvas.getContext("2d");
		canvas.width = Math.ceil(window.innerWidth * window.devicePixelRatio * 1.5);
		canvas.height = Math.ceil(window.innerHeight * window.devicePixelRatio * 1.5);
		window.addEventListener("resize", () => {
			canvas.width = Math.ceil(window.innerWidth * window.devicePixelRatio * 1.5);
			canvas.height = Math.ceil(window.innerHeight * window.devicePixelRatio * 1.5);
			multyx.self.schema.cameraHeight = multyx.self.schema.cameraWidth * (canvas.height / canvas.width);
		});

		const entities = Object.fromEntries(entityList.map(id => {
			const image = new Image(256, 256);
			image.src = "https://d35vyw9s0rf6pr.cloudfront.net/%GAME_ID%_%VERSION%/" + id + ".png";
			return [id, image];
		}));

		/**
		 * Convert camera size to canvas size
		 * @param width - The width of the object
		 * @param height - The height of the object
		 * @returns The canvas size
		 */
		function ctcSize(width, height) {
			return {
				width: width * (canvas.width / multyx.self.schema.cameraWidth),
				height: height * (canvas.height / multyx.self.schema.cameraHeight)
			}
		}
		
		/**
		 * Convert camera coordinates to canvas coordinates
		 * @param x - The x coordinate of the object
		 * @param y - The y coordinate of the object
		 * @returns The canvas coordinates
		 */
		function ctcPos(x, y) {
			const xdif = x - (multyx.self.schema.cameraPosition.x - multyx.self.schema.cameraWidth / 2);
			const ydif = (multyx.self.schema.cameraPosition.y + multyx.self.schema.cameraHeight / 2) - y;
			return {
				x: xdif * (canvas.width / multyx.self.schema.cameraWidth),
				y: ydif * (canvas.height / multyx.self.schema.cameraHeight)
			}
		}

		function drawRoundedRect(x, y, width, height, radius) {
			const r = Math.max(0, Math.min(radius, Math.min(width, height) / 2));
			ctx.beginPath();
			ctx.moveTo(x + r, y);
			ctx.lineTo(x + width - r, y);
			ctx.quadraticCurveTo(x + width, y, x + width, y + r);
			ctx.lineTo(x + width, y + height - r);
			ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
			ctx.lineTo(x + r, y + height);
			ctx.quadraticCurveTo(x, y + height, x, y + height - r);
			ctx.lineTo(x, y + r);
			ctx.quadraticCurveTo(x, y, x + r, y);
			ctx.closePath();
		}

		function getLayer(object) {
			const layerValue = object?.layer;
			if (layerValue && typeof layerValue === "object" && "value" in layerValue) {
				return Number(layerValue.value ?? 0);
			}
			return Number(layerValue ?? 0);
		}

		function getNumberValue(value) {
			if (value && typeof value === "object" && "value" in value) {
				return Number(value.value ?? 0);
			}
			return Number(value ?? 0);
		}

		// Map mouse coordinates to camera coordinates
		// Inverse of ctcPos
		multyx.controller.setMouseAs(() => {
			// Convert CSS pixels to Canvas pixels
			const canvasX = mousePos.x * (canvas.width / window.innerWidth);
			const canvasY = mousePos.y * (canvas.height / window.innerHeight);

			// Scale to Camera units
			const xdif = canvasX / (canvas.width / multyx.self.schema.cameraWidth);
			const ydif = canvasY / (canvas.height / multyx.self.schema.cameraHeight);

			return {
				x: xdif + (multyx.self.schema.cameraPosition.x - multyx.self.schema.cameraWidth / 2),
				y: (multyx.self.schema.cameraPosition.y + multyx.self.schema.cameraHeight / 2) - ydif
			};
		});

		function draw() {
			ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.imageSmoothingQuality = "high";

			const objects = [
				...multyx.all.objects.values(),
				...multyx.self.objects.values(),
			].sort((a, b) => getLayer(a) - getLayer(b));

			for(const object of objects) {
				const entity = entities[object.sprite];
				if(entity) {
					const pos = ctcPos(object.position.x - object.width / 2, object.position.y + object.height / 2);
					const size = ctcSize(object.width, object.height);
					ctx.drawImage(entity, Math.round(pos.x), Math.round(pos.y), Math.round(size.width), Math.round(size.height));
				}
			}

			const elements = [
				...multyx.all.elements.values(),
				...multyx.self.elements.values()
			];
			const objectMap = new Map(objects.map(obj => [obj.id.value, obj]));

			for (const element of elements) {
				if (!element) return;
				// type is an MultyxObject native prop, must use this method
				const type = element.get("type");
				
				const padding = element.padding ?? 0;
				const radius = element.borderRadius ?? 0;

				const target = objectMap.get(element.anchoredEntityId.value);
				const targetPos = target ? target.position : { x: 0, y: 0, width: 0, height: 0 };

				const pos = ctcPos(targetPos.x + element.position.x - element.width / 2, targetPos.y + element.position.y + element.height / 2);
				const size = ctcSize(element.width, element.height);

				if (type == "box" || type == "button") {
					ctx.fillStyle = element.backgroundColor ?? "#1e293b";
					drawRoundedRect(Math.round(pos.x), Math.round(pos.y), Math.round(size.width), Math.round(size.height), radius);
					ctx.fill();
				}

				if (type == "text" || type == "button") {
					ctx.fillStyle = element.color ?? "#000";
					ctx.font = (element.fontSize ?? 24) + "px " + (element.fontFamily ?? "Inter");
					ctx.textAlign = "center";
					ctx.textBaseline = "middle";
					ctx.fillText(element.text ?? "", Math.round(pos.x + size.width/2), Math.round(pos.y + size.height/2), Math.round(size.width));
				}
			}
			try {
				window.parent?.postMessage({
					type: "CLIENT_CAMERA_POSITION",
					clientId: window.name || undefined,
					payload: {
						x: getNumberValue(multyx.self.schema.cameraPosition.x),
						y: getNumberValue(multyx.self.schema.cameraPosition.y)
					}
				}, "*");
			} catch {}
			requestAnimationFrame(draw);
		}

        multyx.on(Multyx.Start, () => {		
            multyx.self.schema.cameraHeight = multyx.self.schema.cameraWidth * (canvas.height / canvas.width);
			multyx.self.schema.cameraPosition.x.Lerp();
			multyx.self.schema.cameraPosition.y.Lerp();

			multyx.all.objects.values().map(v => {
				v.position.x.Lerp();
				v.position.y.Lerp();
			});
			multyx.self.objects.values().map(v => {
				v.position.x.Lerp();
				v.position.y.Lerp();
			});

			multyx.all.objects.onWrite((key, value) => {
				if(!value) return;
				value.position.x.Lerp();
				value.position.y.Lerp();
			});	
			multyx.self.objects.onWrite((key, value) => {
				if(!value) return;
				value.position.x.Lerp();
				value.position.y.Lerp();
			});	
            requestAnimationFrame(draw);
        });
	</script>
</body>
</html>`;