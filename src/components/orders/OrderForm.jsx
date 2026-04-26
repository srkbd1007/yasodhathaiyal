import React, { useState, useEffect } from 'react';
import { supabase } from '@/api/YasodhaApi';
import { useQuery } from '@tanstack/react-query';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';

const GARMENT_TYPES = ["Blouse", "Salwar Kameez", "Churidar", "Lehenga", "Saree Blouse", "Anarkali", "Kurti", "Pavadai Davani", "Pattu Pavadai", "Skirt", "Pant", "Other"];
const PRIORITIES = ["Normal", "Urgent", "Express"];
const STATUSES = ["Pending", "Cutting", "Stitching", "Finishing", "Ready", "Delivered", "Cancelled"];

export default function OrderForm({ order, preselectedCustomerId, onSubmit, onCancel }) {
  // Get customers
  const { data: customers = [] } = useQuery({
    queryKey: ['customers'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    staleTime: 0,
  });

  // Get shop settings for standard prices
  const { data: settings } = useQuery({
    queryKey: ['shop-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('shop_settings')
        .select('default_prices, urgent_surcharge_percent, express_surcharge_percent')
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const [form, setForm] = useState({
    customer_id: order?.customer_id || preselectedCustomerId || '',
    customer_name: order?.customer_name || '',
    garment_type: order?.garment_type || '',
    quantity: order?.quantity || 1,
    description: order?.description || '',
    fabric_details: order?.fabric_details || '',
    unit_price: order?.unit_price || '',
    total_amount: order?.total_amount || '',
    paid_amount: order?.paid_amount || 0,
    status: order?.status || 'Pending',
    priority: order?.priority || 'Normal',
    order_date: order?.order_date || format(new Date(), 'yyyy-MM-dd'),
    due_date: order?.due_date || '',
    delivery_date: order?.delivery_date || '',
    notes: order?.notes || '',
  });

  // Auto-fill customer name when customers load and customer_id is preselected
  useEffect(() => {
    if (preselectedCustomerId && customers.length > 0 && !form.customer_name) {
      const selectedCustomer = customers.find(c => c.id === preselectedCustomerId);
      if (selectedCustomer) {
        setForm(prev => ({
          ...prev,
          customer_name: selectedCustomer.name,
          customer_id: preselectedCustomerId,
        }));
      }
    }
  }, [customers, preselectedCustomerId, form.customer_name]);

  // Auto-set unit price when garment type changes (from settings)
  useEffect(() => {
    if (settings?.default_prices && form.garment_type) {
      const standardPrice = settings.default_prices[form.garment_type];
      if (standardPrice && !form.unit_price) {
        setForm(prev => ({ ...prev, unit_price: standardPrice }));
      }
    }
  }, [form.garment_type, settings]);

  // Calculate total amount when quantity, unit price, or priority changes
  useEffect(() => {
    const quantity = Number(form.quantity) || 0;
    const unitPrice = Number(form.unit_price) || 0;
    let subtotal = quantity * unitPrice;
    
    // Apply surcharge based on priority
    if (form.priority === 'Urgent' && settings?.urgent_surcharge_percent) {
      subtotal = subtotal * (1 + settings.urgent_surcharge_percent / 100);
    } else if (form.priority === 'Express' && settings?.express_surcharge_percent) {
      subtotal = subtotal * (1 + settings.express_surcharge_percent / 100);
    }
    
    const totalAmount = Math.round(subtotal);
    setForm(prev => ({ ...prev, total_amount: totalAmount }));
  }, [form.quantity, form.unit_price, form.priority, settings]);

  const handleCustomerChange = (customerId) => {
    const customer = customers.find(c => c.id === customerId);
    setForm({ ...form, customer_id: customerId, customer_name: customer?.name || '' });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const orderData = { 
      ...form, 
      total_amount: Number(form.total_amount), 
      paid_amount: Number(form.paid_amount),
      unit_price: Number(form.unit_price),
      quantity: Number(form.quantity),
      due_date: form.due_date || null,
      delivery_date: form.delivery_date || null
    };
    console.log('=== OrderForm Submitting ===');
    console.log('Order Data:', orderData);
    onSubmit(orderData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Customer *</Label>
          <Select value={form.customer_id} onValueChange={handleCustomerChange}>
            <SelectTrigger>
              <SelectValue placeholder="Select customer" />
            </SelectTrigger>
            <SelectContent>
              {customers.map(c => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name} - {c.phone}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Garment Type *</Label>
          <Select value={form.garment_type} onValueChange={v => setForm({...form, garment_type: v})}>
            <SelectTrigger>
              <SelectValue placeholder="Select garment" />
            </SelectTrigger>
            <SelectContent>
              {GARMENT_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Order Date *</Label>
          <Input 
            type="date" 
            value={form.order_date} 
            onChange={e => setForm({...form, order_date: e.target.value})} 
            required 
          />
        </div>
        <div className="space-y-2">
          <Label>Due Date</Label>
          <Input 
            type="date" 
            value={form.due_date} 
            onChange={e => setForm({...form, due_date: e.target.value})} 
          />
        </div>
      </div>

      {/* Pricing Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-muted/30 rounded-lg">
        <div className="space-y-2">
          <Label>Quantity</Label>
          <Input 
            type="number" 
            min="1"
            value={form.quantity} 
            onChange={e => setForm({...form, quantity: e.target.value})} 
            required 
            placeholder="Number of pieces" 
          />
        </div>
        <div className="space-y-2">
          <Label>Unit Price (₹)</Label>
          <Input 
            type="number" 
            min="0"
            value={form.unit_price} 
            onChange={e => setForm({...form, unit_price: e.target.value})} 
            required 
            placeholder="Price per piece" 
          />
          <p className="text-xs text-muted-foreground">
            Standard price from settings
          </p>
        </div>
        <div className="space-y-2">
          <Label>Total Amount (₹) *</Label>
          <Input 
            type="number" 
            value={form.total_amount} 
            readOnly
            className="bg-primary/5 font-bold"
            placeholder="Auto-calculated" 
          />
          <p className="text-xs text-muted-foreground">
            {form.priority === 'Urgent' && `+${settings?.urgent_surcharge_percent || 25}% urgent charge applied`}
            {form.priority === 'Express' && `+${settings?.express_surcharge_percent || 50}% express charge applied`}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Priority</Label>
          <Select value={form.priority} onValueChange={v => setForm({...form, priority: v})}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRIORITIES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {order && (
          <div className="space-y-2">
            <Label>Status</Label>
            <Select value={form.status} onValueChange={v => setForm({...form, status: v})}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}
        {order && (
          <div className="space-y-2">
            <Label>Delivery Date</Label>
            <Input 
              type="date" 
              value={form.delivery_date} 
              onChange={e => setForm({...form, delivery_date: e.target.value})} 
            />
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label>Fabric Details</Label>
        <Input 
          value={form.fabric_details} 
          onChange={e => setForm({...form, fabric_details: e.target.value})} 
          placeholder="Fabric type, color, etc." 
        />
      </div>
      <div className="space-y-2">
        <Label>Description / Instructions</Label>
        <Textarea 
          value={form.description} 
          onChange={e => setForm({...form, description: e.target.value})} 
          placeholder="Design details, special instructions..." 
        />
      </div>
      <div className="space-y-2">
        <Label>Notes</Label>
        <Textarea 
          value={form.notes} 
          onChange={e => setForm({...form, notes: e.target.value})} 
          placeholder="Additional notes" 
        />
      </div>
      <div className="flex gap-3 justify-end">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit">{order ? 'Update Order' : 'Create Order'}</Button>
      </div>
    </form>
  );
}