'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Clock, Calendar, Save, RefreshCw } from 'lucide-react';

const daysOfWeek = [
  { key: 'monday', label: 'Monday' },
  { key: 'tuesday', label: 'Tuesday' },
  { key: 'wednesday', label: 'Wednesday' },
  { key: 'thursday', label: 'Thursday' },
  { key: 'friday', label: 'Friday' },
  { key: 'saturday', label: 'Saturday' },
  { key: 'sunday', label: 'Sunday' },
];

const timeSlots = [];
for (let h = 0; h < 24; h++) {
  for (let m = 0; m < 60; m += 30) {
    const hour = h.toString().padStart(2, '0');
    const minute = m.toString().padStart(2, '0');
    const time24 = `${hour}:${minute}`;
    const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
    const ampm = h < 12 ? 'AM' : 'PM';
    const label = `${hour12}:${minute} ${ampm}`;
    timeSlots.push({ value: time24, label });
  }
}

const defaultSchedule = daysOfWeek.reduce((acc, day) => {
  acc[day.key] = {
    is_open: day.key !== 'sunday',
    open_time: '09:00',
    close_time: '18:00',
  };
  return acc;
}, {});

export default function ScheduleManager({ salonId }) {
  const [schedule, setSchedule] = useState(defaultSchedule);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    fetchSchedule();
  }, [salonId]);

  const fetchSchedule = async () => {
    try {
      const { data, error } = await supabase
        .from('availability')
        .select('*')
        .eq('salon_id', salonId);

      if (error) throw error;

      if (data && data.length > 0) {
        const scheduleMap = { ...defaultSchedule };
        data.forEach((item) => {
          scheduleMap[item.day_of_week] = {
            is_open: item.is_open,
            open_time: item.open_time || '09:00',
            close_time: item.close_time || '18:00',
          };
        });
        setSchedule(scheduleMap);
      }
    } catch (error) {
      console.error('Error fetching schedule:', error);
      // Table might not exist, use defaults
    } finally {
      setLoading(false);
    }
  };

  const updateDaySchedule = (day, field, value) => {
    setSchedule((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: value,
      },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Delete existing schedule
      await supabase
        .from('availability')
        .delete()
        .eq('salon_id', salonId);

      // Insert new schedule
      const scheduleData = daysOfWeek.map((day) => ({
        salon_id: salonId,
        day_of_week: day.key,
        is_open: schedule[day.key].is_open,
        open_time: schedule[day.key].open_time,
        close_time: schedule[day.key].close_time,
      }));

      const { error } = await supabase
        .from('availability')
        .insert(scheduleData);

      if (error) throw error;
      toast.success('Schedule saved successfully!');
    } catch (error) {
      toast.error('Error saving schedule: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const applyToAll = (day) => {
    const daySchedule = schedule[day];
    const newSchedule = { ...schedule };
    daysOfWeek.forEach((d) => {
      newSchedule[d.key] = { ...daySchedule };
    });
    setSchedule(newSchedule);
    toast.success('Applied to all days');
  };

  const formatTime = (time24) => {
    const [hours, minutes] = time24.split(':');
    const h = parseInt(hours);
    const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
    const ampm = h < 12 ? 'AM' : 'PM';
    return `${hour12}:${minutes} ${ampm}`;
  };

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin h-8 w-8 border-2 border-[#B76E79] border-t-transparent rounded-full mx-auto" />
        <p className="text-gray-500 mt-4">Loading schedule...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#2D2D2D] flex items-center gap-2">
            <Calendar className="h-6 w-6 text-[#B76E79]" />
            Business Hours
          </h2>
          <p className="text-gray-500">Set your salon's operating hours for each day</p>
        </div>
        <Button 
          onClick={handleSave}
          disabled={saving}
          className="bg-gradient-to-r from-[#B76E79] to-[#D4AF37] hover:opacity-90 text-white"
        >
          {saving ? (
            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Save className="h-4 w-4 mr-2" />
          )}
          Save Schedule
        </Button>
      </div>

      {/* Schedule Cards */}
      <div className="space-y-4">
        {daysOfWeek.map((day) => (
          <Card key={day.key} className={`border-[#F5E6E8] transition-all ${
            schedule[day.key].is_open ? '' : 'opacity-60'
          }`}>
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                {/* Day Name & Toggle */}
                <div className="flex items-center justify-between sm:justify-start gap-4 sm:w-48">
                  <div className="flex items-center gap-3">
                    <div className={`h-3 w-3 rounded-full ${
                      schedule[day.key].is_open ? 'bg-green-500' : 'bg-gray-300'
                    }`} />
                    <span className="font-semibold text-[#2D2D2D]">{day.label}</span>
                  </div>
                  <Switch
                    checked={schedule[day.key].is_open}
                    onCheckedChange={(checked) => updateDaySchedule(day.key, 'is_open', checked)}
                  />
                </div>

                {/* Time Selectors */}
                {schedule[day.key].is_open ? (
                  <div className="flex flex-1 items-center gap-4 flex-wrap">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-[#B76E79]" />
                      <Select
                        value={schedule[day.key].open_time}
                        onValueChange={(val) => updateDaySchedule(day.key, 'open_time', val)}
                      >
                        <SelectTrigger className="w-32 border-[#F5E6E8]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="max-h-60">
                          {timeSlots.map((slot) => (
                            <SelectItem key={slot.value} value={slot.value}>
                              {slot.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <span className="text-gray-400">to</span>
                    <div className="flex items-center gap-2">
                      <Select
                        value={schedule[day.key].close_time}
                        onValueChange={(val) => updateDaySchedule(day.key, 'close_time', val)}
                      >
                        <SelectTrigger className="w-32 border-[#F5E6E8]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="max-h-60">
                          {timeSlots.map((slot) => (
                            <SelectItem key={slot.value} value={slot.value}>
                              {slot.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => applyToAll(day.key)}
                      className="text-[#B76E79] hover:bg-[#F5E6E8] text-xs ml-auto"
                    >
                      Apply to all
                    </Button>
                  </div>
                ) : (
                  <div className="flex-1">
                    <span className="text-gray-400 italic">Closed</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Weekly Summary */}
      <Card className="border-[#F5E6E8] bg-gradient-to-r from-[#F5E6E8]/50 to-white">
        <CardHeader>
          <CardTitle className="text-[#2D2D2D] text-lg">Weekly Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-gray-500">Open Days</p>
              <p className="text-2xl font-bold text-[#B76E79]">
                {daysOfWeek.filter((d) => schedule[d.key].is_open).length}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Closed Days</p>
              <p className="text-2xl font-bold text-gray-400">
                {daysOfWeek.filter((d) => !schedule[d.key].is_open).length}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Earliest Open</p>
              <p className="text-lg font-semibold text-[#2D2D2D]">
                {formatTime(
                  daysOfWeek
                    .filter((d) => schedule[d.key].is_open)
                    .map((d) => schedule[d.key].open_time)
                    .sort()[0] || '09:00'
                )}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Latest Close</p>
              <p className="text-lg font-semibold text-[#2D2D2D]">
                {formatTime(
                  daysOfWeek
                    .filter((d) => schedule[d.key].is_open)
                    .map((d) => schedule[d.key].close_time)
                    .sort()
                    .reverse()[0] || '18:00'
                )}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
