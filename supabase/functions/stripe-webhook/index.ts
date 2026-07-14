import { createClient } from 'npm:@supabase/supabase-js@2'
import Stripe from 'npm:stripe@^17'

const stripe = new Stripe(Deno.env.get('STRIPE_API_KEY')!)
const cryptoProvider = Stripe.createSubtleCryptoProvider()
const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SIGNING_SECRET')!

const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

Deno.serve(async (req) => {
  const signature = req.headers.get('Stripe-Signature')
  const body = await req.text()

  if (!signature) {
    return new Response('Missing Stripe-Signature header', { status: 400 })
  }

  let event: Stripe.Event
  try {
    event = await stripe.webhooks.constructEventAsync(body, signature, webhookSecret, undefined, cryptoProvider)
  } catch (err) {
    return new Response(`Webhook signature verification failed: ${err instanceof Error ? err.message : err}`, { status: 400 })
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session
        const userId = session.client_reference_id
        if (userId) {
          const { error } = await supabaseAdmin.from('subscriptions').upsert({
            user_id: userId,
            stripe_customer_id: typeof session.customer === 'string' ? session.customer : session.customer?.id ?? null,
            stripe_subscription_id: typeof session.subscription === 'string' ? session.subscription : session.subscription?.id ?? null,
            plan: 'shredder',
            status: 'active',
            updated_at: new Date().toISOString(),
          })
          if (error) console.error('Failed to upsert subscription on checkout completion', error)
        }
        break
      }
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription
        const isDeleted = event.type === 'customer.subscription.deleted'
        const { error } = await supabaseAdmin.from('subscriptions')
          .update({
            status: isDeleted ? 'canceled' : subscription.status,
            plan: isDeleted || subscription.status !== 'active' ? 'free' : 'shredder',
            current_period_end: subscription.current_period_end
              ? new Date(subscription.current_period_end * 1000).toISOString()
              : null,
            updated_at: new Date().toISOString(),
          })
          .eq('stripe_subscription_id', subscription.id)
        if (error) console.error('Failed to update subscription', event.type, error)
        break
      }
      default:
        break
    }
  } catch (err) {
    console.error('Error processing webhook event', event.type, err)
    return new Response('Error processing webhook', { status: 500 })
  }

  return new Response(JSON.stringify({ received: true }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
