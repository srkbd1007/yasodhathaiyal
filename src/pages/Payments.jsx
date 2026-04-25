import React, { useState } from 'react';
import { supabase } from '@/api/YasodhaApi';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, CreditCard, Banknote, Smartphone } from 'lucide-react';
import { format } from 'date-fns';

const methodIcons = {
  Cash: Banknote,
  UPI: Smartphone,
  Card: CreditCard,
};

export default function Payments() {
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('All');

  // Get payments
  const { data: payments = [], isLoading } = useQuery({
    queryKey: ['payments'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payments')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
  });

  const filtered = payments.filter(p => {
    const matchSearch = p.customer_name?.toLowerCase().includes(search.toLowerCase());
    const matchMethod = methodFilter === 'All' || p.payment_method === methodFilter;
    return matchSearch && matchMethod;
  });

  const totalAmount = filtered.reduce((sum, p) => sum + (p.amount || 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-heading font-bold">Payments</h1>
        <p className="text-muted-foreground mt-1">Track all payment transactions</p>
      </div>

      <Card>
        <CardContent className="p-6">
          <p className="text-sm text-muted-foreground">Total Collected ({filtered.length} payments)</p>
          <p className="text-3xl font-heading font-bold mt-1">₹{totalAmount.toLocaleString('en-IN')}</p>
        </CardContent>
      </Card>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search by customer..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
        </div>
        <Select value={methodFilter} onValueChange={setMethodFilter}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Methods</SelectItem>
            <SelectItem value="Cash">Cash</SelectItem>
            <SelectItem value="UPI">UPI</SelectItem>
            <SelectItem value="Card">Card</SelectItem>
            <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">No payments found</div>
      ) : (
        <div className="space-y-2">
          {filtered.map(payment => {
            const IconComp = methodIcons[payment.payment_method] || CreditCard;
            return (
              <Card key={payment.id}>
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                      <IconComp className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{payment.customer_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {payment.payment_date && format(new Date(payment.payment_date), 'dd MMM yyyy')}
                        {payment.notes && ` • ${payment.notes}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="secondary">{payment.payment_method}</Badge>
                    <span className="text-lg font-bold">₹{payment.amount?.toLocaleString('en-IN')}</span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}