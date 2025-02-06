/* Client Files */
const ClientHTML = `<!DOCTYPE html>
<html>
    <head>
        <link rel="stylesheet" type="text/css" href="./style.css" />
        <script defer src="../../client/multyx.js"></script>
        <script defer src="script.js"></script>
    </head>
    <body>
        <div class="messages">
            <input class="messageEntry" placeholder="Enter your name..." />
            <button onclick="joinGame()">Join Game</button>
        </div>
        <canvas id="gameCanvas"></canvas>

        <script src="https://cdn.jsdelivr.net/npm/multyx-client@0.1.0/multyx.js"></script>
        <script src="script.js"></script>
    </body>
</html>`;

const ClientCSS = `body {
    background: linear-gradient(#e66465, #9198e5);
    width: 100vw;
    height: 100vh;
    font-family: sans-serif;
    margin: 0;
    display: flex;
    justify-content: center;
    align-items: center;
}
.messages {
    margin: 100px;
    width: calc(100vw - 200px);
    height: calc(100vh - 200px);
    max-width: 100%;
    display: flex;
    flex-direction: column;
    gap: 10px;
    align-items: center;
    background: #fffd;
    border-radius: 4px;
    border: 2px solid #fff;
    padding: 20px;
    overflow: hidden;
}
.messageBox {
    width: 100%;
    padding: 10px;
    flex: 1;
    border-radius: 4px;
    background: #fff;
    overflow-y: scroll;
}
.messageEntry {
    flex: 1;
    padding: 10px;
    border-radius: 4px;
    border: 1px solid #ccc;
    margin-right: 10px;
}
#gameCanvas {
    position: absolute;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    display: none;
}`;

const ClientJS = `const multyx = new Multyx();

// Function called when join game button pressed
async function joinGame() {
    const valid = await multyx.send("join", document.querySelector(".messageEntry").value, true);

    if(!valid) {
        document.querySelector(".messageEntry").value = "";
        alert("Name was not valid. Try another one");
        return;
    }

    // Show the canvas and hide the name entry box
    document.querySelector(".messages").style.display = "none";
    document.querySelector("#gameCanvas").style.display = "block";

    multyx.controller.mapCanvasPosition(canvas, { top: 1000, anchor: 'center' });
    multyx.controller.mapMouseToCanvas(canvas);

    ctx.fillStyle = "white";
    ctx.fillRect(-1000, -1000, 2000, 2000);

    // Lerp all clients to ever join the players team
    multyx.forAll(client => {
        client.x.Lerp();
        client.y.Lerp();
    });
    multyx.teams.players.bullets.forAll(bullet => {
        bullet.x.PredictiveLerp();
        bullet.y.PredictiveLerp();
    });
}

const canvas = document.querySelector("#gameCanvas");
const ctx = canvas.getContext("2d");

multyx.loop(() => {
    if(!multyx.teams.players) return;

    ctx.clearRect(-1000, -1000, 2000, 2000);
    ctx.fillStyle = "white";
    ctx.fillRect(-1000, -1000, 2000, 2000);

    ctx.fillStyle = "black";
    for(const uuid of multyx.teams.players.clients) {
        const client = multyx.clients[uuid];
        ctx.fillRect(client.x-20, client.y-20, 40, 40);
    }
    for(const bullet of multyx.teams.players.bullets) {
        ctx.beginPath();
        ctx.ellipse(bullet.x, bullet.y, 5, 5, 0, 0, Math.PI*2);
        ctx.closePath();
        ctx.fill();
    }
}, 60);`;

export const ShooterClient = JSON.stringify({
    name: "client",
    children: [{
        name: "index.html",
        content: ClientHTML
    }, {
        name: "style.css",
        content: ClientCSS
    }, {
        name: "script.js",
        content: ClientJS
    }]
});


