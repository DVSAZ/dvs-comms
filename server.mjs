import 'dotenv/config'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const distPath = path.join(__dirname, 'dist')

const app = express()
const port = Number(process.env.PORT ?? 3001)

app.use(express.json({ limit: '1mb' }))

app.get('/api/health', (_request, response) => {
    response.json({
        ok: true,
        geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    })
})

app.post('/api/gemini/refine', async (request, response) => {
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

    const prompt = [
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
                            parts: [{ text: prompt }],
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

        response.json({ draft: rawDraft })
    } catch (error) {
        response.status(500).json({
            error: error instanceof Error ? error.message : 'Unexpected Gemini server error.',
        })
    }
})

if (existsSync(distPath)) {
    app.use(express.static(distPath))

    app.get(/^(?!\/api).*/, (_request, response) => {
        response.sendFile(path.join(distPath, 'index.html'))
    })
}

app.listen(port, () => {
    console.log(`DVS Comms server listening on http://localhost:${port}`)
})
