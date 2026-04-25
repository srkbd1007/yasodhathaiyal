import React from 'react';
import { supabase } from '@/api/YasodhaApi';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, ShoppingBag, CreditCard,  TrendingUp, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { format,  isBefore, } from 'date-fns';

const StatCard = ({ title, value, icon: Icon, color, subtitle }) => (
  <Card className="relative overflow-hidden group hover:shadow-lg transition-shadow duration-300">
    <div className={`absolute top-0 right-0 w-24 h-24 -mr-6 -mt-6 rounded-full opacity-10 ${color}`} />
    <CardContent className="p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground font-medium">{title}</p>
          <p className="text-3xl font-heading font-bold mt-1">{value}</p>
          {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
        </div>
        <div className={`p-3 rounded-xl ${color} bg-opacity-15`}>
          <Icon className="w-5 h-5 text-primary" />
        </div>
      </div>
    </CardContent>
  </Card>
);

const statusColors = {
  Pending: 'bg-yellow-100 text-yellow-800',
  Cutting: 'bg-blue-100 text-blue-800',
  Stitching: 'bg-purple-100 text-purple-800',
  Finishing: 'bg-orange-100 text-orange-800',
  Ready: 'bg-green-100 text-green-800',
  Delivered: 'bg-gray-100 text-gray-700',
  Cancelled: 'bg-red-100 text-red-700',
};

export default function Dashboard() {
  // Get customers
  const { data: customers = [] } = useQuery({
    queryKey: ['customers'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('customers')
        .select('*');
      if (error) throw error;
      return data;
    },
  });

  // Get orders
  const { data: orders = [] } = useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });

  // Get payments
  const { data: payments = [] } = useQuery({
    queryKey: ['payments'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payments')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });

  const today = new Date();
  const thisMonth = today.getMonth();
  const thisYear = today.getFullYear();

  const monthlyOrders = orders.filter(o => {
    const d = new Date(o.order_date);
    return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
  });

  const monthlyRevenue = payments
    .filter(p => {
      const d = new Date(p.payment_date);
      return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
    })
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  const pendingOrders = orders.filter(o => !['Delivered', 'Cancelled'].includes(o.status));
  const overdueOrders = pendingOrders.filter(o => o.due_date && isBefore(new Date(o.due_date), today));
  const totalPending = pendingOrders.reduce((s, o) => s + (o.total_amount || 0) - (o.paid_amount || 0), 0);

  const recentOrders = orders.slice(0, 8);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-heading font-bold">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Welcome to your tailoring shop management</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Customers" value={customers.length} icon={Users} color="bg-primary" />
        <StatCard title="Monthly Orders" value={monthlyOrders.length} icon={ShoppingBag} color="bg-accent" subtitle={`${pendingOrders.length} in progress`} />
        <StatCard title="Monthly Revenue" value={`₹${monthlyRevenue.toLocaleString('en-IN')}`} icon={TrendingUp} color="bg-primary" />
        <StatCard title="Pending Amount" value={`₹${totalPending.toLocaleString('en-IN')}`} icon={CreditCard} color="bg-accent" subtitle={`${overdueOrders.length} overdue`} />
      </div>

      {overdueOrders.length > 0 && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-4 h-4" /> Overdue Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {overdueOrders.slice(0, 5).map(order => (
                <Link key={order.id} to={`/orders?id=${order.id}`} className="flex items-center justify-between p-3 rounded-lg bg-card hover:bg-muted transition-colors">
                  <div>
                    <p className="font-medium text-sm">{order.customer_name}</p>
                    <p className="text-xs text-muted-foreground">{order.garment_type} • Due: {format(new Date(order.due_date), 'dd MMM yyyy')}</p>
                  </div>
                  <Badge className={statusColors[order.status]}>{order.status}</Badge>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Recent Orders</CardTitle>
          <Link to="/orders" className="text-sm text-primary hover:underline">View all</Link>
        </CardHeader>
        <CardContent>
          {recentOrders.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No orders yet. Create your first order!</p>
          ) : (
            <div className="space-y-2">
              {recentOrders.map(order => (
                <Link key={order.id} to={`/orders?id=${order.id}`} className="flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-sm font-bold text-primary">
                        {order.customer_name?.[0]?.toUpperCase() || '?'}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-sm">{order.customer_name}</p>
                      <p className="text-xs text-muted-foreground">{order.garment_type} • {format(new Date(order.order_date), 'dd MMM')}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold">₹{order.total_amount?.toLocaleString('en-IN')}</span>
                    <Badge className={statusColors[order.status] || 'bg-muted'}>{order.status}</Badge>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}