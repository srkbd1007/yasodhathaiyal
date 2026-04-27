import React, { useState, useMemo } from 'react';
import { supabase } from '@/api/YasodhaApi';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CalendarDays, ChevronLeft, ChevronRight, Clock, Users, Zap } from 'lucide-react';
import { format, addDays, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, isBefore, startOfDay, addMonths, subMonths } from 'date-fns';

const statusColors = {
  Pending: 'bg-yellow-100 text-yellow-800',
  Cutting: 'bg-blue-100 text-blue-800',
  Stitching: 'bg-purple-100 text-purple-800',
  Finishing: 'bg-orange-100 text-orange-800',
  Ready: 'bg-green-100 text-green-800',
  Delivered: 'bg-gray-100 text-gray-700',
  Cancelled: 'bg-red-100 text-red-700',
};

const DEFAULT_GARMENT_HOURS = {
  Blouse: 3, 'Salwar Kameez': 5, Churidar: 4, Lehenga: 8, 'Saree Blouse': 3,
  Anarkali: 6, Kurti: 3, 'Pavadai Davani': 4, 'Pattu Pavadai': 5, Skirt: 2, Pant: 3, Other: 4
};

export default function DeliveryCalendar() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);

  // Get orders
  const { data: orders = [] } = useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Get shop settings for capacity
  const { data: shopSettings } = useQuery({
    queryKey: ['shop-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('shop_settings')
        .select('*')
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const settings = shopSettings;
  const numEmployees = settings?.num_employees || 2;
  const workingHours = settings?.working_hours_per_day || 8;
  const garmentHours = settings?.garment_hours || DEFAULT_GARMENT_HOURS;
  const totalCapacityPerDay = numEmployees * workingHours;

  const getHoursForOrder = (order) => {
    const hrs = garmentHours[order.garment_type] || DEFAULT_GARMENT_HOURS[order.garment_type] || 4;
    return hrs * (order.quantity || 1);
  };

  // Active orders (not delivered/cancelled)
  const activeOrders = orders.filter(o => !['Delivered', 'Cancelled'].includes(o.status));
  const dueOrders = orders.filter(o => o.due_date && !['Delivered', 'Cancelled'].includes(o.status));

  // Build a map: date string -> { orders, hoursUsed }
  const ordersByDueDate = useMemo(() => {
    const map = {};
    dueOrders.forEach(order => {
      const key = order.due_date;
      if (!map[key]) map[key] = { orders: [], hoursUsed: 0 };
      map[key].orders.push(order);
      map[key].hoursUsed += getHoursForOrder(order);
    });
    return map;
  }, [dueOrders, garmentHours]);

  // Suggest next available delivery date from today
  const suggestNextAvailable = useMemo(() => {
    const today = startOfDay(new Date());
    for (let i = 0; i <= 60; i++) {
      const d = addDays(today, i);
      const key = format(d, 'yyyy-MM-dd');
      const used = ordersByDueDate[key]?.hoursUsed || 0;
      if (used < totalCapacityPerDay) return { date: d, used, available: totalCapacityPerDay - used };
    }
    return null;
  }, [ordersByDueDate, totalCapacityPerDay]);

  const days = eachDayOfInterval({ start: startOfMonth(currentMonth), end: endOfMonth(currentMonth) });
  const startPad = startOfMonth(currentMonth).getDay();

  const getCapacityColor = (hoursUsed) => {
    const pct = hoursUsed / totalCapacityPerDay;
    if (pct === 0) return 'bg-green-50 border-green-100';
    if (pct < 0.5) return 'bg-green-100 border-green-200';
    if (pct < 0.8) return 'bg-yellow-100 border-yellow-200';
    if (pct < 1) return 'bg-orange-100 border-orange-200';
    return 'bg-red-100 border-red-200';
  };

  const selectedDayData = selectedDate ? ordersByDueDate[format(selectedDate, 'yyyy-MM-dd')] : null;
  const selectedHours = selectedDayData?.hoursUsed || 0;
  const selectedCapacityPct = Math.min(100, Math.round((selectedHours / totalCapacityPerDay) * 100));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-heading font-bold flex items-center gap-2">
          <CalendarDays className="w-7 h-7 text-primary" /> Delivery Calendar
        </h1>
        <p className="text-muted-foreground mt-1">View order due dates and shop capacity at a glance</p>
      </div>

      {/* Capacity Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Users className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Employees</p>
              <p className="text-xl font-bold">{numEmployees}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
              <Clock className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Daily Capacity</p>
              <p className="text-xl font-bold">{totalCapacityPerDay} hrs</p>
            </div>
          </CardContent>
        </Card>
        {suggestNextAvailable && (
          <Card className="border-green-200 bg-green-50">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-green-200 flex items-center justify-center">
                <Zap className="w-5 h-5 text-green-700" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Next Free Slot</p>
                <p className="text-sm font-bold text-green-800">{format(suggestNextAvailable.date, 'dd MMM yyyy')}</p>
                <p className="text-xs text-green-700">{suggestNextAvailable.available} hrs available</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Calendar */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">{format(currentMonth, 'MMMM yyyy')}</CardTitle>
            <div className="flex gap-1">
              <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button size="sm" variant="outline" className="h-8 px-2 text-xs" onClick={() => setCurrentMonth(new Date())}>Today</Button>
              <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Legend */}
          <div className="flex gap-3 flex-wrap text-xs mb-3">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-100 border border-green-200 inline-block" /> Low load</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-yellow-100 border border-yellow-200 inline-block" /> Medium</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-orange-100 border border-orange-200 inline-block" /> High</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-100 border border-red-200 inline-block" /> Full</span>
          </div>

          <div className="grid grid-cols-7 gap-1">
            {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
              <div key={d} className="text-center text-xs font-medium text-muted-foreground py-1">{d}</div>
            ))}
            {Array.from({ length: startPad }).map((_, i) => <div key={`pad-${i}`} />)}
            {days.map(day => {
              const key = format(day, 'yyyy-MM-dd');
              const dayData = ordersByDueDate[key];
              const hoursUsed = dayData?.hoursUsed || 0;
              const orderCount = dayData?.orders.length || 0;
              const isSelected = selectedDate && isSameDay(day, selectedDate);
              const past = isBefore(day, startOfDay(new Date())) && !isToday(day);

              return (
                <button
                  key={key}
                  onClick={() => setSelectedDate(isSameDay(day, selectedDate) ? null : day)}
                  className={`
                    relative rounded-lg border p-1 min-h-[52px] text-left transition-all
                    ${isSelected ? 'ring-2 ring-primary border-primary' : ''}
                    ${isToday(day) ? 'ring-2 ring-primary/50' : ''}
                    ${hoursUsed > 0 ? getCapacityColor(hoursUsed) : 'bg-white border-border hover:bg-muted/30'}
                    ${past ? 'opacity-50' : 'cursor-pointer hover:shadow-sm'}
                  `}
                >
                  <span className={`text-xs font-semibold block ${isToday(day) ? 'text-primary' : 'text-foreground'}`}>
                    {format(day, 'd')}
                  </span>
                  {orderCount > 0 && (
                    <span className="text-[10px] font-bold block mt-0.5 text-foreground/80">{orderCount} order{orderCount > 1 ? 's' : ''}</span>
                  )}
                  {hoursUsed > 0 && (
                    <span className="text-[9px] block text-foreground/60">{hoursUsed}h</span>
                  )}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Selected day detail */}
      {selectedDate && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center justify-between">
              <span>Orders due on {format(selectedDate, 'dd MMMM yyyy')}</span>
              <div className="flex items-center gap-2">
                <div className="text-xs text-muted-foreground">{selectedHours}/{totalCapacityPerDay} hrs</div>
                <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${selectedCapacityPct >= 100 ? 'bg-red-500' : selectedCapacityPct >= 80 ? 'bg-orange-400' : selectedCapacityPct >= 50 ? 'bg-yellow-400' : 'bg-green-500'}`}
                    style={{ width: `${selectedCapacityPct}%` }}
                  />
                </div>
                <span className="text-xs font-semibold">{selectedCapacityPct}%</span>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!selectedDayData ? (
              <p className="text-muted-foreground text-sm py-4 text-center">No orders due on this day. This slot is free!</p>
            ) : (
              <div className="space-y-2">
                {selectedDayData.orders.map(order => (
                  <div key={order.id} className="flex items-center justify-between p-3 bg-muted/40 rounded-lg gap-2 flex-wrap">
                    <div>
                      <p className="font-semibold text-sm">{order.customer_name}</p>
                      <p className="text-xs text-muted-foreground">{order.garment_type}{order.quantity > 1 ? ` ×${order.quantity}` : ''}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="w-3 h-3" />{getHoursForOrder(order)}h
                      </span>
                      <Badge className={statusColors[order.status]}>{order.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Active orders without due date */}
      {activeOrders.filter(o => !o.due_date).length > 0 && (
        <Card className="border-orange-200 bg-orange-50/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-orange-800">⚠️ Orders without a due date ({activeOrders.filter(o => !o.due_date).length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              {activeOrders.filter(o => !o.due_date).map(o => (
                <div key={o.id} className="flex items-center justify-between text-sm">
                  <span>{o.customer_name} — {o.garment_type}</span>
                  <Badge className={statusColors[o.status]}>{o.status}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}