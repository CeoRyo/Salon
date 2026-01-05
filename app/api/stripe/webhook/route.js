import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// Create Supabase admin client for webhook
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export async function POST(request) {
  try {
    const body = await request.text();
    const signature = request.headers.get('stripe-signature');

    let event;

    // If webhook secret is configured, verify signature
    if (process.env.STRIPE_WEBHOOK_SECRET) {
      try {
        event = stripe.webhooks.constructEvent(
          body,
          signature,
          process.env.STRIPE_WEBHOOK_SECRET
        );
      } catch (err) {
        console.error('Webhook signature verification failed:', err.message);
        return NextResponse.json(
          { error: 'Webhook signature verification failed' },
          { status: 400 }
        );
      }
    } else {
      event = JSON.parse(body);
    }

    // Handle the event
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const bookingId = session.metadata?.booking_id;

        if (bookingId) {
          // Calculate total tax from the session
          const totalTax = session.total_details?.amount_tax
            ? session.total_details.amount_tax / 100
            : 0;

          // Update booking with payment info
          const { error } = await supabase
            .from('bookings')
            .update({
              payment_status: 'paid',
              stripe_session_id: session.id,
              total_tax: totalTax,
              status: 'confirmed',
              updated_at: new Date().toISOString(),
            })
            .eq('id', bookingId);

          if (error) {
            console.error('Error updating booking:', error);
          } else {
            console.log(`Booking ${bookingId} confirmed with payment`);
          }
        }
        break;
      }

      case 'checkout.session.expired': {
        const session = event.data.object;
        const bookingId = session.metadata?.booking_id;

        if (bookingId) {
          // Mark booking as payment expired
          await supabase
            .from('bookings')
            .update({
              payment_status: 'expired',
              status: 'cancelled',
              updated_at: new Date().toISOString(),
            })
            .eq('id', bookingId);
        }
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json(
      { error: 'Webhook handler failed' },
      { status: 500 }
    );
  }
}

// Disable body parsing for webhooks
export const config = {
  api: {
    bodyParser: false,
  },
};
