// Code is based on the cosine similiarity section of this article https://medium.com/@sumn2u/string-similarity-comparision-in-js-with-examples-4bae35f13968

interface Dictionary<V> {
    [key: string]: V;
}

function termFreqMap(str: string): Dictionary<number> {
	const words = str.split(' ');
	const termFreq:Dictionary<number> = {};
	words.forEach((w) => {
		termFreq[w] = (termFreq[w] || 0) + 1;
	});
	return termFreq;
}

function addKeysToDict(map: Dictionary<number>, dict: Dictionary<boolean>) {

	// tslint:disable-next-line: forin
	for (const key in map) {
		dict[key] = true;
	}
}

function termFreqMapToVector(map: Dictionary<number>, dict: Dictionary<boolean>): number[]  {
	const termFreqVector = [];
	// tslint:disable-next-line: forin
	for (const term in dict) {
		termFreqVector.push(map[term] || 0);
	}
	return termFreqVector;
}

function vecDotProduct(vecA: number[], vecB: number[]) {
	let product = 0;
	for (let i = 0; i < vecA.length; i++) {
		product += vecA[i] * vecB[i];
	}
	return product;
}

function vecMagnitude(vec: number[]) {
	let sum = 0;
	// tslint:disable-next-line: prefer-for-of
	for (let i = 0; i < vec.length; i++) {
		sum += vec[i] * vec[i];
	}
	return Math.sqrt(sum);
}

function cosineSimilarity(vecA: number[], vecB: number[]) {
	return vecDotProduct(vecA, vecB) / (vecMagnitude(vecA) * vecMagnitude(vecB));
}

function normalizeString(str: string) {
	return str.replace(/[^a-zA-Z ]/g, "").toLowerCase();
}

export function textCosineSimilarity(strA: string, strB: string) {
	const normalizedA = normalizeString(strA);
	const normalizedB = normalizeString(strB);

	const termFreqA = termFreqMap(normalizedA);
	const termFreqB = termFreqMap(normalizedB);

	const dict = {};
	addKeysToDict(termFreqA, dict);
	addKeysToDict(termFreqB, dict);

	const termFreqVecA = termFreqMapToVector(termFreqA, dict);
	const termFreqVecB = termFreqMapToVector(termFreqB, dict);

	return cosineSimilarity(termFreqVecA, termFreqVecB);
}

const STOP_WORDS = new Set([
	'a', 'an', 'the',
	'and', 'or', 'but', 'so', 'yet', 'nor',
	'i', 'me', 'my', 'we', 'our', 'you', 'your', 'he', 'his', 'she', 'her',
	'it', 'its', 'they', 'them', 'their',
	'is', 'am', 'are', 'was', 'were', 'be', 'been', 'being',
	'have', 'has', 'had', 'do', 'does', 'did',
	'will', 'would', 'could', 'should', 'can', 'may', 'might',
	'of', 'in', 'on', 'at', 'to', 'for', 'with', 'from', 'by',
	'about', 'as', 'up', 'out', 'if', 'than', 'then', 'that',
	'this', 'these', 'those', 'not', 'no', 'oh', 'well',
]);

function meaningfulWords(str: string): string[] {
	return normalizeString(str)
		.split(' ')
		.filter(w => w.length > 0 && !STOP_WORDS.has(w));
}

// What fraction of the lyric's consecutive word pairs (bigrams) appear in the
// message in the same order. Uses all words (not just meaningful ones) so that
// pairs like "hot one" or "midday sun" stay intact, while scattered common words
// that happen to share a lyric never form the right consecutive pairs.
// Returns 0 for lyrics with fewer than 2 words.
export function lyricBigramScore(message: string, lyric: string): number {
	const lyricWords = normalizeString(lyric).split(' ').filter(w => w.length > 0);
	if (lyricWords.length < 2) {
		return 0;
	}
	const msgWords = normalizeString(message).split(' ').filter(w => w.length > 0);

	const msgBigrams = new Set<string>();
	for (let i = 0; i < msgWords.length - 1; i++) {
		msgBigrams.add(msgWords[i] + ' ' + msgWords[i + 1]);
	}

	let matched = 0;
	for (let i = 0; i < lyricWords.length - 1; i++) {
		if (msgBigrams.has(lyricWords[i] + ' ' + lyricWords[i + 1])) {
			matched++;
		}
	}
	return matched / (lyricWords.length - 1);
}

// What fraction of the lyric's *meaningful* words appear in the message.
// Ignores stop words so that common words like "and", "its", "like" don't
// produce false matches on unrelated long messages.
// Returns 0 if the lyric has fewer than 2 meaningful words.
export function lyricContainmentScore(message: string, lyric: string): number {
	const lyricWords = meaningfulWords(lyric);
	if (lyricWords.length < 2) {
		return 0;
	}
	const msgWords = new Set(meaningfulWords(message));
	const matched = lyricWords.filter(w => msgWords.has(w)).length;
	return matched / lyricWords.length;
}
