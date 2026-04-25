import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

export default function CustomerForm({ customer, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    name: customer?.name || '',
    phone: customer?.phone || '',
    email: customer?.email || '',
    address: customer?.address || '',
    notes: customer?.notes || '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Name *</Label>
          <Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} required placeholder="Customer name" />
        </div>
        <div className="space-y-2">
          <Label>Phone *</Label>
          <Input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} required placeholder="Phone number" />
        </div>
        <div className="space-y-2">
          <Label>Email</Label>
          <Input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} placeholder="Email address" />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Address</Label>
        <Textarea value={form.address} onChange={e => setForm({...form, address: e.target.value})} placeholder="Full address" />
      </div>
      <div className="space-y-2">
        <Label>Notes</Label>
        <Textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} placeholder="Any special notes" />
      </div>
      <div className="flex gap-3 justify-end">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit">{customer ? 'Update' : 'Add Customer'}</Button>
      </div>
    </form>
  );
}