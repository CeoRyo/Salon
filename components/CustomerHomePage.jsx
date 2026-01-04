'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from 'sonner';
import { Search, MapPin, Star, Clock, Sparkles, Filter, ChevronRight, Scissors, Palette, Heart, Droplets } from 'lucide-react';

const categories = [
  { id: 'hair', label: 'Hair', icon: Scissors, color: 'bg-pink-100 text-pink-600' },
  { id: 'nails', label: 'Nails', icon: Palette, color: 'bg-purple-100 text-purple-600' },
  { id: 'spa', label: 'Spa', icon: Heart, color: 'bg-green-100 text-green-600' },
  { id: 'barber', label: 'Barbers', icon: Scissors, color: 'bg-blue-100 text-blue-600' },
  { id: 'skincare', label: 'Skincare', icon: Droplets, color: 'bg-orange-100 text-orange-600' },
];

export default function CustomerHomePage({ user, profile, onSignOut, onSelectSalon }) {
  const [salons, setSalons] = useState([]);
  const [filteredSalons, setFilteredSalons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const supabase = createClient();

  useEffect(() => {
    fetchSalons();
    getUserLocation();
  }, []);

  useEffect(() => {
    filterSalons();
  }, [searchTerm, selectedCategory, salons]);

  const getUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          console.log('Location access denied');
        }
      );
    }
  };

  const fetchSalons = async () => {
    try {
      const { data, error } = await supabase
        .from('salons')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSalons(data || []);
      setFilteredSalons(data || []);
    } catch (error) {
      console.error('Error fetching salons:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterSalons = () => {
    let filtered = [...salons];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (salon) =>
          salon.name?.toLowerCase().includes(term) ||
          salon.description?.toLowerCase().includes(term) ||
          salon.address?.toLowerCase().includes(term)
      );
    }

    if (selectedCategory) {
      filtered = filtered.filter((salon) => {
        const desc = (salon.description || '').toLowerCase();
        const name = (salon.name || '').toLowerCase();
        const cat = selectedCategory.toLowerCase();
        return desc.includes(cat) || name.includes(cat);
      });
    }

    setFilteredSalons(filtered);
  };

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    if (!lat1 || !lon1 || !lat2 || !lon2) return null;
    const R = 3959; // Earth's radius in miles
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const getNearbySalons = () => {
    if (!userLocation) return filteredSalons.slice(0, 6);
    return [...filteredSalons]
      .map((salon) => ({
        ...salon,
        distance: calculateDistance(
          userLocation.lat,
          userLocation.lng,
          salon.latitude,
          salon.longitude
        ),
      }))
      .filter((s) => s.distance !== null)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 6);
  };

  const getFeaturedSalons = () => {
    return filteredSalons.filter((s) => s.is_verified).slice(0, 4);
  };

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
                <p className="text-sm text-gray-500">Find your perfect look</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                onClick={() => onSelectSalon('bookings')}
                className="text-[#B76E79] hover:bg-[#F5E6E8]"
              >
                My Bookings
              </Button>
              <Avatar className="h-8 w-8 border-2 border-[#B76E79] cursor-pointer">
                <AvatarImage src={profile?.avatar_url} />
                <AvatarFallback className="bg-[#F5E6E8] text-[#B76E79] text-sm">
                  {profile?.full_name?.[0] || user?.email?.[0]?.toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <Button
                variant="outline"
                size="sm"
                onClick={onSignOut}
                className="border-[#B76E79] text-[#B76E79] hover:bg-[#F5E6E8]"
              >
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-r from-[#B76E79] to-[#D4AF37] py-16">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-4xl font-bold text-white mb-4">
            Book Beauty Services Near You
          </h2>
          <p className="text-white/90 mb-8">
            Discover top-rated salons and book your next appointment in seconds
          </p>

          {/* Search Bar */}
          <div className="relative max-w-2xl mx-auto">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <Input
              placeholder="Search by salon name, service, or location..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-12 pr-4 py-6 text-lg rounded-full border-0 shadow-xl"
            />
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-8 border-b border-[#F5E6E8]">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center gap-4 overflow-x-auto pb-2 scrollbar-hide">
            <Button
              variant={selectedCategory === null ? 'default' : 'outline'}
              onClick={() => setSelectedCategory(null)}
              className={`flex-shrink-0 rounded-full ${
                selectedCategory === null
                  ? 'bg-[#B76E79] text-white hover:bg-[#B76E79]/90'
                  : 'border-[#F5E6E8] hover:bg-[#F5E6E8]'
              }`}
            >
              All
            </Button>
            {categories.map((cat) => {
              const Icon = cat.icon;
              return (
                <Button
                  key={cat.id}
                  variant={selectedCategory === cat.id ? 'default' : 'outline'}
                  onClick={() => setSelectedCategory(selectedCategory === cat.id ? null : cat.id)}
                  className={`flex-shrink-0 rounded-full gap-2 ${
                    selectedCategory === cat.id
                      ? 'bg-[#B76E79] text-white hover:bg-[#B76E79]/90'
                      : 'border-[#F5E6E8] hover:bg-[#F5E6E8]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {cat.label}
                </Button>
              );
            })}
          </div>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 py-8 space-y-12">
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin h-8 w-8 border-2 border-[#B76E79] border-t-transparent rounded-full mx-auto" />
            <p className="text-gray-500 mt-4">Discovering salons...</p>
          </div>
        ) : (
          <>
            {/* Featured Salons */}
            {getFeaturedSalons().length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-2xl font-bold text-[#2D2D2D]">Featured Salons</h3>
                    <p className="text-gray-500">Top-rated and verified businesses</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {getFeaturedSalons().map((salon) => (
                    <SalonCard
                      key={salon.id}
                      salon={salon}
                      onClick={() => onSelectSalon(salon)}
                      featured
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Nearby Salons */}
            <section>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-2xl font-bold text-[#2D2D2D]">
                    {userLocation ? 'Near You' : 'All Salons'}
                  </h3>
                  <p className="text-gray-500">
                    {userLocation
                      ? 'Salons closest to your location'
                      : 'Browse all available salons'}
                  </p>
                </div>
                {userLocation && (
                  <Badge variant="outline" className="border-[#B76E79] text-[#B76E79]">
                    <MapPin className="h-3 w-3 mr-1" />
                    Location enabled
                  </Badge>
                )}
              </div>
              {getNearbySalons().length === 0 ? (
                <Card className="border-[#F5E6E8]">
                  <CardContent className="p-12 text-center">
                    <Sparkles className="h-16 w-16 text-[#B76E79]/30 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-[#2D2D2D] mb-2">
                      No salons found
                    </h3>
                    <p className="text-gray-500">
                      {searchTerm || selectedCategory
                        ? 'Try adjusting your search or filters'
                        : 'Check back soon for new salons in your area'}
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {getNearbySalons().map((salon) => (
                    <SalonCard
                      key={salon.id}
                      salon={salon}
                      onClick={() => onSelectSalon(salon)}
                      showDistance={userLocation}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* All Results */}
            {filteredSalons.length > 6 && (
              <section>
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-2xl font-bold text-[#2D2D2D]">More Salons</h3>
                    <p className="text-gray-500">{filteredSalons.length} salons available</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredSalons.slice(6).map((salon) => (
                    <SalonCard
                      key={salon.id}
                      salon={salon}
                      onClick={() => onSelectSalon(salon)}
                    />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-[#2D2D2D] text-white py-8 mt-12">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Sparkles className="h-6 w-6 text-[#D4AF37]" />
            <span className="text-xl font-bold">Stylist Hub</span>
          </div>
          <p className="text-gray-400 text-sm">
            © 2025 Stylist Hub. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

function SalonCard({ salon, onClick, featured, showDistance }) {
  return (
    <Card
      className={`border-[#F5E6E8] hover:shadow-xl transition-all cursor-pointer overflow-hidden group ${
        featured ? 'ring-2 ring-[#D4AF37]' : ''
      }`}
      onClick={onClick}
    >
      {/* Image */}
      <div className="relative h-48 bg-gradient-to-br from-[#F5E6E8] to-[#B76E79]/20">
        {salon.logo_url ? (
          <img
            src={salon.logo_url}
            alt={salon.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Sparkles className="h-12 w-12 text-[#B76E79]/40" />
          </div>
        )}
        {featured && (
          <Badge className="absolute top-3 left-3 bg-[#D4AF37] text-white">
            <Star className="h-3 w-3 mr-1 fill-current" />
            Featured
          </Badge>
        )}
        {salon.is_verified && (
          <Badge className="absolute top-3 right-3 bg-green-500 text-white">
            Verified
          </Badge>
        )}
      </div>

      <CardContent className="p-4">
        <h4 className="font-semibold text-[#2D2D2D] text-lg mb-1 group-hover:text-[#B76E79] transition-colors">
          {salon.name}
        </h4>
        {salon.address && (
          <div className="flex items-center gap-1 text-sm text-gray-500 mb-2">
            <MapPin className="h-3 w-3" />
            <span className="truncate">{salon.address}</span>
          </div>
        )}
        {showDistance && salon.distance && (
          <Badge variant="outline" className="text-xs">
            {salon.distance.toFixed(1)} miles away
          </Badge>
        )}
        <p className="text-sm text-gray-500 line-clamp-2 mt-2">
          {salon.description || 'Premium beauty services'}
        </p>
        <Button
          className="w-full mt-4 bg-gradient-to-r from-[#B76E79] to-[#D4AF37] hover:opacity-90 text-white"
        >
          View & Book
          <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
      </CardContent>
    </Card>
  );
}
