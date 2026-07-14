const WORLDTIDES_API_KEY = Deno.env.get('WORLDTIDES_API_KEY')!

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { lat, lon, date } = await req.json()
    if (typeof lat !== 'number' || typeof lon !== 'number' || !date) {
      return new Response(JSON.stringify({ error: 'lat, lon, and date are required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const url = `https://www.worldtides.info/api/v3?extremes&date=${encodeURIComponent(date)}&days=2&lat=${lat}&lon=${lon}&key=${WORLDTIDES_API_KEY}`
    const res = await fetch(url)
    if (!res.ok) {
      return new Response(JSON.stringify({ error: `WorldTides request failed (${res.status})` }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
    const data = await res.json()
    if (!data.extremes) {
      return new Response(JSON.stringify({ error: 'No tide extremes returned' }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    return new Response(JSON.stringify({ extremes: data.extremes }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
