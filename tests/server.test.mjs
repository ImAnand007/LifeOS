import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import http from 'node:http';
import { fileURLToPath } from 'node:url';

function request(path, method = 'GET') {
  return new Promise((resolve, reject) => {
    const req = http.request({hostname:'127.0.0.1',port:3000,path,method}, res => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve({status:res.statusCode,body}));
    });
    req.on('error', reject);
    req.setTimeout(3000, () => req.destroy(new Error('request timed out')));
    req.end();
  });
}

test('server routes ignore queries while preserving the allowlist', {timeout:10000}, async t => {
  const child = spawn(process.execPath, [fileURLToPath(new URL('../server.mjs', import.meta.url))], {stdio:['ignore','pipe','pipe']});
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('server did not start')), 5000);
      child.stdout.on('data', chunk => { if (String(chunk).includes('LifeOS:')) {clearTimeout(timer);resolve();} });
      child.once('error', error => {clearTimeout(timer);reject(error);});
      child.once('exit', code => {clearTimeout(timer);reject(new Error(`server exited: ${code}`));});
    });
    for (const path of ['/', '/?utm_source=chatgpt.com', '/?x=1&y=2', '/app.js?v=2', '/style.css?v=2', '/model.js?v=2', '/store.js', '/ui.js', '/views.js', '/assistant.js', '/sample.js', '/gl.js', '/island.js','/plan.js','/scene.js','/models.js','/dashboard.js','/welcome.js','/routine.js','/walk.js','/palette.js','/motion.js', '/dm-sans.woff2']) {
      await t.test(path, async () => { const result = await request(path); assert.equal(result.status,200); if(path.startsWith('/?')) assert.match(result.body, /LifeOS/); });
    }
    for (const path of ['/server.mjs?x=1','/missing?x=1','/../server.mjs','/%2e%2e/server.mjs']) {
      await t.test(`reject ${path}`, async () => assert.equal((await request(path)).status,404));
    }
    await t.test('reject POST', async () => assert.equal((await request('/?x=1','POST')).status,404));
  } finally {
    if(child.exitCode === null && child.signalCode === null) { const exited=once(child,'exit');child.kill();await exited; }
  }
});
