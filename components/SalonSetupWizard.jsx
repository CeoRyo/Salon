'use client';

import { useState, useEffect, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { Store, MapPin, Image, ChevronRight, ChevronLeft, Sparkles, Upload, X, Check } from 'lucide-react';
import dynamic from 'next/dynamic';

// Dynamic import for map (client-side only)
const MapPicker = dynamic(() => import('@/components/MapPicker'), {
  ssr: false,
  loading: () => (
    <div className="h-[300px] bg-[#F5E6E8] rounded-xl animate-pulse flex items-center justify-center">
      <MapPin className="h-8 w-8 text-[#B76E79]" />
    </div>
  ),
});

const categories = [
  'Hair Salon',
  'Nail Salon',
  'Spa & Wellness',
  'Barbershop',
  'Beauty Studio',
  'Med Spa',
  'Makeup Studio',
  'Skincare Clinic',
  'Other',
];

export default function SalonSetupWizard({ userId, existingSalon, onComplete }) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [formData, setFormData] = useState({
    name: existingSalon?.name || '',
    description: existingSalon?.description || '',
    category: existingSalon?.category || '',
    address: existingSalon?.address || '',
    latitude: existingSalon?.latitude || 40.7128,
    longitude: existingSalon?.longitude || -74.006,
    logo_url: existingSalon?.logo_url || '',
    gallery_urls: existingSalon?.gallery_urls || [],
  });
  const supabase = createClient();
  const fileInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  const totalSteps = 3;
  const progress = (step / totalSteps) * 100;

  const updateFormData = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleLocationSelect = (lat, lng, address) => {
    updateFormData('latitude', lat);
    updateFormData('longitude', lng);
    if (address) updateFormData('address', address);
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingLogo(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${userId}/logo-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('salon-images')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('salon-images')
        .getPublicUrl(fileName);

      updateFormData('logo_url', publicUrl);
      toast.success('Logo uploaded successfully!');
    } catch (error) {
      toast.error('Error uploading logo: ' + error.message);
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleGalleryUpload = async (e) => {
    const files = e.target.files;
    if (!files?.length) return;

    setUploadingGallery(true);
    try {
      const uploadPromises = Array.from(files).map(async (file) => {
        const fileExt = file.name.split('.').pop();
        const fileName = `${userId}/gallery-${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExt}`;

        const { error } = await supabase.storage
          .from('salon-images')
          .upload(fileName, file);

        if (error) throw error;

        const { data: { publicUrl } } = supabase.storage
          .from('salon-images')
          .getPublicUrl(fileName);

        return publicUrl;
      });

      const urls = await Promise.all(uploadPromises);
      updateFormData('gallery_urls', [...formData.gallery_urls, ...urls]);
      toast.success(`${files.length} image(s) uploaded!`);
    } catch (error) {
      toast.error('Error uploading images: ' + error.message);
    } finally {
      setUploadingGallery(false);
    }
  };

  const removeGalleryImage = (index) => {
    const newGallery = formData.gallery_urls.filter((_, i) => i !== index);
    updateFormData('gallery_urls', newGallery);
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const salonData = {
        owner_id: userId,
        name: formData.name,
        description: formData.description,
        address: formData.address,
        latitude: formData.latitude,
        longitude: formData.longitude,
        is_verified: false,
        subscription_tier: 'free',
      };

      let result;
      if (existingSalon) {
        const { data, error } = await supabase
          .from('salons')
          .update(salonData)
          .eq('id', existingSalon.id)
          .select()
          .single();
        if (error) throw error;
        result = data;
      } else {
        const { data, error } = await supabase
          .from('salons')
          .insert(salonData)
          .select()
          .single();
        if (error) throw error;
        result = data;
      }

      onComplete(result);
    } catch (error) {
      toast.error('Error saving salon: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const canProceed = () => {
    switch (step) {
      case 1:
        return formData.name.trim() !== '';
      case 2:
        return formData.address.trim() !== '';
      case 3:
        return true;
      default:
        return false;
    }
  };

  const stepIcons = [
    { icon: Store, label: 'Business Info' },
    { icon: MapPin, label: 'Location' },
    { icon: Image, label: 'Media' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F5E6E8] to-white p-4 md:p-8">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-gradient-to-r from-[#B76E79] to-[#D4AF37] mb-4">
            <Sparkles className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-[#2D2D2D]">
            {existingSalon ? 'Update Your Salon' : 'Set Up Your Salon'}
          </h1>
          <p className="text-gray-500 mt-2">Complete the steps below to get started</p>
        </div>

        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex justify-between mb-4">
            {stepIcons.map((item, index) => {
              const Icon = item.icon;
              const isActive = step === index + 1;
              const isComplete = step > index + 1;
              return (
                <div key={index} className="flex flex-col items-center">
                  <div
                    className={`h-12 w-12 rounded-full flex items-center justify-center transition-all ${
                      isActive
                        ? 'bg-gradient-to-r from-[#B76E79] to-[#D4AF37] text-white scale-110'
                        : isComplete
                        ? 'bg-[#B76E79] text-white'
                        : 'bg-[#F5E6E8] text-[#B76E79]'
                    }`}
                  >
                    {isComplete ? <Check className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                  </div>
                  <span className={`text-xs mt-2 ${isActive ? 'text-[#B76E79] font-medium' : 'text-gray-400'}`}>
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
          <Progress value={progress} className="h-2 bg-[#F5E6E8]" />
        </div>

        {/* Form Card */}
        <Card className="border-[#F5E6E8] shadow-xl shadow-[#B76E79]/10">
          <CardHeader>
            <CardTitle className="text-[#2D2D2D]">
              Step {step}: {stepIcons[step - 1].label}
            </CardTitle>
            <CardDescription>
              {step === 1 && 'Tell us about your business'}
              {step === 2 && 'Set your salon location'}
              {step === 3 && 'Upload your salon images'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Step 1: Business Info */}
            {step === 1 && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="name">Business Name *</Label>
                  <Input
                    id="name"
                    placeholder="Enter your salon name"
                    value={formData.name}
                    onChange={(e) => updateFormData('name', e.target.value)}
                    className="border-[#F5E6E8] focus:border-[#B76E79] focus:ring-[#B76E79]"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select value={formData.category} onValueChange={(val) => updateFormData('category', val)}>
                    <SelectTrigger className="border-[#F5E6E8] focus:border-[#B76E79] focus:ring-[#B76E79]">
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe your salon and services..."
                    value={formData.description}
                    onChange={(e) => updateFormData('description', e.target.value)}
                    rows={4}
                    className="border-[#F5E6E8] focus:border-[#B76E79] focus:ring-[#B76E79]"
                  />
                </div>
              </>
            )}

            {/* Step 2: Location */}
            {step === 2 && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="address">Address *</Label>
                  <Input
                    id="address"
                    placeholder="Enter your salon address"
                    value={formData.address}
                    onChange={(e) => updateFormData('address', e.target.value)}
                    className="border-[#F5E6E8] focus:border-[#B76E79] focus:ring-[#B76E79]"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Pin Location on Map</Label>
                  <p className="text-sm text-gray-500 mb-2">Click on the map to set your exact location</p>
                  <div className="h-[300px] rounded-xl overflow-hidden border border-[#F5E6E8]">
                    <MapPicker
                      lat={formData.latitude}
                      lng={formData.longitude}
                      onLocationSelect={handleLocationSelect}
                    />
                  </div>
                  <p className="text-xs text-gray-400">
                    Coordinates: {formData.latitude.toFixed(6)}, {formData.longitude.toFixed(6)}
                  </p>
                </div>
              </>
            )}

            {/* Step 3: Media */}
            {step === 3 && (
              <>
                {/* Logo Upload */}
                <div className="space-y-2">
                  <Label>Salon Logo</Label>
                  <div className="flex items-center gap-4">
                    {formData.logo_url ? (
                      <div className="relative">
                        <img
                          src={formData.logo_url}
                          alt="Salon Logo"
                          className="h-24 w-24 rounded-xl object-cover border-2 border-[#B76E79]"
                        />
                        <button
                          type="button"
                          onClick={() => updateFormData('logo_url', '')}
                          className="absolute -top-2 -right-2 h-6 w-6 bg-red-500 text-white rounded-full flex items-center justify-center"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        className="h-24 w-24 rounded-xl border-2 border-dashed border-[#B76E79] flex flex-col items-center justify-center cursor-pointer hover:bg-[#F5E6E8] transition-colors"
                      >
                        {uploadingLogo ? (
                          <div className="animate-spin h-6 w-6 border-2 border-[#B76E79] border-t-transparent rounded-full" />
                        ) : (
                          <>
                            <Upload className="h-6 w-6 text-[#B76E79]" />
                            <span className="text-xs text-[#B76E79] mt-1">Upload</span>
                          </>
                        )}
                      </div>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                    <div className="text-sm text-gray-500">
                      <p>Upload your salon logo</p>
                      <p className="text-xs">PNG, JPG up to 5MB</p>
                    </div>
                  </div>
                </div>

                {/* Gallery Upload */}
                <div className="space-y-2">
                  <Label>Gallery Images</Label>
                  <div className="grid grid-cols-3 gap-4">
                    {formData.gallery_urls.map((url, index) => (
                      <div key={index} className="relative aspect-square">
                        <img
                          src={url}
                          alt={`Gallery ${index + 1}`}
                          className="w-full h-full rounded-xl object-cover border border-[#F5E6E8]"
                        />
                        <button
                          type="button"
                          onClick={() => removeGalleryImage(index)}
                          className="absolute -top-2 -right-2 h-6 w-6 bg-red-500 text-white rounded-full flex items-center justify-center"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    <div
                      onClick={() => galleryInputRef.current?.click()}
                      className="aspect-square rounded-xl border-2 border-dashed border-[#B76E79] flex flex-col items-center justify-center cursor-pointer hover:bg-[#F5E6E8] transition-colors"
                    >
                      {uploadingGallery ? (
                        <div className="animate-spin h-6 w-6 border-2 border-[#B76E79] border-t-transparent rounded-full" />
                      ) : (
                        <>
                          <Upload className="h-6 w-6 text-[#B76E79]" />
                          <span className="text-xs text-[#B76E79] mt-1">Add Images</span>
                        </>
                      )}
                    </div>
                  </div>
                  <input
                    ref={galleryInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleGalleryUpload}
                    className="hidden"
                  />
                  <p className="text-xs text-gray-400">Upload up to 10 gallery images</p>
                </div>
              </>
            )}

            {/* Navigation Buttons */}
            <div className="flex justify-between pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep(step - 1)}
                disabled={step === 1}
                className="border-[#B76E79] text-[#B76E79] hover:bg-[#F5E6E8]"
              >
                <ChevronLeft className="h-4 w-4 mr-2" />
                Previous
              </Button>
              {step < totalSteps ? (
                <Button
                  type="button"
                  onClick={() => setStep(step + 1)}
                  disabled={!canProceed()}
                  className="bg-gradient-to-r from-[#B76E79] to-[#D4AF37] hover:opacity-90 text-white"
                >
                  Next
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={handleSubmit}
                  disabled={loading}
                  className="bg-gradient-to-r from-[#B76E79] to-[#D4AF37] hover:opacity-90 text-white"
                >
                  {loading ? 'Saving...' : existingSalon ? 'Update Salon' : 'Complete Setup'}
                  <Check className="h-4 w-4 ml-2" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
