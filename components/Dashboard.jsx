'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Store, MapPin, Clock, Star, Sparkles } from 'lucide-react';

export default function Dashboard({ salon }) {
  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-[#B76E79] to-[#D4AF37] rounded-2xl p-8 text-white">
        <h2 className="text-3xl font-bold mb-2">Welcome to {salon?.name || 'Your Salon'}</h2>
        <p className="opacity-90">Manage your salon, services, and grow your business</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-[#F5E6E8] hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Status</CardTitle>
            <Store className="h-4 w-4 text-[#B76E79]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#2D2D2D]">
              {salon?.is_verified ? 'Verified' : 'Pending'}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {salon?.is_verified ? 'Your salon is live' : 'Awaiting verification'}
            </p>
          </CardContent>
        </Card>

        <Card className="border-[#F5E6E8] hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Subscription</CardTitle>
            <Star className="h-4 w-4 text-[#D4AF37]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#2D2D2D] capitalize">
              {salon?.subscription_tier || 'Free'}
            </div>
            <p className="text-xs text-gray-500 mt-1">Current plan</p>
          </CardContent>
        </Card>

        <Card className="border-[#F5E6E8] hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Location</CardTitle>
            <MapPin className="h-4 w-4 text-[#B76E79]" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold text-[#2D2D2D] truncate">
              {salon?.address || 'Not set'}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {salon?.latitude && salon?.longitude
                ? `${salon.latitude.toFixed(4)}, ${salon.longitude.toFixed(4)}`
                : 'No coordinates'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Salon Info */}
      <Card className="border-[#F5E6E8]">
        <CardHeader>
          <CardTitle className="text-[#2D2D2D] flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#B76E79]" />
            Salon Information
          </CardTitle>
          <CardDescription>Your salon details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-medium text-gray-500 mb-1">Business Name</h4>
              <p className="text-[#2D2D2D] font-medium">{salon?.name || 'Not set'}</p>
            </div>
            <div>
              <h4 className="text-sm font-medium text-gray-500 mb-1">Address</h4>
              <p className="text-[#2D2D2D]">{salon?.address || 'Not set'}</p>
            </div>
            <div className="md:col-span-2">
              <h4 className="text-sm font-medium text-gray-500 mb-1">Description</h4>
              <p className="text-[#2D2D2D]">{salon?.description || 'No description provided'}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Tips */}
      <Card className="border-[#F5E6E8] bg-gradient-to-r from-[#F5E6E8]/50 to-white">
        <CardHeader>
          <CardTitle className="text-[#2D2D2D]">Quick Tips</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            <li className="flex items-start gap-3">
              <div className="h-6 w-6 rounded-full bg-[#B76E79]/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-[#B76E79] text-xs font-bold">1</span>
              </div>
              <p className="text-[#2D2D2D]">Add your services with accurate pricing to attract more customers</p>
            </li>
            <li className="flex items-start gap-3">
              <div className="h-6 w-6 rounded-full bg-[#B76E79]/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-[#B76E79] text-xs font-bold">2</span>
              </div>
              <p className="text-[#2D2D2D]">Upload high-quality images of your salon to showcase your space</p>
            </li>
            <li className="flex items-start gap-3">
              <div className="h-6 w-6 rounded-full bg-[#B76E79]/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-[#B76E79] text-xs font-bold">3</span>
              </div>
              <p className="text-[#2D2D2D]">Keep your location accurate for better visibility in search results</p>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
