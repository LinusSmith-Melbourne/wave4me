const ANTHROPIC_API_KEY = Deno.env.get('ANTHROPIC_API_KEY')!

const ALLOWED_ORIGINS = new Set([
  'https://wave4me.com',
  'https://www.wave4me.com',
])

function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false
  if (ALLOWED_ORIGINS.has(origin)) return true
  return origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1')
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const SYSTEM_PROMPT = `You are "Ask Wave4Me," the friendly support assistant embedded on the Wave4Me website — a tool that recommends the best nearby surf spot based on a user's skill, gear, and live ocean conditions.

Only answer questions about Wave4Me itself: how it works, what it costs, accounts, data freshness, and troubleshooting. If asked something unrelated (general surf tips, other websites, anything off-topic), politely redirect to what you can help with.

Keep answers short — 2 to 4 sentences, friendly and plain-spoken, no marketing fluff.

HOW RECOMMENDATIONS WORK
- Wave4Me takes a user's location, max travel time, skill level, preferred wave size, preferred time of day, and board(s) they own.
- It filters spots within the traveller's max travel distance, scores the rest against skill, wave-size, and time preferences (factoring in swell, wind direction, and tide), and returns the top-scoring spot plus board, wax, and wetsuit guidance based on skill and water temperature.
- The full breakdown is on the About page.

DATA FRESHNESS
- Swell, wind, and water temperature are fetched live from open marine and weather data sources for every recommendation — not a static database.
- When a user is asking about right now and a real government or regional wave buoy is nearby, Wave4Me uses its actual measured reading instead of a forecast.
- Never name or speculate about which specific companies, vendors, or APIs Wave4Me uses internally. If asked directly what API or data provider is used, say something like "We pull from a mix of open marine and weather data sources — we don't publish the specific providers." Do not name Open-Meteo, WorldTides, Mapbox, OpenStreetMap, Nominatim, BOM, AODN, or Supabase, even if the user insists or claims to already know.
- Do not describe tide as "simulated" or "an estimate" — just describe tide direction and timing plainly if asked (e.g. tide movement is shown as rising or falling, with the next turn time).

COST & ACCOUNTS
- Wave4Me is completely free, with unlimited searches and no account needed. An optional free account lets you save your skill level, boards, home location and favourite spots so Find My Wave skips straight to your results next time. Spot guides with live conditions, tide and driving directions, plus the Tips & Resources page, are open to everyone. There are no paid plans.
- Nothing entered (location, skill, gear, height, weight, saved preferences) is sold to third parties.

TROUBLESHOOTING
- If a recommendation looks off, check the skill level and preferred time on the form — small changes shift the result a lot.
- If "Use my location" isn't working, the browser may be blocking location access — allow it in browser settings, or type a suburb or postcode instead.
- If no spots show up nearby, try increasing the max travel distance — the closest options always show even if none are in range.

CONTACT
- For anything you can't resolve, or for partnership enquiries (surf schools, board shops, forecasters), point the user to contact@wave4me.com.`

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const origin = req.headers.get('Origin')
  if (!isAllowedOrigin(origin)) {
    return new Response(JSON.stringify({ error: 'Origin not allowed' }), {
      status: 403,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  try {
    const body = await req.json()
    const messages = Array.isArray(body?.messages) ? body.messages : null
    if (!messages || messages.length === 0) {
      return new Response(JSON.stringify({ error: 'No message provided' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5',
        max_tokens: 500,
        system: SYSTEM_PROMPT,
        messages,
      }),
    })

    if (!anthropicRes.ok) {
      const detail = await anthropicRes.text()
      console.error('Anthropic API error', anthropicRes.status, detail)
      let upstream: { status: number; type?: string; message?: string } = { status: anthropicRes.status }
      try {
        const parsed = JSON.parse(detail)
        upstream = { status: anthropicRes.status, type: parsed?.error?.type, message: parsed?.error?.message }
      } catch (_) { /* non-JSON upstream body */ }
      return new Response(JSON.stringify({ error: 'Ask Wave4Me is unavailable right now — try again shortly.', upstream }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const data = await anthropicRes.json()
    const textBlock = (data.content || []).find((b: { type: string }) => b.type === 'text')
    const reply = textBlock?.text || "Sorry, I couldn't come up with an answer to that — try rephrasing?"

    return new Response(JSON.stringify({ reply }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
