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

app.post('/', new GroupMeMessageMatchBotRunner(bots).respond);

const port = Number(process.env.PORT || 5654);
app.listen(port)

const Intents = Discord.Intents;

const client = new Discord.Client({ intents: [Intents.FLAGS.GUILDS, Intents.FLAGS.GUILD_MESSAGES] });

client.on('ready', () => {
  console.log(`Logged in as ${client.user.tag}!`);
});

client.on('messageCreate', new DiscordBotRunner(bots).respond);


client.login(process.env.DISCORD_CLIENT_TOKEN);


