import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Truck } from 'lucide-react';

const COURIER_STATUSES = ['Not Shipped', 'Dispatched', 'In Transit', 'Out for Delivery', 'Delivered', 'Returned'];

// Supabase credentials
const SUPABASE_URL = 'https://sdnuujcdcxeljancolte.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNkbnV1amNkY3hlbGphbmNvbHRlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY5OTgwMzMsImV4cCI6MjA5MjU3NDAzM30.wXKucP7r9N0GQAR781B2Tux_KtXsHfKnMc66V1kbPGo';

export default function CourierDialog({ order, open, onClose }) {
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    courier_company: '',
    courier_tracking_number: '',
    courier_dispatch_date: '',
    courier_expected_date: '',
    courier_status: 'Not Shipped',
    courier_weight_kg: '',
    courier_charge: '',
    customer_address: '',
  });

  useEffect(() => {
    if (order) {
      setForm({
        courier_company: order.courier_company || '',
        courier_tracking_number: order.courier_tracking_number || '',
        courier_dispatch_date: order.courier_dispatch_date || '',
        courier_expected_date: order.courier_expected_date || '',
        courier_status: order.courier_status || 'Not Shipped',
        courier_weight_kg: order.courier_weight_kg || '',
        courier_charge: order.courier_charge || '',
        customer_address: order.customer_address || '',
      });
    }
  }, [order]);

  // Update order with courier details using direct fetch
  const mutation = useMutation({
    mutationFn: async (data) => {
      console.log('=== Courier Update ===');
      console.log('Order ID:', order.id);
      
      const updateData = {
        courier_company: data.courier_company,
        courier_tracking_number: data.courier_tracking_number,
        courier_dispatch_date: data.courier_dispatch_date || null,
        courier_expected_date: data.courier_expected_date || null,
        courier_status: data.courier_status,
        courier_weight_kg: data.courier_weight_kg ? parseFloat(data.courier_weight_kg) : null,
        courier_charge: data.courier_charge ? parseFloat(data.courier_charge) : null,
        customer_address: data.customer_address,
        updated_at: new Date().toISOString()
      };
      
      console.log('Update data:', updateData);
      
      const response = await fetch(
        `${SUPABASE_URL}/rest/v1/orders?id=eq.${order.id}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
          },
          body: JSON.stringify(updateData)
        }
      );
      
      if (!response.ok) {
        const text = await response.text();
        console.error('Response error:', text);
        throw new Error(`Update failed: ${response.status}`);
      }
      
      // Check if response has content before parsing JSON
      const text = await response.text();
      const result = text ? JSON.parse(text) : { success: true };
      console.log('Update success:', result);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      onClose();
    },
    onError: (error) => {
      console.error('Mutation error:', error);
      alert(`Error: ${error.message}`);
    },
  });

  const handleSave = () => {
    mutation.mutate({
      ...form,
      courier_weight_kg: form.courier_weight_kg ? parseFloat(form.courier_weight_kg) : null,
      courier_charge: form.courier_charge ? parseFloat(form.courier_charge) : null,
    });
  };

  if (!order) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-primary" />
            Courier Details — {order.customer_name}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Courier Company</Label>
              <Input 
                placeholder="e.g. India Post, DTDC" 
                value={form.courier_company} 
                onChange={e => setForm(f => ({ ...f, courier_company: e.target.value }))} 
              />
            </div>
            <div className="space-y-1">
              <Label>Tracking Number</Label>
              <Input 
                placeholder="Tracking ID" 
                value={form.courier_tracking_number} 
                onChange={e => setForm(f => ({ ...f, courier_tracking_number: e.target.value }))} 
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Dispatch Date</Label>
              <Input 
                type="date" 
                value={form.courier_dispatch_date} 
                onChange={e => setForm(f => ({ ...f, courier_dispatch_date: e.target.value }))} 
              />
            </div>
            <div className="space-y-1">
              <Label>Expected Delivery</Label>
              <Input 
                type="date" 
                value={form.courier_expected_date} 
                onChange={e => setForm(f => ({ ...f, courier_expected_date: e.target.value }))} 
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Weight (kg)</Label>
              <Input 
                type="number" 
                step="0.1"
                placeholder="0.5" 
                value={form.courier_weight_kg} 
                onChange={e => setForm(f => ({ ...f, courier_weight_kg: e.target.value }))} 
              />
            </div>
            <div className="space-y-1">
              <Label>Shipping Charge (₹)</Label>
              <Input 
                type="number" 
                placeholder="0" 
                value={form.courier_charge} 
                onChange={e => setForm(f => ({ ...f, courier_charge: e.target.value }))} 
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label>Courier Status</Label>
            <Select value={form.courier_status} onValueChange={v => setForm(f => ({ ...f, courier_status: v }))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {COURIER_STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label>Delivery Address</Label>
            <Textarea 
              rows={2} 
              placeholder="Customer delivery address" 
              value={form.customer_address} 
              onChange={e => setForm(f => ({ ...f, customer_address: e.target.value }))} 
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={handleSave} disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving...' : 'Save Courier Info'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}