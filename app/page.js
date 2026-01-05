'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { toast } from 'sonner';
import { Sparkles, Store, Settings, LogOut, User, Users, Calendar, Scissors, ShoppingBag, CheckCircle } from 'lucide-react';
import SalonSetupWizard from '@/components/SalonSetupWizard';
import ServiceManager from '@/components/ServiceManager';
import Dashboard from '@/components/Dashboard';
import TeamManager from '@/components/TeamManager';
import ScheduleManager from '@/components/ScheduleManager';
import EmployeePanel from '@/components/EmployeePanel';
import CustomerHomePage from '@/components/CustomerHomePage';
import SalonProfilePage from '@/components/SalonProfilePage';
import CustomerBookings from '@/components/CustomerBookings';

// Wrap the main content to use Suspense for useSearchParams
export default function Home() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#F5E6E8] to-white">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <Sparkles className="h-12 w-12 text-[#B76E79]" />
          <p className="text-[#2D2D2D] text-lg">Loading...</p>
        </div>
      </div>
    }>
      <HomeContent />
    </Suspense>
  );
}

function HomeContent() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [salon, setSalon] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [customerView, setCustomerView] = useState('home'); // 'home', 'salon', 'bookings'
  const [selectedSalon, setSelectedSalon] = useState(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const searchParams = useSearchParams();
  const supabase = createClient();

  useEffect(() => {
    checkUser();
    handlePaymentCallback();
  }, []);

  const handlePaymentCallback = async () => {
    const bookingSuccess = searchParams.get('booking_success');
    const bookingCancelled = searchParams.get('booking_cancelled');
    const sessionId = searchParams.get('session_id');
    const bookingId = searchParams.get('booking_id');

    if (bookingSuccess && sessionId && bookingId) {
      // Verify the payment with our backend
      try {
        const response = await fetch('/api/stripe/verify-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, bookingId }),
        });

        const data = await response.json();

        if (data.success) {
          setPaymentSuccess(true);
          toast.success('Payment successful! Your booking is confirmed.');
          // Clear URL params
          window.history.replaceState({}, '', '/');
          // Show bookings page
          setCustomerView('bookings');
        }
      } catch (error) {
        console.error('Error verifying payment:', error);
      }
    }

    if (bookingCancelled) {
      toast.error('Payment was cancelled. Your booking was not confirmed.');
      // Clear URL params
      window.history.replaceState({}, '', '/');
    }
  };

  const checkUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
      
      if (user) {
        // Fetch profile
        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();
        setProfile(profileData);

        // Fetch salon (for vendors) or assigned salon (for employees)
        if (profileData?.role === 'vendor' || profileData?.role === 'admin') {
          const { data: salonData } = await supabase
            .from('salons')
            .select('*')
            .eq('owner_id', user.id)
            .single();
          setSalon(salonData);
        } else if (profileData?.role === 'employee') {
          // For employees, find their assigned salon through staff_members
          const { data: staffData } = await supabase
            .from('staff_members')
            .select('salon_id')
            .eq('email', user.email)
            .single();
          
          if (staffData) {
            const { data: salonData } = await supabase
              .from('salons')
              .select('*')
              .eq('id', staffData.salon_id)
              .single();
            setSalon(salonData);
          }
        }
      }
    } catch (error) {
      console.error('Error checking user:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setSalon(null);
    setCustomerView('home');
    setSelectedSalon(null);
    toast.success('Signed out successfully');
  };

  const handleSalonCreated = (newSalon) => {
    setSalon(newSalon);
    setActiveTab('services');
    toast.success('Salon created successfully!');
  };

  const handleSelectSalon = (salonOrView) => {
    if (salonOrView === 'bookings') {
      setCustomerView('bookings');
    } else if (salonOrView === 'home') {
      setCustomerView('home');
      setSelectedSalon(null);
    } else {
      setSelectedSalon(salonOrView);
      setCustomerView('salon');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#F5E6E8] to-white">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <Sparkles className="h-12 w-12 text-[#B76E79]" />
          <p className="text-[#2D2D2D] text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage onAuthSuccess={checkUser} />;
  }

  // Customer View
  if (profile?.role === 'customer') {
    if (customerView === 'bookings') {
      return (
        <CustomerBookings
          userId={user.id}
          onBack={() => handleSelectSalon('home')}
        />
      );
    }
    
    if (customerView === 'salon' && selectedSalon) {
      return (
        <SalonProfilePage
          salon={selectedSalon}
          userId={user.id}
          userEmail={user.email}
          onBack={() => handleSelectSalon('home')}
        />
      );
    }

    return (
      <CustomerHomePage
        user={user}
        profile={profile}
        onSignOut={handleSignOut}
        onSelectSalon={handleSelectSalon}
      />
    );
  }

  // Employee View
  if (profile?.role === 'employee') {
    return <EmployeePanel user={user} profile={profile} onSignOut={handleSignOut} />;
  }

  // Vendor View - If vendor has no salon, show setup wizard
  if (!salon && (profile?.role === 'vendor' || !profile?.role)) {
    return <SalonSetupWizard userId={user.id} onComplete={handleSalonCreated} />;
  }

  // Vendor Dashboard
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F5E6E8] to-white">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-[#F5E6E8] sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-gradient-to-r from-[#B76E79] to-[#D4AF37] flex items-center justify-center">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-[#2D2D2D]">Stylist Hub</h1>
                <p className="text-sm text-gray-500">Vendor Dashboard</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 px-3 py-2 bg-[#F5E6E8] rounded-full">
                <User className="h-4 w-4 text-[#B76E79]" />
                <span className="text-sm text-[#2D2D2D] hidden sm:inline">{profile?.full_name || user.email}</span>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleSignOut}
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
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
          <TabsList className="bg-white border border-[#F5E6E8] p-1 flex flex-wrap gap-1">
            <TabsTrigger 
              value="dashboard" 
              className="data-[state=active]:bg-[#B76E79] data-[state=active]:text-white"
            >
              <Store className="h-4 w-4 mr-2" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger 
              value="salon" 
              className="data-[state=active]:bg-[#B76E79] data-[state=active]:text-white"
            >
              <Scissors className="h-4 w-4 mr-2" />
              Salon Profile
            </TabsTrigger>
            <TabsTrigger 
              value="services" 
              className="data-[state=active]:bg-[#B76E79] data-[state=active]:text-white"
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Services
            </TabsTrigger>
            <TabsTrigger 
              value="team" 
              className="data-[state=active]:bg-[#B76E79] data-[state=active]:text-white"
            >
              <Users className="h-4 w-4 mr-2" />
              Team
            </TabsTrigger>
            <TabsTrigger 
              value="schedule" 
              className="data-[state=active]:bg-[#B76E79] data-[state=active]:text-white"
            >
              <Calendar className="h-4 w-4 mr-2" />
              Schedule
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard">
            <Dashboard salon={salon} />
          </TabsContent>

          <TabsContent value="salon">
            <SalonSetupWizard 
              userId={user.id} 
              existingSalon={salon} 
              onComplete={(updatedSalon) => {
                setSalon(updatedSalon);
                toast.success('Salon updated successfully!');
              }} 
            />
          </TabsContent>

          <TabsContent value="services">
            <ServiceManager salonId={salon?.id} />
          </TabsContent>

          <TabsContent value="team">
            <TeamManager salonId={salon?.id} ownerId={user.id} />
          </TabsContent>

          <TabsContent value="schedule">
            <ScheduleManager salonId={salon?.id} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

function AuthPage({ onAuthSuccess }) {
  const [isSignUp, setIsSignUp] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('customer');
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isSignUp) {
        // Sign up
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              phone: phone,
            },
          },
        });

        if (error) throw error;

        if (data.user) {
          // Create profile with selected role
          const { error: profileError } = await supabase
            .from('profiles')
            .insert({
              id: data.user.id,
              full_name: fullName,
              phone: phone,
              role: role,
            });

          if (profileError) {
            console.error('Profile creation error:', profileError);
            // Profile might already exist due to trigger, try updating
            await supabase
              .from('profiles')
              .update({ full_name: fullName, phone: phone, role: role })
              .eq('id', data.user.id);
          }

          toast.success('Account created successfully!');
          onAuthSuccess();
        }
      } else {
        // Sign in
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;
        toast.success('Signed in successfully!');
        onAuthSuccess();
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#F5E6E8] via-white to-[#F5E6E8] p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-gradient-to-r from-[#B76E79] to-[#D4AF37] mb-4">
            <Sparkles className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-[#2D2D2D]">Stylist Hub</h1>
          <p className="text-gray-500 mt-2">Beauty at your fingertips</p>
        </div>

        <Card className="border-[#F5E6E8] shadow-xl shadow-[#B76E79]/10">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-2xl text-center text-[#2D2D2D]">
              {isSignUp ? 'Create Account' : 'Welcome Back'}
            </CardTitle>
            <CardDescription className="text-center">
              {isSignUp
                ? 'Join Stylist Hub today'
                : 'Sign in to your account'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAuth} className="space-y-4">
              {isSignUp && (
                <>
                  {/* Role Selection */}
                  <div className="space-y-3">
                    <Label>I am a...</Label>
                    <RadioGroup
                      value={role}
                      onValueChange={setRole}
                      className="grid grid-cols-2 gap-4"
                    >
                      <div>
                        <RadioGroupItem
                          value="customer"
                          id="customer"
                          className="peer sr-only"
                        />
                        <Label
                          htmlFor="customer"
                          className="flex flex-col items-center justify-between rounded-xl border-2 border-[#F5E6E8] bg-white p-4 hover:bg-[#F5E6E8]/50 peer-data-[state=checked]:border-[#B76E79] peer-data-[state=checked]:bg-[#F5E6E8] cursor-pointer transition-all"
                        >
                          <ShoppingBag className="h-6 w-6 text-[#B76E79] mb-2" />
                          <span className="text-sm font-medium">Customer</span>
                          <span className="text-xs text-gray-500">Book services</span>
                        </Label>
                      </div>
                      <div>
                        <RadioGroupItem
                          value="vendor"
                          id="vendor"
                          className="peer sr-only"
                        />
                        <Label
                          htmlFor="vendor"
                          className="flex flex-col items-center justify-between rounded-xl border-2 border-[#F5E6E8] bg-white p-4 hover:bg-[#F5E6E8]/50 peer-data-[state=checked]:border-[#B76E79] peer-data-[state=checked]:bg-[#F5E6E8] cursor-pointer transition-all"
                        >
                          <Store className="h-6 w-6 text-[#D4AF37] mb-2" />
                          <span className="text-sm font-medium">Vendor</span>
                          <span className="text-xs text-gray-500">Manage salon</span>
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input
                      id="fullName"
                      placeholder="Enter your full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      className="border-[#F5E6E8] focus:border-[#B76E79] focus:ring-[#B76E79]"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="Enter your phone number"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="border-[#F5E6E8] focus:border-[#B76E79] focus:ring-[#B76E79]"
                    />
                  </div>
                </>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="border-[#F5E6E8] focus:border-[#B76E79] focus:ring-[#B76E79]"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="border-[#F5E6E8] focus:border-[#B76E79] focus:ring-[#B76E79]"
                />
              </div>
              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-[#B76E79] to-[#D4AF37] hover:opacity-90 text-white"
                disabled={loading}
              >
                {loading ? 'Please wait...' : isSignUp ? 'Create Account' : 'Sign In'}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => setIsSignUp(!isSignUp)}
                className="text-[#B76E79] hover:underline text-sm"
              >
                {isSignUp
                  ? 'Already have an account? Sign in'
                  : "Don't have an account? Sign up"}
              </button>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-gray-400 mt-6">
          By continuing, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  );
}
