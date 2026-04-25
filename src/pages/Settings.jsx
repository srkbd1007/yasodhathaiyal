import React, { useState, useEffect } from 'react';
import { supabase } from '@/api/YasodhaApi';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Settings as SettingsIcon, Save, Store } from 'lucide-react';
import { toast } from 'sonner';

const GARMENT_TYPES = ["Blouse", "Salwar Kameez", "Churidar", "Lehenga", "Saree Blouse", "Anarkali", "Kurti", "Pavadai Davani", "Pattu Pavadai", "Skirt", "Pant"];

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
      });
    }
  }, [settings]);

  // Save settings
  const saveMutation = useMutation({
    mutationFn: async (data) => {
      if (settings && settings.id) {
        // Update existing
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
            updated_at: new Date().toISOString()
          })
          .eq('id', settings.id)
          .select()
          .single();
        if (error) throw error;
        return result;
      } else {
        // Create new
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

  const handleSubmit = (e) => {
    e.preventDefault();
    saveMutation.mutate(form);
  };

  if (isLoading) return <div className="text-center py-12 text-muted-foreground">Loading...</div>;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-3xl font-heading font-bold">Settings</h1>
        <p className="text-muted-foreground mt-1">Configure your shop details and pricing</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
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

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <SettingsIcon className="w-5 h-5" /> Default Pricing (₹)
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
              </div>
              <div className="space-y-2">
                <Label>Express Surcharge (%)</Label>
                <Input type="number" value={form.express_surcharge_percent} onChange={e => setForm({...form, express_surcharge_percent: Number(e.target.value)})} />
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