import { Wllama } from '@wllama/wllama';
import wasm from '@wllama/wllama/esm/wasm/wllama.wasm?url';

const modelUrl = 'https://huggingface.co/tiiuae/Falcon-H1-Tiny-90M-Instruct-GGUF/resolve/578d134817c19bc48991ccff9a14709d664261cc/Falcon-H1-Tiny-90M-Instruct-Q8_0.gguf';
let engine;

export async function loadFallbackModel(onStatus) {
    if (!engine) {
        const pending = new Wllama({ default: wasm });
        try {
            await pending.loadModelFromUrl(modelUrl, {
                n_ctx: 512,
                n_gpu_layers: 0,
                progressCallback: ({ loaded, total }) => {
                    if (total) onStatus(`Downloading AI model… ${Math.floor(loaded / total * 100)}%`);
                },
            });
            engine = pending;
        } catch (error) {
            await pending.exit().catch(() => {});
            throw error;
        }
    }
    return engine;
}
