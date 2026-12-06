import { connectDB, disconnectDB } from '../src/config/db.js';
import { Chunk } from '../src/models/index.js';
import { VECTOR_INDEX_NAME } from '../src/config/constants.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const findIndex = async () =>
  (await Chunk.listSearchIndexes()).find((index) => index.name === VECTOR_INDEX_NAME);

await connectDB();

let index = await findIndex();
if (index) {
  console.log(`Index "${VECTOR_INDEX_NAME}" already exists (status: ${index.status}).`);
} else {
  await Chunk.createSearchIndexes();
  console.log(`Index "${VECTOR_INDEX_NAME}" requested. Waiting for Atlas to build it...`);
}

for (let attempt = 0; attempt < 60; attempt++) {
  index = await findIndex();
  if (index?.queryable) break;
  console.log(`  status: ${index?.status ?? 'not listed yet'}`);
  await sleep(5000);
}

console.log(
  index?.queryable
    ? 'The vector index is ready and queryable.'
    : 'Still building. Run this script again in a minute.'
);

await disconnectDB();