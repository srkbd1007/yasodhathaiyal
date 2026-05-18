import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/api/YasodhaApi';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { format } from 'date-fns';

const METHODS = ["Cash", "UPI", "Card", "Bank Transfer", "Other"];

export default function PaymentDialog({ order, open, onClose }) {
  const [form, setForm] = useState({
    amount: '',
    payment_method: 'Cash',
    payment_date: format(new Date(), 'yyyy-MM-dd'),
    notes: '',
  });
  const queryClient = useQueryClient();

  const balance = order ? (order.total_amount || 0) - (order.paid_amount || 0) : 0;

  // Create payment and update order
  const createPayment = useMutation({
    mutationFn: async (data) => {
      const amount = Number(data.amount);
      const newPaidAmount = (order.paid_amount || 0) + amount;

      const paymentData = {
        order_id: order.id,
        customer_id: order.customer_id,
        customer_name: order.customer_name,
        amount: amount,
        payment_method: data.payment_method,
        payment_date: data.payment_date,
        notes: data.notes,
      };

      const { error: paymentError } = await supabase
        .from('payments')
        .insert([paymentData]);
      if (paymentError) throw paymentError;

      const { error: updateError } = await supabase
        .from('orders')
        .update({ paid_amount: newPaidAmount, updated_at: new Date() })
        .eq('id', order.id);
      if (updateError) throw updateError;

      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['payments'] });
      setForm({ amount: '', payment_method: 'Cash', payment_date: format(new Date(), 'yyyy-MM-dd'), notes: '' });
      onClose();
    },
    onError: (error) => {
      alert(`Error: ${error.message}`);
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const amount = Number(form.amount);
    if (amount <= 0) {
      alert('Please enter a valid amount');
      return;
    }
    if (amount > balance) {
      alert(`Amount cannot exceed balance of ₹${balance.toLocaleString('en-IN')}`);
      return;
    }
    createPayment.mutate(form);
  };

  if (!order) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Record Payment</DialogTitle>
        </DialogHeader>
        <div className="mb-4 p-3 bg-muted rounded-lg text-sm">
          <p><span className="text-muted-foreground">Customer:</span> {order.customer_name}</p>
          <p><span className="text-muted-foreground">Total:</span> ₹{order.total_amount?.toLocaleString('en-IN')} | 
            <span className="text-muted-foreground"> Paid:</span> ₹{order.paid_amount?.toLocaleString('en-IN')} | 
            <span className="font-semibold text-destructive"> Balance: ₹{balance.toLocaleString('en-IN')}</span>
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Amount (₹) *</Label>
              <Input 
                type="number" 
                value={form.amount} 
                onChange={e => setForm({...form, amount: e.target.value})} 
                required 
                max={balance} 
                placeholder="0" 
              />
            </div>
            <div className="space-y-2">
              <Label>Method</Label>
              <Select value={form.payment_method} onValueChange={v => setForm({...form, payment_method: v})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Payment Date</Label>
            <Input 
              type="date" 
              value={form.payment_date} 
              onChange={e => setForm({...form, payment_date: e.target.value})} 
            />
          </div>
          <div className="space-y-2">
            <Label>Notes</Label>
            <Textarea 
              value={form.notes} 
              onChange={e => setForm({...form, notes: e.target.value})} 
              placeholder="Payment notes" 
            />
          </div>
          <div className="flex gap-3 justify-end">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={createPayment.isPending}>
              {createPayment.isPending ? 'Saving...' : 'Record Payment'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}