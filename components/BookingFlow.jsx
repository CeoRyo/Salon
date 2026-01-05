'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Calendar } from '@/components/ui/calendar';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import {
  ArrowLeft,
  ChevronRight,
  User,
  Calendar as CalendarIcon,
  Clock,
  CheckCircle,
  Sparkles,
  DollarSign,
  MapPin,
  CreditCard,
  Shield,
  Loader2,
} from 'lucide-react';
import { format, addDays, isBefore, startOfDay, setHours, setMinutes, isAfter } from 'date-fns';
import { loadStripe } from '@stripe/stripe-js';

// Initialize Stripe
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);

export default function BookingFlow({ salon, service, staff, availability, userId, userEmail, onBack, onComplete }) {
  const [step, setStep] = useState(1);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [existingBookings, setExistingBookings] = useState([]);
  const [bookingId, setBookingId] = useState(null);
  const supabase = createClient();

  const totalSteps = 3;
  const progress = (step / totalSteps) * 100;

  useEffect(() => {
    if (selectedDate && selectedStaff !== undefined) {
      generateTimeSlots();
    }
  }, [selectedDate, selectedStaff]);

  const fetchExistingBookings = async (date) => {
    try {
      const dateStr = format(date, 'yyyy-MM-dd');
      const { data } = await supabase
        .from('bookings')
        .select('*')
        .eq('salon_id', salon.id)
        .eq('booking_date', dateStr)
        .neq('status', 'cancelled');
      return data || [];
    } catch (error) {
      console.error('Error fetching bookings:', error);
      return [];
    }
  };

  const generateTimeSlots = async () => {
    if (!selectedDate) return;

    const dayOfWeek = format(selectedDate, 'EEEE').toLowerCase();
    const dayAvailability = availability.find((a) => a.day_of_week === dayOfWeek);

    if (!dayAvailability || !dayAvailability.is_open) {
      setAvailableSlots([]);
      return;
    }

    const bookings = await fetchExistingBookings(selectedDate);
    setExistingBookings(bookings);

    const slots = [];
    const [openHour, openMin] = dayAvailability.open_time.split(':').map(Number);
    const [closeHour, closeMin] = dayAvailability.close_time.split(':').map(Number);

    let currentTime = setMinutes(setHours(selectedDate, openHour), openMin);
    const closeTime = setMinutes(setHours(selectedDate, closeHour), closeMin);
    const serviceDuration = service.duration_minutes || 60;

    while (isBefore(currentTime, closeTime)) {
      const slotEnd = new Date(currentTime.getTime() + serviceDuration * 60000);
      
      // Check if slot is in the past
      const now = new Date();
      if (isAfter(currentTime, now)) {
        // Check for conflicts with existing bookings
        const hasConflict = bookings.some((booking) => {
          if (selectedStaff && booking.staff_id !== selectedStaff.id) return false;
          const bookingStart = new Date(`${booking.booking_date}T${booking.booking_time}`);
          const bookingEnd = new Date(bookingStart.getTime() + (booking.duration_minutes || 60) * 60000);
          return (
            (currentTime >= bookingStart && currentTime < bookingEnd) ||
            (slotEnd > bookingStart && slotEnd <= bookingEnd) ||
            (currentTime <= bookingStart && slotEnd >= bookingEnd)
          );
        });

        if (!hasConflict) {
          slots.push({
            time: format(currentTime, 'HH:mm'),
            display: format(currentTime, 'h:mm a'),
          });
        }
      }

      currentTime = new Date(currentTime.getTime() + 30 * 60000); // 30 min intervals
    }

    setAvailableSlots(slots);
  };

  const isDateDisabled = (date) => {
    if (isBefore(date, startOfDay(new Date()))) return true;
    if (isAfter(date, addDays(new Date(), 30))) return true;

    const dayOfWeek = format(date, 'EEEE').toLowerCase();
    const dayAvailability = availability.find((a) => a.day_of_week === dayOfWeek);
    return !dayAvailability || !dayAvailability.is_open;
  };

  const createBookingAndCheckout = async () => {
    if (!selectedDate || !selectedTime) {
      toast.error('Please select a date and time');
      return;
    }

    setProcessingPayment(true);
    
    try {
      // First, create a pending booking in the database
      const bookingData = {
        salon_id: salon.id,
        service_id: service.id,
        customer_id: userId,
        staff_id: selectedStaff?.id || null,
        booking_date: format(selectedDate, 'yyyy-MM-dd'),
        booking_time: selectedTime,
        duration_minutes: service.duration_minutes || 60,
        service_name: service.name,
        service_price: service.price,
        staff_name: selectedStaff?.full_name || null,
        salon_name: salon.name,
        status: 'pending',
        payment_status: 'pending',
      };

      const { data: booking, error: bookingError } = await supabase
        .from('bookings')
        .insert(bookingData)
        .select()
        .single();

      if (bookingError) throw bookingError;

      setBookingId(booking.id);

      // Create Stripe Checkout Session
      const response = await fetch('/api/stripe/create-checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          bookingId: booking.id,
          serviceName: service.name,
          servicePrice: service.price,
          salonName: salon.name,
          customerEmail: userEmail,
          bookingDate: format(selectedDate, 'MMMM d, yyyy'),
          bookingTime: format(new Date(`2000-01-01T${selectedTime}`), 'h:mm a'),
          staffName: selectedStaff?.full_name || null,
          durationMinutes: service.duration_minutes || 60,
        }),
      });

      const { url, error: stripeError } = await response.json();

      if (stripeError) {
        throw new Error(stripeError);
      }

      // Redirect to Stripe Checkout
      window.location.href = url;

    } catch (error) {
      console.error('Checkout error:', error);
      toast.error('Error creating booking: ' + error.message);
      setProcessingPayment(false);
    }
  };

  const getInitials = (name) => {
    if (!name) return '?';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F5E6E8] to-white">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-[#F5E6E8] sticky top-0 z-50">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <Button
            variant="ghost"
            onClick={onBack}
            className="text-[#B76E79] hover:bg-[#F5E6E8]"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8">
        {/* Progress */}
        <div className="mb-8">
          <div className="flex justify-between mb-4">
            {['Select Stylist', 'Choose Date & Time', 'Confirm & Pay'].map((label, i) => (
              <div key={i} className="flex flex-col items-center">
                <div
                  className={`h-10 w-10 rounded-full flex items-center justify-center transition-all ${
                    step === i + 1
                      ? 'bg-gradient-to-r from-[#B76E79] to-[#D4AF37] text-white scale-110'
                      : step > i + 1
                      ? 'bg-[#B76E79] text-white'
                      : 'bg-[#F5E6E8] text-[#B76E79]'
                  }`}
                >
                  {step > i + 1 ? (
                    <CheckCircle className="h-5 w-5" />
                  ) : (
                    <span className="font-bold">{i + 1}</span>
                  )}
                </div>
                <span className={`text-xs mt-2 ${step === i + 1 ? 'text-[#B76E79] font-medium' : 'text-gray-400'}`}>
                  {label}
                </span>
              </div>
            ))}
          </div>
          <Progress value={progress} className="h-2 bg-[#F5E6E8]" />
        </div>

        {/* Service Summary */}
        <Card className="border-[#F5E6E8] mb-6">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-gradient-to-r from-[#B76E79] to-[#D4AF37] flex items-center justify-center">
                  <Sparkles className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#2D2D2D]">{service.name}</h3>
                  <p className="text-sm text-gray-500">{salon.name}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-bold text-[#D4AF37]">${service.price}</p>
                <p className="text-sm text-gray-500">{service.duration_minutes} min</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Step Content */}
        <Card className="border-[#F5E6E8]">
          <CardHeader>
            <CardTitle className="text-[#2D2D2D]">
              {step === 1 && 'Select a Stylist'}
              {step === 2 && 'Choose Date & Time'}
              {step === 3 && 'Confirm & Pay'}
            </CardTitle>
            <CardDescription>
              {step === 1 && 'Choose your preferred stylist or select "Any Available"'}
              {step === 2 && 'Pick a date and time that works for you'}
              {step === 3 && 'Review your booking and proceed to payment'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Step 1: Select Stylist */}
            {step === 1 && (
              <div className="space-y-4">
                {/* Any Available Option */}
                <div
                  onClick={() => setSelectedStaff(null)}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    selectedStaff === null
                      ? 'border-[#B76E79] bg-[#F5E6E8]'
                      : 'border-[#F5E6E8] hover:border-[#B76E79]/50'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className="h-14 w-14 rounded-full bg-gradient-to-r from-[#B76E79] to-[#D4AF37] flex items-center justify-center">
                      <User className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-[#2D2D2D]">Any Available</h4>
                      <p className="text-sm text-gray-500">First available stylist</p>
                    </div>
                    {selectedStaff === null && (
                      <CheckCircle className="h-5 w-5 text-[#B76E79] ml-auto" />
                    )}
                  </div>
                </div>

                {/* Staff List */}
                {staff.map((member) => (
                  <div
                    key={member.id}
                    onClick={() => setSelectedStaff(member)}
                    className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                      selectedStaff?.id === member.id
                        ? 'border-[#B76E79] bg-[#F5E6E8]'
                        : 'border-[#F5E6E8] hover:border-[#B76E79]/50'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <Avatar className="h-14 w-14 border-2 border-[#B76E79]">
                        <AvatarImage src={member.avatar_url} />
                        <AvatarFallback className="bg-[#B76E79] text-white">
                          {getInitials(member.full_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <h4 className="font-semibold text-[#2D2D2D]">{member.full_name}</h4>
                        {member.specialty && (
                          <p className="text-sm text-[#B76E79]">{member.specialty}</p>
                        )}
                      </div>
                      {selectedStaff?.id === member.id && (
                        <CheckCircle className="h-5 w-5 text-[#B76E79] ml-auto" />
                      )}
                    </div>
                  </div>
                ))}

                {staff.length === 0 && (
                  <p className="text-center text-gray-500 py-4">
                    No stylists available. Selecting "Any Available" will assign the first available.
                  </p>
                )}
              </div>
            )}

            {/* Step 2: Date & Time */}
            {step === 2 && (
              <div className="space-y-6">
                {/* Calendar */}
                <div className="flex justify-center">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => {
                      setSelectedDate(date);
                      setSelectedTime(null);
                    }}
                    disabled={isDateDisabled}
                    className="rounded-xl border border-[#F5E6E8]"
                  />
                </div>

                {/* Time Slots */}
                {selectedDate && (
                  <div>
                    <h4 className="font-medium text-[#2D2D2D] mb-3 flex items-center gap-2">
                      <Clock className="h-4 w-4 text-[#B76E79]" />
                      Available Times for {format(selectedDate, 'MMMM d, yyyy')}
                    </h4>
                    {availableSlots.length === 0 ? (
                      <p className="text-center text-gray-500 py-4 bg-[#F5E6E8] rounded-xl">
                        No available slots for this date
                      </p>
                    ) : (
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {availableSlots.map((slot) => (
                          <Button
                            key={slot.time}
                            variant={selectedTime === slot.time ? 'default' : 'outline'}
                            onClick={() => setSelectedTime(slot.time)}
                            className={`${
                              selectedTime === slot.time
                                ? 'bg-[#B76E79] text-white hover:bg-[#B76E79]/90'
                                : 'border-[#F5E6E8] hover:bg-[#F5E6E8] hover:border-[#B76E79]'
                            }`}
                          >
                            {slot.display}
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Step 3: Confirmation */}
            {step === 3 && (
              <div className="space-y-6">
                <div className="bg-[#F5E6E8] rounded-xl p-6 space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="h-16 w-16 rounded-full bg-gradient-to-r from-[#B76E79] to-[#D4AF37] flex items-center justify-center">
                      <Sparkles className="h-8 w-8 text-white" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-[#2D2D2D]">{service.name}</h3>
                      <p className="text-gray-500">{salon.name}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-[#B76E79]/20">
                    <div>
                      <p className="text-sm text-gray-500">Date</p>
                      <p className="font-semibold text-[#2D2D2D]">
                        {selectedDate && format(selectedDate, 'EEEE, MMMM d')}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Time</p>
                      <p className="font-semibold text-[#2D2D2D]">
                        {selectedTime && format(new Date(`2000-01-01T${selectedTime}`), 'h:mm a')}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Stylist</p>
                      <p className="font-semibold text-[#2D2D2D]">
                        {selectedStaff?.full_name || 'Any Available'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Duration</p>
                      <p className="font-semibold text-[#2D2D2D]">
                        {service.duration_minutes} minutes
                      </p>
                    </div>
                  </div>

                  <Separator className="bg-[#B76E79]/20" />

                  {/* Pricing */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-500">Service</span>
                      <span className="font-medium text-[#2D2D2D]">${service.price}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-500 flex items-center gap-1">
                        <Shield className="h-3 w-3" />
                        Tax
                      </span>
                      <span className="text-sm text-[#B76E79] italic">Calculated at checkout</span>
                    </div>
                    <Separator className="bg-[#B76E79]/20" />
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-[#2D2D2D]">Subtotal</span>
                      <span className="text-2xl font-bold text-[#D4AF37]">
                        ${service.price}
                      </span>
                    </div>
                  </div>
                </div>

                {salon.address && (
                  <div className="flex items-center gap-2 text-gray-500">
                    <MapPin className="h-4 w-4" />
                    <span>{salon.address}</span>
                  </div>
                )}

                {/* Stripe Security Badge */}
                <div className="flex items-center justify-center gap-2 text-gray-400 text-sm">
                  <CreditCard className="h-4 w-4" />
                  <span>Secure payment powered by Stripe</span>
                  <Shield className="h-4 w-4" />
                </div>
              </div>
            )}

            {/* Navigation */}
            <div className="flex justify-between pt-6 mt-6 border-t border-[#F5E6E8]">
              <Button
                variant="outline"
                onClick={() => setStep(step - 1)}
                disabled={step === 1 || processingPayment}
                className="border-[#B76E79] text-[#B76E79] hover:bg-[#F5E6E8]"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>

              {step < totalSteps ? (
                <Button
                  onClick={() => setStep(step + 1)}
                  disabled={step === 2 && (!selectedDate || !selectedTime)}
                  className="bg-gradient-to-r from-[#B76E79] to-[#D4AF37] hover:opacity-90 text-white"
                >
                  Continue
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              ) : (
                <Button
                  onClick={createBookingAndCheckout}
                  disabled={processingPayment}
                  className="bg-gradient-to-r from-[#B76E79] to-[#D4AF37] hover:opacity-90 text-white min-w-[180px]"
                >
                  {processingPayment ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <CreditCard className="h-4 w-4 mr-2" />
                      Proceed to Payment
                    </>
                  )}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
