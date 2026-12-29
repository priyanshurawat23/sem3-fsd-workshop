const http = require('http');
const fs = require('fs');
const path = require('path');

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

http
  .createServer((req, res) => {
    if (req.url.startsWith('/students')) {
      const proxy = http.request(
        { host: 'localhost', port: 5000, path: req.url, method: req.method, headers: req.headers },
        (apiRes) => {
          res.writeHead(apiRes.statusCode, apiRes.headers);
          apiRes.pipe(res);
        }
      );
      proxy.on('error', () => {
        res.writeHead(502, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ message: 'API not running on port 5000' }));
      });
      req.pipe(proxy);
      return;
    }

    const name = req.url === '/' ? 'index.html' : path.basename(req.url.split('?')[0]);
    const file = path.join(__dirname, name);
    if (!types[path.extname(name)] || !fs.existsSync(file)) {
      res.writeHead(404);
      return res.end('Not found');
    }
    res.writeHead(200, { 'Content-Type': types[path.extname(name)] });
    fs.createReadStream(file).pipe(res);
  })
  .listen(3000, () => console.log('Open http://localhost:3000'));