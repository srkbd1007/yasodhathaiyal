import React, { useState } from 'react';
import { supabase } from '@/api/YasodhaApi';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Search, Trash2, MessageCircle, Truck } from 'lucide-react';
import { format } from 'date-fns';
import OrderForm from '@/components/orders/OrderForm';
import PaymentDialog from '@/components/orders/PaymentDialog';
import CourierDialog from '@/components/orders/CourierDialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

const statusColors = {
  Pending: 'bg-yellow-100 text-yellow-800',
  Cutting: 'bg-blue-100 text-blue-800',
  Stitching: 'bg-purple-100 text-purple-800',
  Finishing: 'bg-orange-100 text-orange-800',
  Ready: 'bg-green-100 text-green-800',
  Delivered: 'bg-gray-100 text-gray-700',
  Cancelled: 'bg-red-100 text-red-700',
};

const priorityColors = {
  Normal: 'bg-muted text-muted-foreground',
  Urgent: 'bg-orange-100 text-orange-800',
  Express: 'bg-red-100 text-red-800',
};

const STATUSES = ["All", "Pending", "Cutting", "Stitching", "Finishing", "Ready", "Delivered", "Cancelled"];

export default function Orders() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showForm, setShowForm] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [paymentOrder, setPaymentOrder] = useState(null);
  const [courierOrder, setCourierOrder] = useState(null);
  const queryClient = useQueryClient();

  const urlParams = new URLSearchParams(window.location.search);
  const preselectedCustomer = urlParams.get('customer') || '';

  // Get orders
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
  });

  // Create order with debug logging
  const createMutation = useMutation({
    mutationFn: async (data) => {
      console.log('=== createMutation received ===');
      console.log('Data:', JSON.stringify(data, null, 2));
      
      try {
        const { data: result, error } = await supabase
          .from('orders')
          .insert([{ ...data, created_at: new Date(), order_number: `ORD-${Date.now()}` }])
          .select()
          .single();
          
        if (error) {
          console.error('Supabase error details:', error);
          throw error;
        }
        
        console.log('Success:', result);
        return result;
      } catch (err) {
        console.error('Caught error:', err);
        throw err;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      setShowForm(false);
    },
    onError: (error) => {
      console.error('Mutation error:', error);
      alert(`Error: ${error.message}`);
    },
  });

  // Update order
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const { data: result, error } = await supabase
        .from('orders')
        .update({ ...data, updated_at: new Date() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      setShowForm(false);
      setEditingOrder(null);
    },
  });

  // Delete order
  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase
        .from('orders')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orders'] }),
  });

  const handleSubmit = (data) => {
    console.log('=== handleSubmit in Orders ===');
    console.log('Data from OrderForm:', data);
    if (editingOrder) {
      updateMutation.mutate({ id: editingOrder.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleStatusChange = (order, newStatus) => {
    const updates = { status: newStatus };
    if (newStatus === 'Delivered') updates.delivery_date = format(new Date(), 'yyyy-MM-dd');
    updateMutation.mutate({ id: order.id, data: { ...order, ...updates } });
  };

  const filtered = orders.filter(o => {
    const matchSearch = o.customer_name?.toLowerCase().includes(search.toLowerCase()) ||
      o.garment_type?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'All' || o.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold">Orders</h1>
          <p className="text-muted-foreground mt-1">{orders.length} total orders</p>
        </div>
        <Button onClick={() => { setEditingOrder(null); setShowForm(true); }}>
          <Plus className="w-4 h-4 mr-2" /> New Order
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search orders..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            {STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">No orders found</div>
      ) : (
        <div className="space-y-3">
          {filtered.map(order => {
            const balance = (order.total_amount || 0) - (order.paid_amount || 0);
            return (
              <Card key={order.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4 md:p-5">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    {/* Left side - Customer Info */}
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <span className="text-sm font-bold text-primary">
                            {order.customer_name?.[0]?.toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p className="font-semibold">{order.customer_name}</p>
                          <div className="flex flex-wrap gap-2 mt-1">
                            <Badge variant="secondary">{order.garment_type}</Badge>
                            <Badge className={priorityColors[order.priority]}>{order.priority}</Badge>
                            <span className="text-xs text-muted-foreground">
                              {format(new Date(order.order_date), 'dd MMM yyyy')}
                              {order.due_date && ` → Due: ${format(new Date(order.due_date), 'dd MMM')}`}
                            </span>
                          </div>
                          
                          {/* Quantity and Unit Price Display - NEW */}
                          {order.quantity && order.quantity > 0 && (
                            <div className="flex flex-wrap gap-3 mt-1">
                              {order.quantity > 1 && (
                                <span className="text-xs text-muted-foreground">
                                  📦 Qty: {order.quantity} pcs
                                </span>
                              )}
                              {order.unit_price && (
                                <span className="text-xs text-muted-foreground">
                                  💰 Unit: ₹{order.unit_price.toLocaleString('en-IN')}
                                </span>
                              )}
                            </div>
                          )}
                          
                          {order.fabric_details && (
                            <p className="text-xs text-muted-foreground mt-1">{order.fabric_details}</p>
                          )}
                          {order.courier_tracking_number && (
                            <p className="text-xs text-blue-600 mt-1 flex items-center gap-1">
                              <Truck className="w-3 h-3" /> {order.courier_company} — {order.courier_tracking_number}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right side - Amount and Actions */}
                    <div className="flex flex-col items-end gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-bold">₹{order.total_amount?.toLocaleString('en-IN')}</span>
                        {balance > 0 && (
                          <Badge variant="outline" className="text-destructive border-destructive/30">
                            Due: ₹{balance.toLocaleString('en-IN')}
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <Select value={order.status} onValueChange={v => handleStatusChange(order, v)}>
                          <SelectTrigger className="h-8 w-32">
                            <Badge className={statusColors[order.status]}>{order.status}</Badge>
                          </SelectTrigger>
                          <SelectContent>
                            {STATUSES.filter(s => s !== 'All').map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="flex gap-2">
                        {balance > 0 && (
                          <Button variant="outline" size="sm" onClick={() => setPaymentOrder(order)}>
                            Add Payment
                          </Button>
                        )}
                        {order.customer_phone && (
                          <a
                            href={`https://wa.me/91${order.customer_phone}?text=${encodeURIComponent(`Hi ${order.customer_name}, your ${order.garment_type} order status: ${order.status}. Amount: ₹${order.total_amount?.toLocaleString('en-IN')}`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Button variant="ghost" size="sm" className="text-green-600">
                              <MessageCircle className="w-3 h-3" />
                            </Button>
                          </a>
                        )}
                        <Button variant="ghost" size="sm" className="text-blue-600" onClick={() => setCourierOrder(order)}>
                          <Truck className="w-3 h-3" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => { setEditingOrder(order); setShowForm(true); }}>
                          Edit
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="sm" className="text-destructive">
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete order?</AlertDialogTitle>
                              <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => deleteMutation.mutate(order.id)}>
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingOrder ? 'Edit Order' : 'Create New Order'}</DialogTitle>
          </DialogHeader>
          <OrderForm
            order={editingOrder}
            preselectedCustomerId={preselectedCustomer}
            onSubmit={handleSubmit}
            onCancel={() => { setShowForm(false); setEditingOrder(null); }}
          />
        </DialogContent>
      </Dialog>

      <PaymentDialog
        order={paymentOrder}
        open={!!paymentOrder}
        onClose={() => setPaymentOrder(null)}
      />

      <CourierDialog
        order={courierOrder}
        open={!!courierOrder}
        onClose={() => setCourierOrder(null)}
      />
    </div>
  );
}