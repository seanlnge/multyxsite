/* Client Files */
const BasicClientHTML = `<DOCTYPE! html>
<html>
    <head>
        <style>
            * { padding: 0; margin: 0 }
            body { overflow: hidden }
            #canvas { width: 100vw; height: 100vh }
        </style>
    </head>
    <body>
        <canvas id="canvas"></canvas>
        
        <script src="https://cdn.jsdelivr.net/npm/multyx-client@0.1.1/multyx.js"></script>
        <script src="script.js"></script>
    </body>
</html>`;

const BasicClientJS = `const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
ctx.fillStyle = "black";

const multyx = new Multyx();

multyx.forAll(client => {
    client.x.Lerp();
    client.y.Lerp();
});

multyx.loop(() => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for(const client of Object.values(multyx.clients)) {
        ctx.fillRect(client.x, client.y, 10, 10);
    }
});`;

export const BasicClient = JSON.stringify({
    name: "client",
    children: [{
        name: "index.html",
        content: BasicClientHTML
    }, {
        name: "script.js",
        content: BasicClientJS
    }]
});


/* Server Files */
const BasicServerJS = `import Multyx from "multyx";

const multyx = new Multyx.MultyxServer();

multyx.on(Multyx.Event.Connection, client => {
    client.self.x = Math.random() * 500;
    client.self.y = Math.random() * 500;

    client.self.x.min(0).max(500);
    client.self.y.min(0).max(500);

    client.controller.listenTo(['w', 'a', 's', 'd'], state => {
        if(state.keys['w']) client.self.y -= 100 * multyx.deltaTime;
        if(state.keys['a']) client.self.x == 100 * multyx.deltaTime;
        if(state.keys['s']) client.self.y += 100 * multyx.deltaTime;
        if(state.keys['d']) client.self.x += 100 * multyx.deltaTime;
    });
});`;

const BasicServerJSON = `{
    "name": "basic",
    "version": "1.0.0",
    "scripts": {
        "build": "node index.js"
    },
    "author": "",
    "license": "ISC",
    "description": "",
    "dependencies": {
        "multyx": "^0.2.3"
    }
}`;

export const BasicServer = JSON.stringify({
    name: "server",
    children: [{
        name: "index.js",
        content: BasicServerJS
    }, {
        name: "package.json",
        content: BasicServerJSON
    }]
});