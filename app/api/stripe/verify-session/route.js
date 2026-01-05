import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export async function POST(request) {
  try {
    const { sessionId, bookingId } = await request.json();

    // Retrieve the session from Stripe
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['line_items', 'total_details'],
    });

    if (session.payment_status === 'paid') {
      // Calculate total tax
      const totalTax = session.total_details?.amount_tax
        ? session.total_details.amount_tax / 100
        : 0;

      // Update booking status
      const { error } = await supabase
        .from('bookings')
        .update({
          payment_status: 'paid',
          stripe_session_id: sessionId,
          total_tax: totalTax,
          status: 'confirmed',
          updated_at: new Date().toISOString(),
        })
        .eq('id', bookingId);

      if (error) {
        console.error('Error updating booking:', error);
        return NextResponse.json(
          { error: 'Failed to update booking' },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        paymentStatus: 'paid',
        totalTax,
        amountTotal: session.amount_total / 100,
      });
    }

    return NextResponse.json({
      success: false,
      paymentStatus: session.payment_status,
    });
  } catch (error) {
    console.error('Verify session error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
