const initialPrompts = [
    { role: 'system', content: 'Combine two things into one new concrete thing for a crafting game. Reply with only a short English noun phrase. Examples: Water + Fire = Steam. Stone + Wheel = Grindstone.' },
    { role: 'user', content: 'Combine Sand and Water.' }, { role: 'assistant', content: 'Wet Sand' },
    { role: 'user', content: 'Combine Rain and Cold.' }, { role: 'assistant', content: 'Snow' },
    { role: 'user', content: 'Combine Wood and Tool.' }, { role: 'assistant', content: 'Plank' },
];
async function tryFusion(first, second, prompt) {
    const [a, b] = [first, second].sort();
    const inputs = [a.toLowerCase(), b.toLowerCase()];
    const echoes = [...inputs, `${inputs[0]} and ${inputs[1]}`, `${inputs[1]} and ${inputs[0]}`];
    for (const [left, right, temperature] of [[a, b, 0.3], [b, a, 0.65]]) {
        const answer = await prompt(`Combine ${left} and ${right}.`, temperature);
        const line = (answer || '').trim().split('\n')[0];
        const name = line.split('=').at(-1).trim().replace(/^(?:result|fusion):\s*/i, '')
            .replace(/^[*`"']+|[*`"'.!]+$/g, '');
        const words = name.toLowerCase().split(' ');
        if (name.length <= 32 && /^[a-z][a-z-]*(?: [a-z][a-z-]*){0,2}$/i.test(name) &&
            !echoes.includes(name.toLowerCase()) && new Set(words).size === words.length) {
            return name.replace(/\b[a-z]/g, letter => letter.toUpperCase());
        }
    }
    return null;
}

export async function generateFusion(first, second, onStatus) {
    const options = {
        expectedInputs: [{ type: 'text', languages: ['en'] }],
        expectedOutputs: [{ type: 'text', languages: ['en'] }],
    };
    const nativeModel = globalThis.LanguageModel;
    try {
        if (await nativeModel?.availability(options) === 'available') {
            const session = await nativeModel.create({ ...options, initialPrompts });
            try {
                onStatus(`Combining ${first} and ${second} with your browser’s AI…`);
                return await tryFusion(first, second, prompt => session.prompt(prompt));
            } finally {
                session.destroy();
            }
        }
    } catch {
        // A ready browser model can become unavailable between calls.
    }

    const { loadFallbackModel } = await import('./model.js');
    const engine = await loadFallbackModel(onStatus);
    onStatus(`Combining ${first} and ${second}…`);
    return tryFusion(first, second, async (prompt, temperature) => {
        const response = await engine.createChatCompletion({
            messages: [...initialPrompts, { role: 'user', content: prompt }],
            max_tokens: 18,
            temperature,
        });
        return response.choices[0]?.message.content;
    });
}