/* Server Files */
const ServerTS = `import {
    MultyxServer,
    MultyxTeam,
    Events,
    Input
} from 'Multyx';

const multyx = new MultyxServer({ tps: 20 }, () => console.log("Multyx Server Started"));

const activePlayers = new MultyxTeam("players");
activePlayers.self.bullets = [];

// Disallow changing of client values by the client
// All client movement can be computed by the server
multyx.on(Events.Connect, client => client.self.disable());

multyx.on("join", (client, name) => {
    // Ensure client name is not null, and does not already exist
    if(activePlayers.getClient(client.uuid) !== null) return false;
    if(typeof name !== "string") return false;
    if(Array.from(activePlayers.clients).find(x => x.self.name == name)) return false;

    // Add client to MultyxTeam of active players
    activePlayers.addClient(client);

    // Allow all active players to see self information
    client.self.addPublic(activePlayers);

    client.self.name = name;
    client.self.x = Math.random() * 2000 - 1000;
    client.self.y = Math.random() * 2000 - 1000;
    client.self.health = 100;
    client.self.deaths = 0;
    client.self.speed = 100;
    client.self.bulletDamage = 20;
    client.self.bulletSpeed = 300;
    
    // Make client send event if pressing these keys
    client.controller.listenTo(["w", "a", "s", "d", Input.MouseMove]);

    // Constrain client inside box
    client.self.x.min(-1000).max(1000);
    client.self.y.min(-1000).max(1000);

    // Event to listen for shooting
    client.controller.listenTo(Input.MouseDown, state => {
        const direction = Math.atan2(
            state.mouse.y - client.self.y,
            state.mouse.x - client.self.x
        );
    
        // Get cartesian values of speed
        const speed = client.self.bulletSpeed;
        const speedX = Math.cos(direction) * speed;
        const speedY = Math.sin(direction) * speed;
        
        // Create a new bullet and push it to the activePlayers public object
        activePlayers.self.bullets.push({
            x: client.self.x,
            y: client.self.y,
            client: client.uuid,
            damage: client.self.bulletDamage,
            speedX, speedY,
        });
    });

    return true;
});

// Runs every update before information gets broadcast to clients
multyx.on(Events.Update, () => {
    for(const { self, controller } of activePlayers.clients) {
        if(controller.state.keys["w"]) self.y += self.speed * multyx.deltaTime;
        if(controller.state.keys["a"]) self.x -= self.speed * multyx.deltaTime;
        if(controller.state.keys["s"]) self.y -= self.speed * multyx.deltaTime;
        if(controller.state.keys["d"]) self.x += self.speed * multyx.deltaTime;
    }

    const bullets = activePlayers.self.bullets;

    for(let i=0; i<bullets.length; i++) {
        bullets[i].x += bullets[i].speedX * multyx.deltaTime;
        bullets[i].y += bullets[i].speedY * multyx.deltaTime;

        // Bullet went out of bounds
        if(Math.abs(bullets[i].x) > 1000
        || Math.abs(bullets[i].y) > 1000) {
            bullets.splice(i--, 1);
            continue;
        }

        // Check for collisions between bullet and all clients
        for(const { uuid, self } of activePlayers.clients) {
            // Bullet can't hit same person who shot it
            if(bullets.client === uuid) continue;

            const dx = self.x - bullets[i].x;
            const dy = self.y - bullets[i].y;

            // Center of bullet is less than 10 units from center of player
            if(dx**2 + dy**2 < 10**2) {
                self.health -= bullets[i].damage;

                // Alter player's stats and reset position and health
                if(self.health <= 0) {
                    self.health = 100;
                    self.x = Math.random() * 2000 - 1000;
                    self.y = Math.random() * 2000 - 1000;
                    self.deaths++;
                }
                bullets.splice(i--, 1);
                break;
            }
        }
    }
});`;

const ServerTSConfig = `{
    "include": ["index.ts"],
    "compilerOptions": {
        "target": "es2016",
        "module": "CommonJS",
        "allowJs": true,
        "baseUrl": "./",
        "esModuleInterop": true,
        "strict": true
    },
    "tsc-alias": {
        "verbose": false,
        "resolveFullPaths": true
    }
}`;

const ServerPackageJSON = `{
    "name": "shooter",
    "version": "1.0.0",
    "scripts": {
        "install": "npm install",
        "build": "tsc && node index.js"
    },
    "author": "",
    "license": "ISC",
    "description": "",
    "dependencies": {
        "multyx": "^0.2.0",
        "ts-alias": "^0.0.7"
    },
    "devDependencies": {
        "tsc-alias": "^1.8.10"
    }
}`;

export const ShooterServer = JSON.stringify({
    name: "server",
    children: [{
        name: "index.ts",
        content: ServerTS
    }, {
        name: "tsconfig.json",
        content: ServerTSConfig
    }, {
        name: "package.json",
        content: ServerPackageJSON
    }]
});