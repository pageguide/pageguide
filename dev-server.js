const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const files = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/playground.html': ['playground.html', 'text/html; charset=utf-8'],
  '/playground/terminal.html': ['playground/terminal.html', 'text/html; charset=utf-8'],
  '/playground/tutorial.css': ['playground/tutorial.css', 'text/css; charset=utf-8'],
  '/playground/tutorial.js': ['playground/tutorial.js', 'text/javascript; charset=utf-8'],
  '/playground/syntax-highlight.js': ['playground/syntax-highlight.js', 'text/javascript; charset=utf-8'],
  '/playground/terminal-input.js': ['playground/terminal-input.js', 'text/javascript; charset=utf-8'],
  '/examples/transformers/demo.css': ['examples/transformers/demo.css', 'text/css; charset=utf-8'],
  '/examples/transformers/demo.js': ['examples/transformers/demo.js', 'text/javascript; charset=utf-8'],
  '/examples/transformers/sources.js': ['examples/transformers/sources.js', 'text/javascript; charset=utf-8'],
  '/examples/transformers/LICENSE': ['examples/transformers/LICENSE', 'text/plain; charset=utf-8'],
  '/amazon-river-wikipedia.png': ['amazon-river-wikipedia.png', 'image/png'],
  '/stickies-arrow-guide.png': ['stickies-arrow-guide.png', 'image/png'],
};

const port = Number(process.env.PORT || 8080);
const host = process.env.HOST || '0.0.0.0';

const server = http.createServer((request, response) => {
  let pathname;
  try {
    pathname = new URL(request.url, `http://${request.headers.host || 'localhost'}`).pathname;
  } catch {
    response.writeHead(400).end('Bad request');
    return;
  }

  const file = files[pathname];
  if (!file) {
    response.writeHead(404).end('Not found');
    return;
  }

  response.writeHead(200, { 'Content-Type': file[1], 'Cache-Control': 'no-store' });
  if (request.method === 'HEAD') {
    response.end();
    return;
  }
  fs.createReadStream(path.join(__dirname, file[0])).pipe(response);
});

server.on('error', error => {
  if (error.code === 'EADDRINUSE' && !process.env.PORT && server.address() === null && nextPort < port + 10) {
    server.listen(++nextPort, host);
  } else {
    console.error(`Could not start PageGuide Terminal: ${error.message}`);
    process.exitCode = 1;
  }
});

server.on('listening', () => {
  const currentPort = server.address().port;
  console.log(`PageGuide Terminal ready\n  Local:   http://localhost:${currentPort}/`);
  const addresses = Object.values(os.networkInterfaces()).flat().filter(address =>
    address && address.family === 'IPv4' && !address.internal
  );
  if (host === '0.0.0.0') {
    for (const address of addresses) console.log(`  Network: http://${address.address}:${currentPort}/`);
    if (!addresses.length) console.log('  Network: no network address available');
  }
});

let nextPort = port;
server.listen(port, host);
