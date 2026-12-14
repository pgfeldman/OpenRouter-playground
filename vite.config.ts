import { defineConfig } from 'vite';
import fs from 'fs';
import path from 'path';

export default defineConfig({
    base: './',
    server: {
        watch: {
            // Prevent Vite from reloading the page when files in the data directory change
            ignored: ['**/data/**', '**/projects/**']
        }
    },
    plugins: [
        {
            name: 'local-fs-middleware',
            configureServer(server) {
                console.log('>>> LOCAL FS MIDDLEWARE LOADED <<<');
                server.middlewares.use((req, res, next) => {
                    // --- READ ENDPOINT ---
                    if (req.url === '/api/fs/read' && req.method === 'POST') {
                        let body = '';
                        req.on('data', chunk => body += chunk.toString());
                        req.on('end', () => {
                            try {
                                const { filePath } = JSON.parse(body);
                                // Resolves relative to your Vite project root (where package.json lives)
                                const targetPath = path.resolve(process.cwd(), filePath);

                                if (fs.existsSync(targetPath)) {
                                    const content = fs.readFileSync(targetPath, 'utf-8');
                                    res.setHeader('Content-Type', 'application/json');
                                    res.end(JSON.stringify({ success: true, content }));
                                } else {
                                    res.statusCode = 404;
                                    res.end(JSON.stringify({ success: false, error: `File not found: ${targetPath}` }));
                                }
                            } catch (e: any) {
                                res.statusCode = 500;
                                res.end(JSON.stringify({ success: false, error: e.message }));
                            }
                        });
                        return; // Stop the middleware chain here
                    }

                    // --- WRITE ENDPOINT ---
                    if (req.url === '/api/fs/write' && req.method === 'POST') {
                        let body = '';
                        req.on('data', chunk => body += chunk.toString());
                        req.on('end', () => {
                            try {
                                const { filePath, content } = JSON.parse(body);
                                const targetPath = path.resolve(process.cwd(), filePath);

                                // Automatically create directories if they don't exist (e.g., ../../data/chats)
                                fs.mkdirSync(path.dirname(targetPath), { recursive: true });
                                fs.writeFileSync(targetPath, content, 'utf-8');

                                res.setHeader('Content-Type', 'application/json');
                                res.end(JSON.stringify({ success: true }));
                            } catch (e: any) {
                                res.statusCode = 500;
                                res.end(JSON.stringify({ success: false, error: e.message }));
                            }
                        });
                        return; // Stop the middleware chain here
                    }

                    // --- LIST DIRECTORY ENDPOINT ---
                    if (req.url === '/api/fs/list' && req.method === 'POST') {
                        let body = '';
                        req.on('data', chunk => body += chunk.toString());
                        req.on('end', () => {
                            try {
                                const { dirPath = '.' } = JSON.parse(body || '{}');
                                const cwd = process.cwd();
                                const targetPath = path.resolve(cwd, dirPath);

                                if (!fs.existsSync(targetPath)) {
                                    res.statusCode = 404;
                                    res.setHeader('Content-Type', 'application/json');
                                    res.end(JSON.stringify({ success: false, cwd, targetPath, error: `Directory not found: ${targetPath}` }));
                                    return;
                                }

                                const entries = fs.readdirSync(targetPath, { withFileTypes: true }).map(entry => ({
                                    name: entry.name,
                                    isDirectory: entry.isDirectory()
                                }));

                                res.setHeader('Content-Type', 'application/json');
                                res.end(JSON.stringify({ success: true, cwd, targetPath, entries }));
                            } catch (e: any) {
                                res.statusCode = 500;
                                res.setHeader('Content-Type', 'application/json');
                                res.end(JSON.stringify({ success: false, error: e.message }));
                            }
                        });
                        return;
                    }

                    next();
                });
            }
        }
    ]
});