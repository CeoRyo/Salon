'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Calendar, Clock, User, Sparkles, LogOut, CalendarDays, CheckCircle2 } from 'lucide-react';

export default function EmployeePanel({ user, profile, onSignOut }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('today');
  const supabase = createClient();

  useEffect(() => {
    // In a real app, we'd fetch bookings assigned to this employee
    // For now, we'll show an empty state
    setLoading(false);
  }, []);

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
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-gradient-to-r from-[#B76E79] to-[#D4AF37] flex items-center justify-center">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-[#2D2D2D]">Stylist Hub</h1>
                <p className="text-sm text-gray-500">Employee Portal</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Avatar className="h-8 w-8 border-2 border-[#F5E6E8]">
                  <AvatarImage src={profile?.avatar_url} />
                  <AvatarFallback className="bg-[#F5E6E8] text-[#B76E79] text-sm">
                    {getInitials(profile?.full_name)}
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm text-[#2D2D2D] hidden sm:inline">{profile?.full_name || user?.email}</span>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={onSignOut}
                className="border-[#B76E79] text-[#B76E79] hover:bg-[#F5E6E8]"
              >
                <LogOut className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Sign Out</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Card */}
        <Card className="border-[#F5E6E8] mb-8 overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-[#B76E79] to-[#D4AF37]" />
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16 border-2 border-[#B76E79]">
                <AvatarImage src={profile?.avatar_url} />
                <AvatarFallback className="bg-[#F5E6E8] text-[#B76E79] text-xl">
                  {getInitials(profile?.full_name)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-2xl font-bold text-[#2D2D2D]">
                  Welcome, {profile?.full_name?.split(' ')[0] || 'Team Member'}!
                </h2>
                <p className="text-gray-500">Here's your schedule for today</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Bookings Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-white border border-[#F5E6E8] p-1">
            <TabsTrigger 
              value="today" 
              className="data-[state=active]:bg-[#B76E79] data-[state=active]:text-white"
            >
              <Calendar className="h-4 w-4 mr-2" />
              Today
            </TabsTrigger>
            <TabsTrigger 
              value="upcoming" 
              className="data-[state=active]:bg-[#B76E79] data-[state=active]:text-white"
            >
              <CalendarDays className="h-4 w-4 mr-2" />
              Upcoming
            </TabsTrigger>
            <TabsTrigger 
              value="completed" 
              className="data-[state=active]:bg-[#B76E79] data-[state=active]:text-white"
            >
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Completed
            </TabsTrigger>
          </TabsList>

          <TabsContent value="today">
            <BookingsList 
              bookings={[]} 
              emptyTitle="No Bookings Today"
              emptyMessage="You don't have any bookings scheduled for today. Enjoy your day!"
            />
          </TabsContent>

          <TabsContent value="upcoming">
            <BookingsList 
              bookings={[]} 
              emptyTitle="No Upcoming Bookings"
              emptyMessage="You don't have any upcoming bookings scheduled yet."
            />
          </TabsContent>

          <TabsContent value="completed">
            <BookingsList 
              bookings={[]} 
              emptyTitle="No Completed Bookings"
              emptyMessage="Completed bookings will appear here."
            />
          </TabsContent>
        </Tabs>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8">
          <Card className="border-[#F5E6E8]">
            <CardContent className="p-4 text-center">
              <Calendar className="h-8 w-8 text-[#B76E79] mx-auto mb-2" />
              <p className="text-2xl font-bold text-[#2D2D2D]">0</p>
              <p className="text-sm text-gray-500">Today's Appointments</p>
            </CardContent>
          </Card>
          <Card className="border-[#F5E6E8]">
            <CardContent className="p-4 text-center">
              <CalendarDays className="h-8 w-8 text-[#D4AF37] mx-auto mb-2" />
              <p className="text-2xl font-bold text-[#2D2D2D]">0</p>
              <p className="text-sm text-gray-500">This Week</p>
            </CardContent>
          </Card>
          <Card className="border-[#F5E6E8]">
            <CardContent className="p-4 text-center">
              <CheckCircle2 className="h-8 w-8 text-green-500 mx-auto mb-2" />
              <p className="text-2xl font-bold text-[#2D2D2D]">0</p>
              <p className="text-sm text-gray-500">Completed</p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

function BookingsList({ bookings, emptyTitle, emptyMessage }) {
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
        <Card key={booking.id} className="border-[#F5E6E8] hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-full bg-[#F5E6E8] flex items-center justify-center">
                  <User className="h-6 w-6 text-[#B76E79]" />
                </div>
                <div>
                  <h4 className="font-semibold text-[#2D2D2D]">{booking.customer_name}</h4>
                  <p className="text-sm text-gray-500">{booking.service_name}</p>
                </div>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-1 text-[#2D2D2D]">
                  <Clock className="h-4 w-4 text-[#B76E79]" />
                  <span>{booking.time}</span>
                </div>
                <p className="text-sm text-gray-500">{booking.duration} min</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
