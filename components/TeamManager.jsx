'use client';

import { useState, useEffect, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Users, Upload, X, Mail, Phone, Award } from 'lucide-react';

const specialties = [
  'Hair Stylist',
  'Colorist',
  'Nail Technician',
  'Esthetician',
  'Makeup Artist',
  'Massage Therapist',
  'Barber',
  'Waxing Specialist',
  'Lash Technician',
  'Receptionist',
  'Manager',
  'Other',
];

export default function TeamManager({ salonId, ownerId }) {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    specialty: '',
    avatar_url: '',
  });
  const fileInputRef = useRef(null);
  const supabase = createClient();

  useEffect(() => {
    fetchStaff();
  }, [salonId]);

  const fetchStaff = async () => {
    try {
      const { data, error } = await supabase
        .from('staff_members')
        .select('*')
        .eq('salon_id', salonId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setStaff(data || []);
    } catch (error) {
      console.error('Error fetching staff:', error);
      // Table might not exist yet, that's okay
      setStaff([]);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      full_name: '',
      email: '',
      phone: '',
      specialty: '',
      avatar_url: '',
    });
    setEditingStaff(null);
  };

  const openEditDialog = (member) => {
    setEditingStaff(member);
    setFormData({
      full_name: member.full_name || '',
      email: member.email || '',
      phone: member.phone || '',
      specialty: member.specialty || '',
      avatar_url: member.avatar_url || '',
    });
    setIsDialogOpen(true);
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPhoto(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${salonId}/staff-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('salon-images')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('salon-images')
        .getPublicUrl(fileName);

      setFormData({ ...formData, avatar_url: publicUrl });
      toast.success('Photo uploaded!');
    } catch (error) {
      toast.error('Error uploading photo: ' + error.message);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.full_name) {
      toast.error('Please enter the staff member\'s name');
      return;
    }

    try {
      const staffData = {
        salon_id: salonId,
        full_name: formData.full_name,
        email: formData.email || null,
        phone: formData.phone || null,
        specialty: formData.specialty || null,
        avatar_url: formData.avatar_url || null,
        role: 'employee',
      };

      if (editingStaff) {
        const { error } = await supabase
          .from('staff_members')
          .update(staffData)
          .eq('id', editingStaff.id);

        if (error) throw error;
        toast.success('Staff member updated!');
      } else {
        const { error } = await supabase
          .from('staff_members')
          .insert(staffData);

        if (error) throw error;
        toast.success('Staff member added!');
      }

      setIsDialogOpen(false);
      resetForm();
      fetchStaff();
    } catch (error) {
      toast.error('Error saving staff member: ' + error.message);
    }
  };

  const handleDelete = async (staffId) => {
    if (!confirm('Are you sure you want to remove this staff member?')) return;

    try {
      const { error } = await supabase
        .from('staff_members')
        .delete()
        .eq('id', staffId);

      if (error) throw error;
      toast.success('Staff member removed!');
      fetchStaff();
    } catch (error) {
      toast.error('Error removing staff member: ' + error.message);
    }
  };

  const getInitials = (name) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#2D2D2D] flex items-center gap-2">
            <Users className="h-6 w-6 text-[#B76E79]" />
            Team Management
          </h2>
          <p className="text-gray-500">Manage your salon staff and employees</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-[#B76E79] to-[#D4AF37] hover:opacity-90 text-white">
              <Plus className="h-4 w-4 mr-2" />
              Add Staff Member
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle className="text-[#2D2D2D]">
                {editingStaff ? 'Edit Staff Member' : 'Add Staff Member'}
              </DialogTitle>
              <DialogDescription>
                {editingStaff ? 'Update the staff member details' : 'Add a new team member to your salon'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              {/* Photo Upload */}
              <div className="flex items-center gap-4">
                <div className="relative">
                  {formData.avatar_url ? (
                    <div className="relative">
                      <Avatar className="h-20 w-20 border-2 border-[#B76E79]">
                        <AvatarImage src={formData.avatar_url} />
                        <AvatarFallback className="bg-[#F5E6E8] text-[#B76E79]">
                          {formData.full_name ? getInitials(formData.full_name) : '?'}
                        </AvatarFallback>
                      </Avatar>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, avatar_url: '' })}
                        className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 text-white rounded-full flex items-center justify-center"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="h-20 w-20 rounded-full border-2 border-dashed border-[#B76E79] flex flex-col items-center justify-center cursor-pointer hover:bg-[#F5E6E8] transition-colors"
                    >
                      {uploadingPhoto ? (
                        <div className="animate-spin h-5 w-5 border-2 border-[#B76E79] border-t-transparent rounded-full" />
                      ) : (
                        <Upload className="h-5 w-5 text-[#B76E79]" />
                      )}
                    </div>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <div className="text-sm text-gray-500">
                  <p className="font-medium">Profile Photo</p>
                  <p className="text-xs">Click to upload</p>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="full_name">Full Name *</Label>
                <Input
                  id="full_name"
                  placeholder="Enter full name"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="border-[#F5E6E8] focus:border-[#B76E79] focus:ring-[#B76E79]"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="specialty">Specialty</Label>
                <Select 
                  value={formData.specialty} 
                  onValueChange={(val) => setFormData({ ...formData, specialty: val })}
                >
                  <SelectTrigger className="border-[#F5E6E8] focus:border-[#B76E79] focus:ring-[#B76E79]">
                    <SelectValue placeholder="Select specialty" />
                  </SelectTrigger>
                  <SelectContent>
                    {specialties.map((spec) => (
                      <SelectItem key={spec} value={spec}>
                        {spec}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="email@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="border-[#F5E6E8] focus:border-[#B76E79] focus:ring-[#B76E79]"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="(555) 123-4567"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="border-[#F5E6E8] focus:border-[#B76E79] focus:ring-[#B76E79]"
                  />
                </div>
              </div>

              <DialogFooter className="mt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsDialogOpen(false);
                    resetForm();
                  }}
                  className="border-[#B76E79] text-[#B76E79] hover:bg-[#F5E6E8]"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-gradient-to-r from-[#B76E79] to-[#D4AF37] hover:opacity-90 text-white"
                >
                  {editingStaff ? 'Update' : 'Add Staff'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Staff Grid */}
      {loading ? (
        <div className="p-8 text-center">
          <div className="animate-spin h-8 w-8 border-2 border-[#B76E79] border-t-transparent rounded-full mx-auto" />
          <p className="text-gray-500 mt-4">Loading team...</p>
        </div>
      ) : staff.length === 0 ? (
        <Card className="border-[#F5E6E8]">
          <CardContent className="p-12 text-center">
            <Users className="h-16 w-16 text-[#B76E79]/30 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-[#2D2D2D] mb-2">No Team Members Yet</h3>
            <p className="text-gray-500 mb-6">Add your first staff member to get started</p>
            <Button 
              onClick={() => setIsDialogOpen(true)}
              className="bg-gradient-to-r from-[#B76E79] to-[#D4AF37] hover:opacity-90 text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Staff Member
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {staff.map((member) => (
            <Card key={member.id} className="border-[#F5E6E8] hover:shadow-lg transition-shadow overflow-hidden">
              <div className="h-2 bg-gradient-to-r from-[#B76E79] to-[#D4AF37]" />
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <Avatar className="h-16 w-16 border-2 border-[#F5E6E8]">
                    <AvatarImage src={member.avatar_url} />
                    <AvatarFallback className="bg-[#F5E6E8] text-[#B76E79] text-lg">
                      {getInitials(member.full_name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-[#2D2D2D] truncate">{member.full_name}</h3>
                    {member.specialty && (
                      <span className="inline-flex items-center gap-1 text-sm text-[#B76E79]">
                        <Award className="h-3 w-3" />
                        {member.specialty}
                      </span>
                    )}
                  </div>
                </div>
                
                <div className="mt-4 space-y-2">
                  {member.email && (
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <Mail className="h-4 w-4" />
                      <span className="truncate">{member.email}</span>
                    </div>
                  )}
                  {member.phone && (
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <Phone className="h-4 w-4" />
                      <span>{member.phone}</span>
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-[#F5E6E8]">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openEditDialog(member)}
                    className="text-[#B76E79] hover:bg-[#F5E6E8]"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(member.id)}
                    className="text-red-500 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Stats */}
      {staff.length > 0 && (
        <Card className="border-[#F5E6E8] bg-gradient-to-r from-[#F5E6E8]/50 to-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Team Members</p>
                <p className="text-3xl font-bold text-[#2D2D2D]">{staff.length}</p>
              </div>
              <div className="flex -space-x-3">
                {staff.slice(0, 5).map((member, i) => (
                  <Avatar key={member.id} className="h-10 w-10 border-2 border-white">
                    <AvatarImage src={member.avatar_url} />
                    <AvatarFallback className="bg-[#B76E79] text-white text-xs">
                      {getInitials(member.full_name)}
                    </AvatarFallback>
                  </Avatar>
                ))}
                {staff.length > 5 && (
                  <div className="h-10 w-10 rounded-full bg-[#2D2D2D] border-2 border-white flex items-center justify-center">
                    <span className="text-white text-xs">+{staff.length - 5}</span>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
