# Super Craft Game

Combine elements to discover new ones. Add elements from the inventory, then drag two together or select two on the board. The game saves discoveries, recipes, and the board in your browser.

The four starter elements have built-in recipes. Other pairs use the browser’s [Prompt API](https://developer.chrome.com/docs/ai/prompt-api) if its model is ready. Otherwise, the game downloads [Falcon H1 Tiny 90M](https://huggingface.co/tiiuae/Falcon-H1-Tiny-90M-Instruct-GGUF) (98 MB). [wllama](https://github.com/ngxson/wllama) runs Falcon on the CPU in a browser worker and caches it on the device. Prompts never leave the browser. Serve the game over HTTPS in production; browser storage and performance can vary by device.

## Develop and deploy

```sh
cd frontend
npm ci
npm run dev
```

Run `npm run build` and serve `frontend/dist` with any static web server. The game does not need an API, database, Docker container, or API key. Existing server-side accounts and progress are not imported.
