import { smoothArray } from "./smooth-data";
import { textCosineSimilarity, lyricContainmentScore, lyricBigramScore } from "./cosine-similarity";
import { robDataArray } from "./rob-thomas-data";
import { BedrockRuntimeClient } from "@aws-sdk/client-bedrock-runtime";

export interface MatchResult {
	responseText: string;
	isMatch: boolean;
}

export interface IMatchBot {
	match: (text: string) => Promise<MatchResult>;
}

export class TriggerWordsBot implements IMatchBot {
	public async match(text: string) {
		const normalizedText = text.toLowerCase();
		if (normalizedText.includes('play smooth') || normalizedText.includes('!smooth')) {
			return { isMatch: true, responseText: 'https://youtu.be/6Whgn_iE5uc' };
		}
		if (normalizedText.includes('rob thomas') || normalizedText.includes('robert thomas') || normalizedText.includes('robot thomas')) {
			// Add Rob Thomas context and Smooth lyrics to the prompt
			// const context = robDataArray.join('\n');
			// const lyrics = smoothArray.join('\n');
			// const prompt = `You are Rob Thomas. Here are some facts about you:\n${context}\nHere are the lyrics to the song Smooth by Santana featuring you, Rob Thomas:\n${lyrics}\nNow, answer this question as the human musician, Rob Thomas. If you don't know the answer, make up a fun or plausible response, improvise, or quote a lyric from Smooth. Never say you don't know; always respond in character, even if you have to invent something. Be creative, humorous, and stay in character as Rob Thomas. Keep messages very short as if responding as a casual text message: ${normalizedText	}`;


			// const bedrockClient = new BedrockRuntimeClient({ region: 'us-east-1' });
			// // Use Anthropic Claude 4.5 Haiku inference profile for on-demand Bedrock inference
			// const modelId = 'arn:aws:bedrock:us-east-1:047824595368:inference-profile/us.anthropic.claude-haiku-4-5-20251001-v1:0';
			// const input = {
			// 	"anthropic_version": "bedrock-2023-05-31",
			// 	"max_tokens": 1024,
			// 	"messages": [
			// 		{
			// 			"role": "user",
			// 			"content": [
			// 				{
			// 					"type": "text",
			// 					"text": prompt
			// 				}
			// 			]
			// 		}
			// 	]
			// };
			// try {
			// 	const { InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');
			// 	const command = new InvokeModelCommand({
			// 		modelId,
			// 		contentType: 'application/json',
			// 		accept: 'application/json',
			// 		body: JSON.stringify(input)
			// 	});
			// 	const response = await bedrockClient.send(command);
			// 	const rawBody = (response as any).body;
			// 	const responseBody = JSON.parse(Buffer.from(rawBody).toString('utf-8'));
			// 	return { isMatch: true, responseText: responseBody.completion || responseBody.content[0].text };
			// } catch (error) {
			// 	console.error('Bedrock error:', error);
			// }

			const index = Math.floor(Math.random() * robDataArray.length);
			return { isMatch: true, responseText: robDataArray[index] };
		}
		if (normalizedText.includes('santana')) {
			return { isMatch: true, responseText: 'https://youtu.be/h4Mrp6wuSwk' };
		}
		return { isMatch: false, responseText: '' };
	}
}

// tslint:disable-next-line: max-classes-per-file
export class SmoothBot implements IMatchBot {
	public async match(text: string) {
		// removing the !gif keyword
		const cleanText = text.replace(/!gif/ig, '').trim();
		const bestMatch = smoothArray.map((lyricLine) => ({
			line: lyricLine,
			match: Math.max(
				textCosineSimilarity(cleanText, lyricLine),
				// lyricContainmentScore(cleanText, lyricLine),
				// lyricBigramScore(cleanText, lyricLine)
			)
		})).sort((a, b) => b.match - a.match)[0]

		if (bestMatch.match >= .95) {
			let nextLineIndex = smoothArray.indexOf(bestMatch.line) + 1;
			if (nextLineIndex >= smoothArray.length) {
				nextLineIndex = 0;
			}
			return { isMatch: true, responseText: smoothArray[nextLineIndex] }
		}

		if (bestMatch.match >= .80) {
			return {
				isMatch: true,
				responseText: "Did you mean to sing the lyric '" + bestMatch.line + "' from the Grammy winning hit song Smooth by Santana f. Rob Thomas?"
			}
		}

		return { isMatch: false, responseText: '' };
	}
}



