'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Clock, DollarSign, Sparkles, Search } from 'lucide-react';

const serviceCategories = [
  'Hair',
  'Nails',
  'Skincare',
  'Makeup',
  'Massage',
  'Waxing',
  'Facial',
  'Body Treatment',
  'Other',
];

export default function ServiceManager({ salonId }) {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    duration_minutes: '',
    category: '',
  });
  const supabase = createClient();

  useEffect(() => {
    fetchServices();
  }, [salonId]);

  const fetchServices = async () => {
    try {
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .eq('salon_id', salonId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setServices(data || []);
    } catch (error) {
      toast.error('Error fetching services: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      price: '',
      duration_minutes: '',
      category: '',
    });
    setEditingService(null);
  };

  const openEditDialog = (service) => {
    setEditingService(service);
    setFormData({
      name: service.name,
      price: service.price.toString(),
      duration_minutes: service.duration_minutes.toString(),
      category: service.category || '',
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.price || !formData.duration_minutes) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      const serviceData = {
        salon_id: salonId,
        name: formData.name,
        price: parseFloat(formData.price),
        duration_minutes: parseInt(formData.duration_minutes),
        category: formData.category || null,
      };

      if (editingService) {
        const { error } = await supabase
          .from('services')
          .update(serviceData)
          .eq('id', editingService.id);

        if (error) throw error;
        toast.success('Service updated successfully!');
      } else {
        const { error } = await supabase
          .from('services')
          .insert(serviceData);

        if (error) throw error;
        toast.success('Service created successfully!');
      }

      setIsDialogOpen(false);
      resetForm();
      fetchServices();
    } catch (error) {
      toast.error('Error saving service: ' + error.message);
    }
  };

  const handleDelete = async (serviceId) => {
    if (!confirm('Are you sure you want to delete this service?')) return;

    try {
      const { error } = await supabase
        .from('services')
        .delete()
        .eq('id', serviceId);

      if (error) throw error;
      toast.success('Service deleted successfully!');
      fetchServices();
    } catch (error) {
      toast.error('Error deleting service: ' + error.message);
    }
  };

  const filteredServices = services.filter((service) =>
    service.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    service.category?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#2D2D2D] flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-[#B76E79]" />
            Service Manager
          </h2>
          <p className="text-gray-500">Manage your salon services and pricing</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-[#B76E79] to-[#D4AF37] hover:opacity-90 text-white">
              <Plus className="h-4 w-4 mr-2" />
              Add Service
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle className="text-[#2D2D2D]">
                {editingService ? 'Edit Service' : 'Add New Service'}
              </DialogTitle>
              <DialogDescription>
                {editingService ? 'Update the service details below' : 'Fill in the details for your new service'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="name">Service Name *</Label>
                <Input
                  id="name"
                  placeholder="e.g., Classic Manicure"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="border-[#F5E6E8] focus:border-[#B76E79] focus:ring-[#B76E79]"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="price">Price ($) *</Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="25.00"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="border-[#F5E6E8] focus:border-[#B76E79] focus:ring-[#B76E79]"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="duration">Duration (min) *</Label>
                  <Input
                    id="duration"
                    type="number"
                    min="5"
                    step="5"
                    placeholder="45"
                    value={formData.duration_minutes}
                    onChange={(e) => setFormData({ ...formData, duration_minutes: e.target.value })}
                    className="border-[#F5E6E8] focus:border-[#B76E79] focus:ring-[#B76E79]"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select 
                  value={formData.category} 
                  onValueChange={(val) => setFormData({ ...formData, category: val })}
                >
                  <SelectTrigger className="border-[#F5E6E8] focus:border-[#B76E79] focus:ring-[#B76E79]">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {serviceCategories.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
                  {editingService ? 'Update Service' : 'Add Service'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          placeholder="Search services..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 border-[#F5E6E8] focus:border-[#B76E79] focus:ring-[#B76E79]"
        />
      </div>

      {/* Services Table */}
      <Card className="border-[#F5E6E8]">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin h-8 w-8 border-2 border-[#B76E79] border-t-transparent rounded-full mx-auto" />
              <p className="text-gray-500 mt-4">Loading services...</p>
            </div>
          ) : filteredServices.length === 0 ? (
            <div className="p-8 text-center">
              <Sparkles className="h-12 w-12 text-[#B76E79]/30 mx-auto mb-4" />
              <p className="text-gray-500">
                {searchTerm ? 'No services match your search' : 'No services yet. Add your first service!'}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-[#F5E6E8]/50">
                  <TableHead className="text-[#2D2D2D]">Service Name</TableHead>
                  <TableHead className="text-[#2D2D2D]">Category</TableHead>
                  <TableHead className="text-[#2D2D2D]">Price</TableHead>
                  <TableHead className="text-[#2D2D2D]">Duration</TableHead>
                  <TableHead className="text-[#2D2D2D] text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredServices.map((service) => (
                  <TableRow key={service.id} className="hover:bg-[#F5E6E8]/30">
                    <TableCell className="font-medium text-[#2D2D2D]">
                      {service.name}
                    </TableCell>
                    <TableCell>
                      {service.category ? (
                        <span className="px-2 py-1 bg-[#F5E6E8] text-[#B76E79] rounded-full text-xs">
                          {service.category}
                        </span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="flex items-center gap-1 text-[#2D2D2D]">
                        <DollarSign className="h-3 w-3 text-[#D4AF37]" />
                        {service.price.toFixed(2)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="flex items-center gap-1 text-[#2D2D2D]">
                        <Clock className="h-3 w-3 text-[#B76E79]" />
                        {service.duration_minutes} min
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditDialog(service)}
                          className="text-[#B76E79] hover:bg-[#F5E6E8]"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(service.id)}
                          className="text-red-500 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Stats */}
      {services.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="border-[#F5E6E8]">
            <CardContent className="p-4">
              <p className="text-sm text-gray-500">Total Services</p>
              <p className="text-2xl font-bold text-[#2D2D2D]">{services.length}</p>
            </CardContent>
          </Card>
          <Card className="border-[#F5E6E8]">
            <CardContent className="p-4">
              <p className="text-sm text-gray-500">Avg. Price</p>
              <p className="text-2xl font-bold text-[#D4AF37]">
                ${(services.reduce((acc, s) => acc + s.price, 0) / services.length).toFixed(2)}
              </p>
            </CardContent>
          </Card>
          <Card className="border-[#F5E6E8]">
            <CardContent className="p-4">
              <p className="text-sm text-gray-500">Avg. Duration</p>
              <p className="text-2xl font-bold text-[#B76E79]">
                {Math.round(services.reduce((acc, s) => acc + s.duration_minutes, 0) / services.length)} min
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
