import {
  adaptBrainResponseV2,
  normalizeTextInput,
  streamTextChunks,
} from '../dist/index.js';

const input = normalizeTextInput({
  version: '1',
  requestId: 'example-1',
  text: '  Why do fractions with a common denominator add easily?  ',
  locale: 'en-US',
});
console.log('Normalized input:', input.text);

const lesson = adaptBrainResponseV2({
  version: '2',
  response: {
    format: 'markdown',
    text: 'Add the numerators and keep the denominator.',
    blocks: [{ type: 'example', numerator: '1 + 2', denominator: 5 }],
  },
});
console.log('Adapted lesson:', lesson.text, lesson.blocks?.[0]);

const source = async function* () {
  yield 'Try a shared denominator: ';
  yield '1/5 + 2/5 = 3/5.';
};
for await (const event of streamTextChunks(source(), { requestId: input.requestId, maxChunkCharacters: 18 })) {
  console.log(event.type, event);
}
