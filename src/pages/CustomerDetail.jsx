import React, { useState } from 'react';
import { supabase } from '@/api/YasodhaApi';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ArrowLeft, Plus, Phone, Mail, MapPin, Ruler, ShoppingBag, Trash2, MessageCircle } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { format } from 'date-fns';
import MeasurementForm from '@/components/customers/MeasurementForm.jsx';

const statusColors = {
  Pending: 'bg-yellow-100 text-yellow-800',
  Cutting: 'bg-blue-100 text-blue-800',
  Stitching: 'bg-purple-100 text-purple-800',
  Finishing: 'bg-orange-100 text-orange-800',
  Ready: 'bg-green-100 text-green-800',
  Delivered: 'bg-gray-100 text-gray-700',
  Cancelled: 'bg-red-100 text-red-700',
};

export default function CustomerDetail() {
  const { id } = useParams();
  const [showMeasurementForm, setShowMeasurementForm] = useState(false);
  const [editingMeasurement, setEditingMeasurement] = useState(null);
  const queryClient = useQueryClient();

  // Get customer
  const { data: customer } = useQuery({
    queryKey: ['customer', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('id', id)
        .single();
      if (error) throw error;
      return data;
    },
  });

  // Get measurements
  const { data: measurements = [] } = useQuery({
    queryKey: ['measurements', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('measurements')
        .select('*')
        .eq('customer_id', id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Get orders
  const { data: orders = [] } = useQuery({
    queryKey: ['customer-orders', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('customer_id', id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Create measurement
  const createMeasurement = useMutation({
    mutationFn: async (data) => {
      const { data: result, error } = await supabase
        .from('measurements')
        .insert([{ ...data, customer_id: id, created_at: new Date() }])
        .select()
        .single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['measurements', id] });
      setShowMeasurementForm(false);
    },
  });

  // Update measurement
  const updateMeasurement = useMutation({
    mutationFn: async ({ mid, data }) => {
      const { data: result, error } = await supabase
        .from('measurements')
        .update({ ...data, updated_at: new Date() })
        .eq('id', mid)
        .select()
        .single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['measurements', id] });
      setShowMeasurementForm(false);
      setEditingMeasurement(null);
    },
  });

  // Delete measurement
  const deleteMeasurement = useMutation({
    mutationFn: async (mid) => {
      const { error } = await supabase
        .from('measurements')
        .delete()
        .eq('id', mid);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['measurements', id] }),
  });

  const handleMeasurementSubmit = (data) => {
    if (editingMeasurement) {
      updateMeasurement.mutate({ mid: editingMeasurement.id, data });
    } else {
      createMeasurement.mutate(data);
    }
  };

  if (!customer) return <div className="text-center py-12">Loading...</div>;

  const measurementFields = [
    'bust', 'waist', 'hip', 'shoulder', 'arm_length', 'arm_hole',
    'neck_round', 'front_neck_depth', 'back_neck_depth', 'blouse_length', 'skirt_length', 'inseam'
  ];

  return (
    <div className="space-y-6">
      <Link to="/customers" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Customers
      </Link>

      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
              <span className="text-2xl font-heading font-bold text-primary">
                {customer.name?.[0]?.toUpperCase()}
              </span>
            </div>
            <div>
              <h1 className="text-2xl font-heading font-bold">{customer.name}</h1>
              <div className="flex flex-wrap gap-4 mt-1 text-sm text-muted-foreground">
                <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {customer.phone}</span>
                <a href={`https://wa.me/91${customer.phone}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-green-600 hover:underline">
                  <MessageCircle className="w-3 h-3" /> WhatsApp
                </a>
                {customer.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {customer.email}</span>}
                {customer.address && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {customer.address}</span>}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Measurements */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Ruler className="w-5 h-5" /> Measurements
          </CardTitle>
          <Button size="sm" onClick={() => { setEditingMeasurement(null); setShowMeasurementForm(true); }}>
            <Plus className="w-4 h-4 mr-1" /> Add
          </Button>
        </CardHeader>
        <CardContent>
          {measurements.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No measurements recorded yet</p>
          ) : (
            <div className="space-y-4">
              {measurements.map(m => (
                <div key={m.id} className="border rounded-xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <Badge variant="secondary">{m.garment_type}</Badge>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={() => { setEditingMeasurement(m); setShowMeasurementForm(true); }}>Edit</Button>
                      <Button variant="ghost" size="sm" className="text-destructive" onClick={() => deleteMeasurement.mutate(m.id)}><Trash2 className="w-3 h-3" /></Button>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                    {measurementFields.map(f => m[f] ? (
                      <div key={f} className="text-center p-2 bg-muted rounded-lg">
                        <p className="text-xs text-muted-foreground capitalize">{f.replace(/_/g, ' ')}</p>
                        <p className="font-semibold text-sm">{m[f]}"</p>
                      </div>
                    ) : null)}
                  </div>
                  {m.custom_points?.length > 0 && (
                    <div className="mt-2">
                      <p className="text-xs font-medium text-muted-foreground mb-1">Special Points:</p>
                      <div className="flex flex-wrap gap-2">
                        {m.custom_points.map((cp, i) => (
                          <div key={i} className="text-center px-3 py-1.5 bg-primary/10 rounded-lg">
                            <p className="text-xs text-muted-foreground">{cp.label}</p>
                            {cp.value && <p className="font-semibold text-sm">{cp.value}"</p>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {m.notes && <p className="text-xs text-muted-foreground mt-2">Note: {m.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Orders */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5" /> Orders
          </CardTitle>
          <Link to={`/orders?customer=${id}`}>
            <Button size="sm"><Plus className="w-4 h-4 mr-1" /> New Order</Button>
          </Link>
        </CardHeader>
        <CardContent>
          {orders.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No orders yet</p>
          ) : (
            <div className="space-y-2">
              {orders.map(o => (
                <Link key={o.id} to={`/orders?id=${o.id}`} className="flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors">
                  <div>
                    <p className="font-medium text-sm">{o.garment_type}</p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(o.order_date), 'dd MMM yyyy')}
                      {o.due_date && ` • Due: ${format(new Date(o.due_date), 'dd MMM')}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold">₹{o.total_amount?.toLocaleString('en-IN')}</span>
                    <Badge className={statusColors[o.status]}>{o.status}</Badge>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={showMeasurementForm} onOpenChange={setShowMeasurementForm}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingMeasurement ? 'Edit Measurement' : 'Add Measurement'}</DialogTitle>
          </DialogHeader>
          <MeasurementForm
            measurement={editingMeasurement}
            customerId={id}
            onSubmit={handleMeasurementSubmit}
            onCancel={() => { setShowMeasurementForm(false); setEditingMeasurement(null); }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}