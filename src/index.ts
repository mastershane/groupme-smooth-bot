import express from 'express';
import { GroupMeMessageMatchBotRunner } from './groupme-bot-runner';
import dotEnv from 'dotenv';
import { TriggerWordsBot, SmoothBot } from './smooth-bot';
// import Discord from 'discord.js';
import { DiscordBotRunner } from './discord-bot-runner';
import { BedrockRuntimeClient, ListAsyncInvokesCommand } from "@aws-sdk/client-bedrock-runtime";
import { robDataArray } from './rob-thomas-data';
import { smoothArray } from './smooth-data';

// For whatever reason tsc will report errors for the discord.js source code. Need to use this require to get past issue.
/* tslint:disable-next-line */
const Discord = require('discord.js');

dotEnv.config();

const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.raw());

app.get('/', async (req, res) => {
  const bedrockClient = new BedrockRuntimeClient({
    region: "us-east-1",

  });
  const command = new ListAsyncInvokesCommand({ maxResults: 10 });
  try {
    const data = await bedrockClient.send(command);
    console.log("Success", data);
  } catch (error) {
    console.error("Error", error);
  }
  res.status(200).send("Hey, I'm Cool Guy.");
});

app.post('/ask', async (req, res) => {
  const { question } = req.body;
  if (!question) {
    return res.status(400).send({ error: 'Missing question in request body.' });
  }
  // Add Rob Thomas context and Smooth lyrics to the prompt
  const context = robDataArray.join('\n');
  const lyrics = smoothArray.join('\n');
  const prompt = `You are Rob Thomas. Here are some facts about you:\n${context}\nHere are the lyrics to the song Smooth by Santana featuring you, Rob Thomas:\n${lyrics}\nNow, answer this question as the human musician, Rob Thomas. If you don't know the answer, make up a fun or plausible response, improvise, or quote a lyric from Smooth. Never say you don't know; always respond in character, even if you have to invent something. Be creative, humorous, and stay in character as Rob Thomas. Keep messages very short as if responding as a casual text message: ${question}`;
  const bedrockClient = new BedrockRuntimeClient({ region: 'us-east-1' });
  // Use Anthropic Claude 4.5 Haiku inference profile for on-demand Bedrock inference
  const modelId = 'arn:aws:bedrock:us-east-1:047824595368:inference-profile/us.anthropic.claude-haiku-4-5-20251001-v1:0';
  const input = {
    "anthropic_version": "bedrock-2023-05-31",
    "max_tokens": 1024,
    "messages": [
      {
        "role": "user",
        "content": [
          {
            "type": "text",
            "text": prompt
          }
        ]
      }
    ]
  };
  try {
    const { InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');
    const command = new InvokeModelCommand({
      modelId,
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify(input)
    });
    const response = await bedrockClient.send(command);
    const rawBody = (response as any).body;
    const responseBody = JSON.parse(Buffer.from(rawBody).toString('utf-8'));
    res.status(200).send({ answer: responseBody.completion || responseBody });
  } catch (error) {
    console.error('Bedrock error:', error);
    res.status(500).send({ error: 'Failed to get response from Bedrock.' });
  }
});

const bots = [new TriggerWordsBot(), new SmoothBot()];

app.get('/test', (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SmoothBot Tester</title>
  <style>
    body { font-family: sans-serif; max-width: 600px; margin: 60px auto; padding: 0 16px; background: #111; color: #eee; }
    h1 { font-size: 1.4rem; margin-bottom: 4px; }
    p.sub { color: #888; margin-top: 0; margin-bottom: 24px; font-size: 0.9rem; }
    textarea { width: 100%; box-sizing: border-box; padding: 10px; font-size: 1rem; border-radius: 6px; border: 1px solid #444; background: #1e1e1e; color: #eee; resize: vertical; }
    button { margin-top: 10px; padding: 10px 24px; font-size: 1rem; border-radius: 6px; border: none; background: #c0392b; color: #fff; cursor: pointer; }
    button:hover { background: #e74c3c; }
    #result { margin-top: 24px; padding: 16px; border-radius: 6px; background: #1e1e1e; border: 1px solid #333; min-height: 48px; white-space: pre-wrap; word-break: break-word; }
    .match { border-color: #27ae60; }
    .no-match { border-color: #555; color: #888; }
    .label { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: #888; margin-bottom: 6px; }
  </style>
</head>
<body>
  <h1>SmoothBot Tester</h1>
  <p class="sub">Type a message and see how the bots respond.</p>
  <textarea id="msg" rows="3" placeholder="Man it's a hot one…"></textarea>
  <br>
  <button onclick="test()">Test</button>
  <div id="result" class="no-match"><span style="color:#555">Response will appear here.</span></div>
  <script>
    document.getElementById('msg').addEventListener('keydown', function(e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); test(); }
    });
    async function test() {
      const text = document.getElementById('msg').value.trim();
      if (!text) return;
      const el = document.getElementById('result');
      el.className = 'no-match';
      el.textContent = 'Checking…';
      try {
        const res = await fetch('/match', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text })
        });
        const data = await res.json();
        if (data.isMatch) {
          el.className = 'match';
          el.textContent = data.responseText;
        } else {
          el.className = 'no-match';
          el.textContent = 'No match.';
        }
      } catch (e) {
        el.textContent = 'Error: ' + e.message;
      }
    }
  </script>
</body>
</html>`);
});

app.post('/match', async (req, res) => {
  const text: string = req.body?.text;
  if (!text) {
    return res.status(400).json({ error: 'Missing text in request body.' });
  }
  for (const bot of bots) {
    const result = await bot.match(text);
    if (result.isMatch) {
      return res.json({ isMatch: true, responseText: result.responseText });
    }
  }
  return res.json({ isMatch: false, responseText: '' });
});

app.post('/', new GroupMeMessageMatchBotRunner(bots).respond);

const port = Number(process.env.PORT || 5654);
app.listen(port)

if (process.env.ENABLE_DISCORD !== 'false') {
  const Intents = Discord.Intents;
  const client = new Discord.Client({ intents: [Intents.FLAGS.GUILDS, Intents.FLAGS.GUILD_MESSAGES] });

  client.on('ready', () => {
    console.log(`Logged in as ${client.user.tag}!`);
  });

  client.on('messageCreate', new DiscordBotRunner(bots).respond);

  client.login(process.env.DISCORD_CLIENT_TOKEN);
} else {
  console.log('Discord integration disabled (ENABLE_DISCORD=false).');
}


