const buildPrompt = ({
    channel,
    templateName,
    renderedSubject,
    renderedBody,
    instructions,
    selectedLevel,
    selectedService,
}) => {
    return [
        'You are helping a dryer vent service team polish a customer communication draft.',
        `Channel: ${channel ?? 'Unknown'}`,
        `Template name: ${templateName}`,
        `Selected level: ${selectedLevel ?? 'Not provided'}`,
        `Selected service: ${selectedService ?? 'Not provided'}`,
        `Instructions: ${instructions ?? 'Improve clarity and readability while preserving facts.'}`,
        'Return JSON only with the exact shape {"subject":"...","body":"...","notes":"..."}.',
        'Keep business facts accurate. Do not invent pricing, guarantees, or scheduling promises.',
        `Rendered subject:\n${renderedSubject || '(none)'}`,
        `Rendered body:\n${renderedBody}`,
    ].join('\n\n')
}

export default async function handler(request, response) {
    if (request.method !== 'POST') {
        response.setHeader('Allow', 'POST')
        response.status(405).json({ error: 'Method not allowed.' })
        return
    }

    const geminiApiKey = process.env.GEMINI_API_KEY?.trim() ?? ''

    if (!geminiApiKey) {
        response.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' })
        return
    }

    const {
        channel,
        templateName,
        renderedSubject,
        renderedBody,
        instructions,
        selectedLevel,
        selectedService,
    } = request.body ?? {}

    if (!templateName || !renderedBody) {
        response.status(400).json({ error: 'templateName and renderedBody are required.' })
        return
    }

    try {
        const geminiResponse = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    contents: [
                        {
                            role: 'user',
                            parts: [{ text: buildPrompt({ channel, templateName, renderedSubject, renderedBody, instructions, selectedLevel, selectedService }) }],
                        },
                    ],
                    generationConfig: {
                        temperature: 0.7,
                        responseMimeType: 'application/json',
                    },
                }),
            },
        )

        const payload = await geminiResponse.json()
        if (!geminiResponse.ok) {
            response.status(geminiResponse.status).json({
                error: payload?.error?.message ?? 'Gemini request failed.',
            })
            return
        }

        const rawDraft = payload?.candidates?.[0]?.content?.parts?.map((part) => part?.text ?? '').join('') ?? ''
        if (!rawDraft.trim()) {
            response.status(502).json({ error: 'Gemini returned an empty draft.' })
            return
        }

        response.status(200).json({ draft: rawDraft })
    } catch (error) {
        response.status(500).json({
            error: error instanceof Error ? error.message : 'Unexpected Gemini server error.',
        })
    }
}