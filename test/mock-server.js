import * as http from "node:http";

const server = http.createServer((req, res) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));

    req.on("end", () => {
        const body = Buffer.concat(chunks).toString("utf8");

        console.log("\n=== REQUEST MASUK ===");
        console.log(`${req.method} ${req.url}`);
        console.log("Headers:", req.headers);
        console.log("Body:", body || "(kosong)");

        if (req.url === "/not-found") {
            res.writeHead(404, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: false }));
            return;
        }

        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ success: true }));
    });
});

server.listen(3000, "127.0.0.1", () => {
    console.log("Mock server lokal aktif di http://127.0.0.1:3000");
});