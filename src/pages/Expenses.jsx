import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/api/YasodhaApi";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, TrendingDown, ShoppingBag, Store, Trash2 } from "lucide-react";
import { format } from "date-fns";

const CATEGORIES = ["Rent", "Electricity", "Materials", "Accessories", "Salary", "Equipment", "Transport", "Fabric", "Thread", "Other"];
const PAYMENT_METHODS = ["Cash", "UPI", "Card", "Bank Transfer", "Other"];

const emptyForm = {
  type: "Shop Expense",
  category: "Materials",
  description: "",
  amount: "",
  expense_date: new Date().toISOString().split("T")[0],
  order_id: "",
  order_customer_name: "",
  paid_by: "Cash",
  notes: ""
};

export default function Expenses() {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [filterType, setFilterType] = useState("all");
  const [filterMonth, setFilterMonth] = useState("");
  const queryClient = useQueryClient();

  // Get expenses
  const { data: expenses = [] } = useQuery({
    queryKey: ["expenses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .order('expense_date', { ascending: false });
      if (error) throw error;
      return data;
    }
  });

  // Get orders
  const { data: orders = [] } = useQuery({
    queryKey: ["orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    }
  });

  // Create expense
  const createMutation = useMutation({
    mutationFn: async (data) => {
      const expenseData = {
        type: data.type,
        category: data.category,
        description: data.description,
        amount: data.amount,
        expense_date: data.expense_date,
        order_id: data.order_id || null,
        order_customer_name: data.order_customer_name,
        paid_by: data.paid_by,
        notes: data.notes,
        created_at: new Date().toISOString()
      };
      
      const { data: result, error } = await supabase
        .from('expenses')
        .insert([expenseData])
        .select()
        .single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      setShowForm(false);
      setForm(emptyForm);
    }
  });

  // Delete expense
  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase
        .from('expenses')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["expenses"] })
  });

  const filtered = expenses.filter(e => {
    const typeMatch = filterType === "all" || e.type === filterType;
    const monthMatch = !filterMonth || (e.expense_date && e.expense_date.startsWith(filterMonth));
    return typeMatch && monthMatch;
  });

  const totalShop = filtered.filter(e => e.type === "Shop Expense").reduce((s, e) => s + (e.amount || 0), 0);
  const totalOrder = filtered.filter(e => e.type === "Order Expense").reduce((s, e) => s + (e.amount || 0), 0);
  const totalAll = totalShop + totalOrder;

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = { ...form, amount: parseFloat(form.amount) };
    if (form.type === "Order Expense" && form.order_id) {
      const order = orders.find(o => o.id === form.order_id);
      if (order) data.order_customer_name = order.customer_name;
    }
    createMutation.mutate(data);
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <TrendingDown className="w-6 h-6 text-primary" /> Expense Tracker
        </h1>
        <Button onClick={() => setShowForm(true)}>
          <Plus className="w-4 h-4 mr-1" /> Add Expense
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
              <TrendingDown className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Expenses</p>
              <p className="text-xl font-bold text-red-600">₹{totalAll.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
              <Store className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Shop Expenses</p>
              <p className="text-xl font-bold text-orange-600">₹{totalShop.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
              <ShoppingBag className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Order Expenses</p>
              <p className="text-xl font-bold text-purple-600">₹{totalOrder.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="Shop Expense">Shop Expense</SelectItem>
            <SelectItem value="Order Expense">Order Expense</SelectItem>
          </SelectContent>
        </Select>
        <Input
          type="month"
          value={filterMonth}
          onChange={e => setFilterMonth(e.target.value)}
          className="w-44"
          placeholder="Filter by month"
        />
        {filterMonth && <Button variant="ghost" size="sm" onClick={() => setFilterMonth("")}>Clear</Button>}
      </div>

      {/* Expense List */}
      <div className="space-y-2">
        {filtered.length === 0 && <p className="text-center text-muted-foreground py-10">No expenses found.</p>}
        {filtered.map(exp => (
          <Card key={exp.id}>
            <CardContent className="p-4 flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant={exp.type === "Shop Expense" ? "secondary" : "outline"} className="text-xs">
                    {exp.type === "Shop Expense" ? <Store className="w-3 h-3 mr-1" /> : <ShoppingBag className="w-3 h-3 mr-1" />}
                    {exp.type}
                  </Badge>
                  <Badge variant="outline" className="text-xs">{exp.category}</Badge>
                  {exp.order_customer_name && <span className="text-xs text-muted-foreground">— {exp.order_customer_name}</span>}
                </div>
                <p className="text-sm font-medium mt-1">{exp.description || exp.category}</p>
                <p className="text-xs text-muted-foreground">{exp.expense_date ? format(new Date(exp.expense_date), "dd MMM yyyy") : ""} · {exp.paid_by}</p>
              </div>
              <div className="flex items-center gap-3">
                <p className="text-lg font-bold text-red-600">₹{(exp.amount || 0).toLocaleString()}</p>
                <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={() => deleteMutation.mutate(exp.id)}>
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Add Expense Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Expense</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Type</Label>
                <Select value={form.type} onValueChange={v => setForm({ ...form, type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Shop Expense">Shop Expense</SelectItem>
                    <SelectItem value="Order Expense">Order Expense</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Category</Label>
                <Select value={form.category} onValueChange={v => setForm({ ...form, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {form.type === "Order Expense" && (
              <div className="space-y-1">
                <Label>Linked Order</Label>
                <Select value={form.order_id} onValueChange={v => setForm({ ...form, order_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Select order (optional)" /></SelectTrigger>
                  <SelectContent>
                    {orders.map(o => (
                      <SelectItem key={o.id} value={o.id}>{o.customer_name} — {o.garment_type}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Amount (₹)</Label>
                <Input type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} required placeholder="0" />
              </div>
              <div className="space-y-1">
                <Label>Date</Label>
                <Input type="date" value={form.expense_date} onChange={e => setForm({ ...form, expense_date: e.target.value })} required />
              </div>
            </div>

            <div className="space-y-1">
              <Label>Paid By</Label>
              <Select value={form.paid_by} onValueChange={v => setForm({ ...form, paid_by: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label>Description</Label>
              <Input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Brief description" />
            </div>

            <div className="space-y-1">
              <Label>Notes</Label>
              <Textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} placeholder="Optional notes" />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? "Saving..." : "Save Expense"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}