import axios from "axios";
import * as fs from "node:fs";
import * as http from "node:http";

let server;
let mockBaseUrl;

// 1. Nyalakan server HTTP lokal sebelum seluruh test berjalan
beforeAll(async () => {
    server = http.createServer((req, res) => {
        const chunks = [];
        req.on("data", (chunk) => chunks.push(chunk));

        req.on("end", () => {
            const rawBody = Buffer.concat(chunks).toString("utf8");
            console.info(`[Mock Server] ${req.method} ${req.url} | Body: ${rawBody || "(kosong)"}`);

            // Simulasi endpoint 404
            if (req.url && req.url.startsWith("/not-found")) {
                res.writeHead(404, { "Content-Type": "application/json" });
                res.end(JSON.stringify({ success: false, message: "Not Found" }));
                return;
            }

            // Balasan default 200 OK dengan JSON {"success": true}
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: true }));
        });
    });

    await new Promise((resolve) => {
        server.listen(0, "127.0.0.1", () => {
            const { port } = server.address();
            mockBaseUrl = `http://127.0.0.1:${port}`;
            resolve();
        });
    });
});

// 2. Matikan server setelah seluruh test selesai
afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
});

describe('HTTP Client', () => {
    it('should be supported by axios', async () => {
        const httpClient = axios.create({
            timeout: 5000,
            baseURL: "https://jkt48.com/"
        });
        expect(httpClient).toBeDefined();
    });
});

describe('HTTP Method', () => {
    const httpClient = axios.create({
        timeout: 5000
    });

    // Arahkan baseURL ke server lokal yang baru menyala
    beforeAll(() => {
        httpClient.defaults.baseURL = mockBaseUrl;
    });

    httpClient.interceptors.request.use(
        async (config) => {
            console.info(`Send request to ${config.baseURL}${config.url}`);
            return config;
        },
        async (error) => {
            console.error(`Request error : ${error.message}`);
            return Promise.reject(error);
        },
        { synchronous: false }
    );

    httpClient.interceptors.response.use(
        async (response) => {
            const fullUrl = response.config.baseURL + response.config.url;
            const body = JSON.stringify(response.data);
            console.info(`Receive response from ${fullUrl} with body ${body}`);
            return response;
        },
        async (error) => {
            console.error(`Response error : ${error.message}`);
            return Promise.reject(error);
        },
        { synchronous: false }
    );

    it('should support GET method', async () => {
        const response = await httpClient.get('/');
        expect(response.status).toBe(200);
    });

    it('should support GET method with config', async () => {
        const response = await httpClient.get('/', {
            params: { name: "freya" },
            headers: { "Accept": "application/json" }
        });
        expect(response.status).toBe(200);
        expect(response.statusText).toBe("OK");
        expect(response.data.success).toBe(true);
    });

    it('should support POST with JSON request body', async () => {
        const json = { username: "freya", password: "rahasia" };
        const response = await httpClient.post('/', json, {
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            }
        });
        expect(response.status).toBe(200);
        expect(response.statusText).toBe("OK");
        expect(response.data.success).toBe(true);
    });

    it('should support POST with TEXT request body', async () => {
        const text = "Freya Jayawardana";
        const response = await httpClient.post('/', text, {
            headers: {
                "Content-Type": "text/plain",
                "Accept": "application/json"
            }
        });
        expect(response.status).toBe(200);
        expect(response.statusText).toBe("OK");
        expect(response.data.success).toBe(true);
    });

    it('should support POST with FORM request body', async () => {
        const json = { username: "freya", password: "rahasia" };
        const response = await httpClient.post('/', json, {
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            }
        });
        expect(response.status).toBe(200);
        expect(response.statusText).toBe("OK");
        expect(response.data.success).toBe(true);
    });

    it('should support POST with MULTIPART request body', async () => {
        // Fallback buffer PNG 1x1 piksel jika file image.png belum ada di folder root
        const pngFallback = Buffer.from(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
            "base64"
        );
        const data = fs.existsSync("image.png") ? fs.readFileSync("image.png") : pngFallback;

        const form = new FormData();
        form.append("username", "freya");
        form.append("password", "rahasia");
        form.append("file", new Blob([data], { type: "image/png" }), "image.png");

        const response = await httpClient.post('/', form);
        expect(response.status).toBe(200);
        expect(response.statusText).toBe("OK");
        expect(response.data.success).toBe(true);
    });
});

describe('Error Handler', () => {
    const httpClient = axios.create({
        timeout: 5000,
        validateStatus: (status) => status < 500
    });

    beforeAll(() => {
        httpClient.defaults.baseURL = mockBaseUrl;
    });

    it('should error if 404 not found', async () => {
        const response = await httpClient.get('/not-found');
        expect(response.status).toBe(404);
    });
});