'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  User,
  Sparkles,
  CheckCircle,
  XCircle,
  AlertCircle,
  CalendarDays,
} from 'lucide-react';
import { format, parseISO, isPast, isToday, isFuture } from 'date-fns';

export default function CustomerBookings({ userId, onBack }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('upcoming');
  const supabase = createClient();

  useEffect(() => {
    fetchBookings();
  }, [userId]);

  const fetchBookings = async () => {
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .eq('customer_id', userId)
        .order('booking_date', { ascending: true })
        .order('booking_time', { ascending: true });

      if (error) throw error;
      setBookings(data || []);
    } catch (error) {
      console.error('Error fetching bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  const cancelBooking = async (bookingId) => {
    try {
      const { error } = await supabase
        .from('bookings')
        .update({ status: 'cancelled' })
        .eq('id', bookingId);

      if (error) throw error;
      toast.success('Booking cancelled');
      fetchBookings();
    } catch (error) {
      toast.error('Error cancelling booking: ' + error.message);
    }
  };

  const categorizeBookings = () => {
    const upcoming = [];
    const past = [];
    const cancelled = [];

    bookings.forEach((booking) => {
      if (booking.status === 'cancelled') {
        cancelled.push(booking);
      } else {
        const bookingDateTime = new Date(`${booking.booking_date}T${booking.booking_time}`);
        if (isPast(bookingDateTime) && !isToday(parseISO(booking.booking_date))) {
          past.push(booking);
        } else {
          upcoming.push(booking);
        }
      }
    });

    return { upcoming, past, cancelled };
  };

  const { upcoming, past, cancelled } = categorizeBookings();

  const getStatusBadge = (status) => {
    switch (status) {
      case 'confirmed':
        return <Badge className="bg-green-500">Confirmed</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-500">Pending</Badge>;
      case 'cancelled':
        return <Badge variant="destructive">Cancelled</Badge>;
      case 'completed':
        return <Badge className="bg-blue-500">Completed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatTime = (time) => {
    return format(new Date(`2000-01-01T${time}`), 'h:mm a');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F5E6E8] to-white">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-[#F5E6E8] sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              onClick={onBack}
              className="text-[#B76E79] hover:bg-[#F5E6E8]"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <h1 className="text-xl font-bold text-[#2D2D2D]">My Bookings</h1>
            <div className="w-20" /> {/* Spacer */}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <Card className="border-[#F5E6E8]">
            <CardContent className="p-4 text-center">
              <CalendarDays className="h-6 w-6 text-[#B76E79] mx-auto mb-2" />
              <p className="text-2xl font-bold text-[#2D2D2D]">{upcoming.length}</p>
              <p className="text-xs text-gray-500">Upcoming</p>
            </CardContent>
          </Card>
          <Card className="border-[#F5E6E8]">
            <CardContent className="p-4 text-center">
              <CheckCircle className="h-6 w-6 text-green-500 mx-auto mb-2" />
              <p className="text-2xl font-bold text-[#2D2D2D]">{past.length}</p>
              <p className="text-xs text-gray-500">Completed</p>
            </CardContent>
          </Card>
          <Card className="border-[#F5E6E8]">
            <CardContent className="p-4 text-center">
              <XCircle className="h-6 w-6 text-gray-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-[#2D2D2D]">{cancelled.length}</p>
              <p className="text-xs text-gray-500">Cancelled</p>
            </CardContent>
          </Card>
        </div>

        {/* Bookings Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-white border border-[#F5E6E8] p-1 mb-6">
            <TabsTrigger
              value="upcoming"
              className="data-[state=active]:bg-[#B76E79] data-[state=active]:text-white"
            >
              Upcoming ({upcoming.length})
            </TabsTrigger>
            <TabsTrigger
              value="past"
              className="data-[state=active]:bg-[#B76E79] data-[state=active]:text-white"
            >
              Past ({past.length})
            </TabsTrigger>
            <TabsTrigger
              value="cancelled"
              className="data-[state=active]:bg-[#B76E79] data-[state=active]:text-white"
            >
              Cancelled ({cancelled.length})
            </TabsTrigger>
          </TabsList>

          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin h-8 w-8 border-2 border-[#B76E79] border-t-transparent rounded-full mx-auto" />
              <p className="text-gray-500 mt-4">Loading bookings...</p>
            </div>
          ) : (
            <>
              <TabsContent value="upcoming">
                <BookingsList
                  bookings={upcoming}
                  emptyTitle="No Upcoming Bookings"
                  emptyMessage="You don't have any appointments scheduled. Start exploring salons!"
                  showCancel
                  onCancel={cancelBooking}
                  getStatusBadge={getStatusBadge}
                  formatTime={formatTime}
                />
              </TabsContent>

              <TabsContent value="past">
                <BookingsList
                  bookings={past}
                  emptyTitle="No Past Bookings"
                  emptyMessage="Your completed appointments will appear here."
                  getStatusBadge={getStatusBadge}
                  formatTime={formatTime}
                />
              </TabsContent>

              <TabsContent value="cancelled">
                <BookingsList
                  bookings={cancelled}
                  emptyTitle="No Cancelled Bookings"
                  emptyMessage="You haven't cancelled any appointments."
                  getStatusBadge={getStatusBadge}
                  formatTime={formatTime}
                />
              </TabsContent>
            </>
          )}
        </Tabs>
      </main>
    </div>
  );
}

function BookingsList({ bookings, emptyTitle, emptyMessage, showCancel, onCancel, getStatusBadge, formatTime }) {
  if (bookings.length === 0) {
    return (
      <Card className="border-[#F5E6E8]">
        <CardContent className="p-12 text-center">
          <Calendar className="h-16 w-16 text-[#B76E79]/30 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-[#2D2D2D] mb-2">{emptyTitle}</h3>
          <p className="text-gray-500">{emptyMessage}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {bookings.map((booking) => (
        <Card key={booking.id} className="border-[#F5E6E8] overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-[#B76E79] to-[#D4AF37]" />
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="h-14 w-14 rounded-full bg-gradient-to-r from-[#B76E79] to-[#D4AF37] flex items-center justify-center flex-shrink-0">
                  <Sparkles className="h-7 w-7 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-semibold text-[#2D2D2D]">{booking.service_name}</h4>
                    {getStatusBadge(booking.status)}
                  </div>
                  <p className="text-sm text-gray-500 mb-2">{booking.salon_name}</p>
                  <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-4 w-4 text-[#B76E79]" />
                      {format(parseISO(booking.booking_date), 'MMM d, yyyy')}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-4 w-4 text-[#B76E79]" />
                      {formatTime(booking.booking_time)}
                    </span>
                    {booking.staff_name && (
                      <span className="flex items-center gap-1">
                        <User className="h-4 w-4 text-[#B76E79]" />
                        {booking.staff_name}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-end gap-2">
                <p className="text-xl font-bold text-[#D4AF37]">${booking.service_price}</p>
                <p className="text-sm text-gray-500">{booking.duration_minutes} min</p>
                {showCancel && booking.status !== 'cancelled' && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-red-500 border-red-200 hover:bg-red-50"
                      >
                        Cancel
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Cancel Booking?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to cancel your {booking.service_name} appointment
                          on {format(parseISO(booking.booking_date), 'MMMM d')} at{' '}
                          {formatTime(booking.booking_time)}?
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Keep Booking</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => onCancel(booking.id)}
                          className="bg-red-500 hover:bg-red-600"
                        >
                          Yes, Cancel
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
