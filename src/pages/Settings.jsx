import React, { useState, useEffect } from 'react';
import { supabase } from '@/api/YasodhaApi';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Save, Store, DollarSign, Clock, CalendarDays } from 'lucide-react';
import { toast } from 'sonner';

const GARMENT_TYPES = ["Blouse", "Salwar Kameez", "Churidar", "Lehenga", "Saree Blouse", "Anarkali", "Kurti", "Pavadai Davani", "Pattu Pavadai", "Skirt", "Pant"];

// Default hours per garment type
const DEFAULT_GARMENT_HOURS = {
  Blouse: 3, "Salwar Kameez": 5, Churidar: 4, Lehenga: 8, "Saree Blouse": 3,
  Anarkali: 6, Kurti: 3, "Pavadai Davani": 4, "Pattu Pavadai": 5, Skirt: 2, Pant: 3, Other: 4
};

export default function Settings() {
  const queryClient = useQueryClient();

  // Get settings
  const { data: settingsList = [], isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('shop_settings')
        .select('*')
        .limit(1);
      if (error) throw error;
      return data;
    },
  });

  const settings = settingsList[0] || null;

  const [form, setForm] = useState({
    shop_name: 'Yasodha Tailoring',
    owner_name: '',
    phone: '',
    address: '',
    urgent_surcharge_percent: 25,
    express_surcharge_percent: 50,
    default_prices: {},
    // Capacity Planning fields
    num_employees: 2,
    working_hours_per_day: 8,
    garment_hours: DEFAULT_GARMENT_HOURS,
    shop_status: 'open',
    shop_message: '',
    next_open_time: '',
  });

  useEffect(() => {
    if (settings) {
      setForm({
        shop_name: settings.shop_name || 'Yasodha Tailoring',
        owner_name: settings.owner_name || '',
        phone: settings.phone || '',
        address: settings.address || '',
        urgent_surcharge_percent: settings.urgent_surcharge_percent || 25,
        express_surcharge_percent: settings.express_surcharge_percent || 50,
        default_prices: settings.default_prices || {},
        num_employees: settings.num_employees || 2,
        working_hours_per_day: settings.working_hours_per_day || 8,
        garment_hours: settings.garment_hours || DEFAULT_GARMENT_HOURS,
        shop_status: settings.shop_status || 'open',
        shop_message: settings.shop_message || '',
        next_open_time: settings.next_open_time || '',
      });
    }
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      if (settings && settings.id) {
        const { data: result, error } = await supabase
          .from('shop_settings')
          .update({ 
            shop_name: data.shop_name,
            owner_name: data.owner_name,
            phone: data.phone,
            address: data.address,
            urgent_surcharge_percent: data.urgent_surcharge_percent,
            express_surcharge_percent: data.express_surcharge_percent,
            default_prices: data.default_prices,
            num_employees: data.num_employees,
            working_hours_per_day: data.working_hours_per_day,
            garment_hours: data.garment_hours,
            shop_status: data.shop_status,
            shop_message: data.shop_message,
            next_open_time: data.next_open_time,
            updated_at: new Date().toISOString()
          })
          .eq('id', settings.id)
          .select()
          .single();
        if (error) throw error;
        return result;
      } else {
        const { data: result, error } = await supabase
          .from('shop_settings')
          .insert([{ 
            shop_name: data.shop_name,
            owner_name: data.owner_name,
            phone: data.phone,
            address: data.address,
            urgent_surcharge_percent: data.urgent_surcharge_percent,
            express_surcharge_percent: data.express_surcharge_percent,
            default_prices: data.default_prices,
            num_employees: data.num_employees,
            working_hours_per_day: data.working_hours_per_day,
            garment_hours: data.garment_hours,
            shop_status: data.shop_status,
            shop_message: data.shop_message,
            next_open_time: data.next_open_time,
            created_at: new Date().toISOString()
          }])
          .select()
          .single();
        if (error) throw error;
        return result;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      toast.success('Settings saved successfully!');
    },
    onError: (error) => {
      console.error('Save error:', error);
      toast.error('Failed to save settings: ' + error.message);
    },
  });

  const handlePriceChange = (type, value) => {
    setForm({
      ...form,
      default_prices: { ...form.default_prices, [type]: value ? Number(value) : undefined },
    });
  };

  const handleGarmentHourChange = (garment, value) => {
    setForm({
      ...form,
      garment_hours: { ...form.garment_hours, [garment]: value ? Number(value) : 4 },
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    saveMutation.mutate(form);
  };

  if (isLoading) return <div className="text-center py-12 text-muted-foreground">Loading...</div>;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-heading font-bold">Settings</h1>
        <p className="text-muted-foreground mt-1">Configure your shop details and pricing</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Shop Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Store className="w-5 h-5" /> Shop Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Shop Name</Label>
                <Input value={form.shop_name} onChange={e => setForm({...form, shop_name: e.target.value})} placeholder="Shop name" />
              </div>
              <div className="space-y-2">
                <Label>Owner Name</Label>
                <Input value={form.owner_name} onChange={e => setForm({...form, owner_name: e.target.value})} placeholder="Owner name" />
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} placeholder="Shop phone" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Address</Label>
              <Textarea value={form.address} onChange={e => setForm({...form, address: e.target.value})} placeholder="Full shop address" />
            </div>
          </CardContent>
        </Card>

        {/* Capacity & Delivery Planning */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarDays className="w-5 h-5" /> Capacity & Delivery Planning
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Number of Employees 👥</Label>
                <Input 
                  type="number" 
                  value={form.num_employees} 
                  onChange={e => setForm({...form, num_employees: Number(e.target.value)})} 
                  placeholder="e.g., 2"
                />
                <p className="text-xs text-muted-foreground">Total staff who work on orders</p>
              </div>
              <div className="space-y-2">
                <Label>Working Hours per Day ⏰</Label>
                <Input 
                  type="number" 
                  value={form.working_hours_per_day} 
                  onChange={e => setForm({...form, working_hours_per_day: Number(e.target.value)})} 
                  placeholder="e.g., 8"
                />
                <p className="text-xs text-muted-foreground">Hours each employee works per day</p>
              </div>
            </div>
            <div className="mt-4">
              <Label className="text-base font-semibold">Hours Required per Garment Type 🧵</Label>
              <p className="text-xs text-muted-foreground mb-3">How many hours each garment takes to complete</p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {GARMENT_TYPES.map(garment => (
                  <div key={garment} className="space-y-1">
                    <Label className="text-xs">{garment}</Label>
                    <Input
                      type="number"
                      step="0.5"
                      value={form.garment_hours[garment] || 4}
                      onChange={e => handleGarmentHourChange(garment, e.target.value)}
                      className="h-8"
                    />
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Shop Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="w-5 h-5" /> Shop Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Current Status</Label>
                <Select value={form.shop_status} onValueChange={v => setForm({...form, shop_status: v})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">🟢 Open - Accepting Orders</SelectItem>
                    <SelectItem value="closed">🔴 Closed - Not Accepting Orders</SelectItem>
                    <SelectItem value="holiday">🟡 Holiday / Special Hours</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Status Message</Label>
              <Input 
                value={form.shop_message || ''} 
                onChange={e => setForm({...form, shop_message: e.target.value})}
                placeholder="e.g., Closed for Diwali, reopening on Monday"
              />
            </div>
            <div className="space-y-2">
              <Label>Expected Opening Time (optional)</Label>
              <Input 
                type="datetime-local" 
                value={form.next_open_time || ''} 
                onChange={e => setForm({...form, next_open_time: e.target.value})}
              />
            </div>
          </CardContent>
        </Card>

        {/* Standard Pricing */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <DollarSign className="w-5 h-5" /> Standard Pricing (₹ per piece)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {GARMENT_TYPES.map(type => (
                <div key={type} className="space-y-1">
                  <Label className="text-xs">{type}</Label>
                  <Input
                    type="number"
                    value={form.default_prices[type] || ''}
                    onChange={e => handlePriceChange(type, e.target.value)}
                    placeholder="₹0"
                    className="h-9"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4 mt-6">
              <div className="space-y-2">
                <Label>Urgent Surcharge (%)</Label>
                <Input type="number" value={form.urgent_surcharge_percent} onChange={e => setForm({...form, urgent_surcharge_percent: Number(e.target.value)})} />
                <p className="text-xs text-muted-foreground">Extra charge for urgent orders</p>
              </div>
              <div className="space-y-2">
                <Label>Express Surcharge (%)</Label>
                <Input type="number" value={form.express_surcharge_percent} onChange={e => setForm({...form, express_surcharge_percent: Number(e.target.value)})} />
                <p className="text-xs text-muted-foreground">Extra charge for express delivery</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Button type="submit" className="w-full" disabled={saveMutation.isPending}>
          <Save className="w-4 h-4 mr-2" /> {saveMutation.isPending ? 'Saving...' : 'Save Settings'}
        </Button>
      </form>
    </div>
  );
}