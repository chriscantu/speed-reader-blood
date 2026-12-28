// Loads the Blood reading engine and manages the memory shared with it.
// Never keep a view of engine.memory: it goes stale when the engine's memory grows.

const LOAD_ERROR = 'Could not load the Blood reading engine';
const ALIGNMENT = 16;
const BYTES_PER_UNIT = 2;

export async function loadEngine(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP status ${response.status}`);
    const { instance } = await WebAssembly.instantiate(await response.arrayBuffer(), {});
    instance.exports.__wasm_call_ctors?.();
    return instance.exports;
  } catch (error) {
    throw new Error(`${LOAD_ERROR}: ${error.message}`, { cause: error });
  }
}

export const engine = await loadEngine(new URL('./engine.wasm', import.meta.url));

// Lets the Safari tests check which engine is running.
if (typeof document !== 'undefined') {
  document.documentElement.setAttribute('data-speedreader-engine', 'blood');
}

// Returns 0, a null pointer, when byteCount is 0. The caller must release the memory.
export function allocate(byteCount) {
  if (byteCount === 0) return 0;
  const pointer = engine.blood_alloc(byteCount, ALIGNMENT) >>> 0;
  if (pointer === 0) throw new Error(`The Blood reading engine could not allocate ${byteCount} bytes`);
  return pointer;
}

export function release(pointer, byteCount) {
  if (pointer !== 0) engine.blood_free(pointer, byteCount);
}

// A list of records in engine memory: where it is, its size, and how many records it holds.
export const NO_RECORDS = Object.freeze({ pointer: 0, byteCount: 0, count: 0 });

// Allocates a list, then calls fill(pointer) to write it. fill returns the number of records.
// The caller must release the result with releaseRecords.
export function createRecords(byteCount, fill) {
  const pointer = allocate(byteCount);
  try {
    return { pointer, byteCount, count: fill(pointer) };
  } catch (error) {
    release(pointer, byteCount);
    throw error;
  }
}

export function releaseRecords({ pointer, byteCount }) {
  release(pointer, byteCount);
}

// Copies text into engine memory as UTF-16, calls use(pointer, length), then frees the copy.
export function withText(text, use) {
  const byteCount = text.length * BYTES_PER_UNIT;
  const pointer = allocate(byteCount);
  try {
    const units = new Uint16Array(engine.memory.buffer, pointer, text.length);
    for (let i = 0; i < text.length; i++) units[i] = text.charCodeAt(i);
    return use(pointer, text.length);
  } finally {
    release(pointer, byteCount);
  }
}
