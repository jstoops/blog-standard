// Stands in for OpenAI: answers the two requests that are made for each post.
import { createServer } from 'node:http';

createServer(async (req, res) => {
  if (req.method !== 'POST' || req.url !== '/v1/chat/completions') {
    res.writeHead(404).end();
    return;
  }
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const request = JSON.parse(Buffer.concat(chunks).toString());

  const content =
    request.response_format?.type === 'json_object'
      ? '{"title":"A made-up title","metaDescription":"A made-up description"}'
      : '# A made-up post\n\nIts **text**.';

  res
    .writeHead(200, { 'content-type': 'application/json' })
    .end(JSON.stringify({ choices: [{ message: { content } }] }));
}).listen(Number(process.env.PORT), '127.0.0.1');
