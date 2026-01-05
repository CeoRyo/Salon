import { NextResponse } from 'next/server';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      bookingId,
      serviceName,
      servicePrice,
      salonName,
      customerEmail,
      bookingDate,
      bookingTime,
      staffName,
      durationMinutes,
    } = body;

    // Convert price to cents
    const priceInCents = Math.round(parseFloat(servicePrice) * 100);

    // Create Stripe Checkout Session with automatic tax
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      customer_email: customerEmail,
      // Enable automatic tax calculation
      automatic_tax: {
        enabled: true,
      },
      // Allow Stripe to update customer address for tax calculation
      customer_update: {
        address: 'auto',
      },
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: serviceName,
              description: `${salonName} - ${bookingDate} at ${bookingTime}${staffName ? ` with ${staffName}` : ''}`,
              metadata: {
                booking_id: bookingId,
                salon_name: salonName,
                duration: `${durationMinutes} minutes`,
              },
            },
            unit_amount: priceInCents,
            // Set tax code for general services
            tax_behavior: 'exclusive',
          },
          quantity: 1,
          // Apply general services tax code
          tax_rates: [],
          // Dynamic tax based on location
        },
      ],
      // Add tax code to line item
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: serviceName,
              description: `${salonName} - ${bookingDate} at ${bookingTime}${staffName ? ` with ${staffName}` : ''}`,
              tax_code: 'txcd_20030000', // General services tax code
            },
            unit_amount: priceInCents,
            tax_behavior: 'exclusive',
          },
          quantity: 1,
        },
      ],
      metadata: {
        booking_id: bookingId,
        salon_name: salonName,
        service_name: serviceName,
      },
      success_url: `${process.env.NEXT_PUBLIC_BASE_URL}?booking_success=true&session_id={CHECKOUT_SESSION_ID}&booking_id=${bookingId}`,
      cancel_url: `${process.env.NEXT_PUBLIC_BASE_URL}?booking_cancelled=true&booking_id=${bookingId}`,
      // Collect billing address for tax calculation
      billing_address_collection: 'required',
    });

    return NextResponse.json({
      sessionId: session.id,
      url: session.url,
    });
  } catch (error) {
    console.error('Stripe checkout error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
