'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import {
  ArrowLeft,
  MapPin,
  Clock,
  Star,
  Phone,
  Mail,
  Globe,
  Sparkles,
  DollarSign,
  ChevronRight,
  Calendar,
  CheckCircle,
} from 'lucide-react';
import BookingFlow from '@/components/BookingFlow';

export default function SalonProfilePage({ salon, userId, userEmail, onBack }) {
  const [services, setServices] = useState([]);
  const [staff, setStaff] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedService, setSelectedService] = useState(null);
  const [showBooking, setShowBooking] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    fetchSalonData();
  }, [salon.id]);

  const fetchSalonData = async () => {
    try {
      // Fetch services
      const { data: servicesData } = await supabase
        .from('services')
        .select('*')
        .eq('salon_id', salon.id)
        .order('price', { ascending: true });

      // Fetch staff
      const { data: staffData } = await supabase
        .from('staff_members')
        .select('*')
        .eq('salon_id', salon.id);

      // Fetch availability
      const { data: availData } = await supabase
        .from('availability')
        .select('*')
        .eq('salon_id', salon.id);

      setServices(servicesData || []);
      setStaff(staffData || []);
      setAvailability(availData || []);
    } catch (error) {
      console.error('Error fetching salon data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBookService = (service) => {
    setSelectedService(service);
    setShowBooking(true);
  };

  const formatTime = (time24) => {
    if (!time24) return '';
    const [hours, minutes] = time24.split(':');
    const h = parseInt(hours);
    const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
    const ampm = h < 12 ? 'AM' : 'PM';
    return `${hour12}:${minutes} ${ampm}`;
  };

  const getDaySchedule = (dayKey) => {
    const day = availability.find((a) => a.day_of_week === dayKey);
    if (!day || !day.is_open) return 'Closed';
    return `${formatTime(day.open_time)} - ${formatTime(day.close_time)}`;
  };

  const daysOfWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const getInitials = (name) => {
    if (!name) return '?';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (showBooking) {
    return (
      <BookingFlow
        salon={salon}
        service={selectedService}
        staff={staff}
        availability={availability}
        userId={userId}
        userEmail={userEmail}
        onBack={() => setShowBooking(false)}
        onComplete={() => {
          setShowBooking(false);
          toast.success('Booking confirmed!');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F5E6E8] to-white">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-[#F5E6E8] sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <Button
            variant="ghost"
            onClick={onBack}
            className="text-[#B76E79] hover:bg-[#F5E6E8]"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Search
          </Button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {/* Hero Section */}
        <div className="relative rounded-2xl overflow-hidden mb-8">
          <div className="h-64 bg-gradient-to-r from-[#B76E79] to-[#D4AF37]">
            {salon.logo_url && (
              <img
                src={salon.logo_url}
                alt={salon.name}
                className="w-full h-full object-cover opacity-80"
              />
            )}
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
            <div className="flex items-center gap-3 mb-2">
              {salon.is_verified && (
                <Badge className="bg-green-500">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Verified
                </Badge>
              )}
              <Badge variant="outline" className="border-white/50 text-white">
                {salon.subscription_tier || 'Free'}
              </Badge>
            </div>
            <h1 className="text-3xl font-bold mb-2">{salon.name}</h1>
            {salon.address && (
              <div className="flex items-center gap-2 text-white/90">
                <MapPin className="h-4 w-4" />
                <span>{salon.address}</span>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* About */}
            {salon.description && (
              <Card className="border-[#F5E6E8]">
                <CardHeader>
                  <CardTitle className="text-[#2D2D2D]">About</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600">{salon.description}</p>
                </CardContent>
              </Card>
            )}

            {/* Services */}
            <Card className="border-[#F5E6E8]">
              <CardHeader>
                <CardTitle className="text-[#2D2D2D] flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-[#B76E79]" />
                  Services
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="animate-pulse space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-20 bg-[#F5E6E8] rounded-lg" />
                    ))}
                  </div>
                ) : services.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">
                    No services listed yet
                  </p>
                ) : (
                  <div className="space-y-4">
                    {services.map((service) => (
                      <div
                        key={service.id}
                        className="flex items-center justify-between p-4 rounded-xl bg-[#F5E6E8]/50 hover:bg-[#F5E6E8] transition-colors"
                      >
                        <div className="flex-1">
                          <h4 className="font-semibold text-[#2D2D2D]">
                            {service.name}
                          </h4>
                          <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                            <span className="flex items-center gap-1">
                              <DollarSign className="h-3 w-3" />
                              {service.price}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {service.duration_minutes} min
                            </span>
                            {service.category && (
                              <Badge variant="outline" className="text-xs">
                                {service.category}
                              </Badge>
                            )}
                          </div>
                        </div>
                        <Button
                          onClick={() => handleBookService(service)}
                          className="bg-gradient-to-r from-[#B76E79] to-[#D4AF37] hover:opacity-90 text-white"
                        >
                          Book
                          <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Team */}
            {staff.length > 0 && (
              <Card className="border-[#F5E6E8]">
                <CardHeader>
                  <CardTitle className="text-[#2D2D2D]">Our Team</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {staff.map((member) => (
                      <div
                        key={member.id}
                        className="text-center p-4 rounded-xl bg-[#F5E6E8]/50"
                      >
                        <Avatar className="h-16 w-16 mx-auto mb-3 border-2 border-[#B76E79]">
                          <AvatarImage src={member.avatar_url} />
                          <AvatarFallback className="bg-[#B76E79] text-white">
                            {getInitials(member.full_name)}
                          </AvatarFallback>
                        </Avatar>
                        <h5 className="font-medium text-[#2D2D2D]">
                          {member.full_name}
                        </h5>
                        {member.specialty && (
                          <p className="text-sm text-[#B76E79]">{member.specialty}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Hours */}
            <Card className="border-[#F5E6E8]">
              <CardHeader>
                <CardTitle className="text-[#2D2D2D] flex items-center gap-2">
                  <Clock className="h-5 w-5 text-[#B76E79]" />
                  Business Hours
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {daysOfWeek.map((day, i) => {
                    const schedule = getDaySchedule(day);
                    const isOpen = schedule !== 'Closed';
                    return (
                      <div
                        key={day}
                        className="flex items-center justify-between py-2 border-b border-[#F5E6E8] last:border-0"
                      >
                        <span className="font-medium text-[#2D2D2D]">
                          {dayLabels[i]}
                        </span>
                        <span
                          className={isOpen ? 'text-gray-600' : 'text-gray-400'}
                        >
                          {schedule}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Location */}
            <Card className="border-[#F5E6E8]">
              <CardHeader>
                <CardTitle className="text-[#2D2D2D] flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-[#B76E79]" />
                  Location
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 mb-4">{salon.address || 'Address not provided'}</p>
                {salon.latitude && salon.longitude && (
                  <div className="h-40 rounded-xl bg-[#F5E6E8] flex items-center justify-center">
                    <a
                      href={`https://www.google.com/maps?q=${salon.latitude},${salon.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#B76E79] hover:underline flex items-center gap-2"
                    >
                      <MapPin className="h-4 w-4" />
                      View on Google Maps
                    </a>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Quick Book CTA */}
            {services.length > 0 && (
              <Card className="border-[#B76E79] bg-gradient-to-br from-[#B76E79] to-[#D4AF37] text-white">
                <CardContent className="p-6 text-center">
                  <Calendar className="h-10 w-10 mx-auto mb-3 opacity-90" />
                  <h4 className="font-bold text-lg mb-2">Ready to Book?</h4>
                  <p className="text-sm opacity-90 mb-4">
                    Choose a service above to start booking
                  </p>
                  <Button
                    onClick={() => handleBookService(services[0])}
                    variant="secondary"
                    className="w-full bg-white text-[#B76E79] hover:bg-white/90"
                  >
                    Book Now
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
