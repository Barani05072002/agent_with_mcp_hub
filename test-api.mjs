import fetch from 'node-fetch';

async function run() {
  const res = await fetch('http://localhost:3000/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'What is 100 + 523?' }]
    })
  });
  
  if (!res.ok) {
    console.error('Status:', res.status);
    console.error(await res.text());
    return;
  }

  const reader = res.body;
  reader.on('data', chunk => {
    console.log(chunk.toString());
  });
  reader.on('end', () => {
    console.log('Stream ended');
  });
}

run().catch(console.error);
