import React, { useState } from 'react';
import { supabase } from '@/api/YasodhaApi';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Scissors, Phone, Search, ShoppingBag, MessageCircle, Truck, MapPin, Images, Upload, Plus } from 'lucide-react';
import { format } from 'date-fns';

const statusColors = {
  Pending: 'bg-yellow-100 text-yellow-800',
  Cutting: 'bg-blue-100 text-blue-800',
  Stitching: 'bg-purple-100 text-purple-800',
  Finishing: 'bg-orange-100 text-orange-800',
  Ready: 'bg-green-100 text-green-800',
  Delivered: 'bg-gray-100 text-gray-700',
  Cancelled: 'bg-red-100 text-red-700',
};

const statusSteps = [
  { label: 'Pending',   icon: '🕐' },
  { label: 'Cutting',   icon: '✂️' },
  { label: 'Stitching', icon: '🪡' },
  { label: 'Finishing', icon: '🧵' },
  { label: 'Ready',     icon: '✅' },
  { label: 'Delivered', icon: '🎁' },
];

const GARMENT_TYPES = ["Blouse","Salwar Kameez","Churidar","Lehenga","Saree Blouse","Anarkali","Kurti","Pavadai Davani","Pattu Pavadai","Skirt","Pant","Other"];

export default function CustomerPortal() {
  const [phone, setPhone] = useState('');
  const [searchPhone, setSearchPhone] = useState('');
  const [customer, setCustomer] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [uploadForm, setUploadForm] = useState({ title: '', garment_type: 'Blouse', description: '', image_url: '' });
  const [uploading, setUploading] = useState(false);
  const [selectedGalleryItem, setSelectedGalleryItem] = useState(null);
  const queryClient = useQueryClient();

  // Get orders for customer
  const { data: orders = [], isLoading: loadingOrders } = useQuery({
    queryKey: ['portal-orders', customer?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!customer,
  });

  // Get shop settings
  const { data: shopSettings = [] } = useQuery({
    queryKey: ['shop-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('shop_settings')
        .select('*');
      if (error) throw error;
      return data;
    },
  });
  const shop = shopSettings?.[0];

  // Get gallery items
  const { data: galleryItems = [] } = useQuery({
    queryKey: ['portal-gallery'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('gallery')
        .select('*')
        .eq('is_public', true)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Upload to gallery
  const uploadMutation = useMutation({
    mutationFn: async (data) => {
      const { data: result, error } = await supabase
        .from('gallery')
        .insert([{ ...data, created_at: new Date() }])
        .select()
        .single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portal-gallery'] });
      setShowUploadDialog(false);
      setUploadForm({ title: '', garment_type: 'Blouse', description: '', image_url: '' });
    }
  });

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    
    // Convert image to base64 for storage (or you can use Supabase Storage)
    const reader = new FileReader();
    reader.onloadend = () => {
      setUploadForm(f => ({ ...f, image_url: reader.result }));
      setUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadSubmit = (e) => {
    e.preventDefault();
    uploadMutation.mutate({
      ...uploadForm,
      uploaded_by: 'Customer',
      customer_name: customer?.name || '',
      customer_phone: customer?.phone || searchPhone,
      is_public: true
    });
  };

  const handleSearch = async () => {
    if (!phone.trim()) return;
    setNotFound(false);
    setCustomer(null);
    
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .eq('phone', phone.trim())
      .maybeSingle();
    
    if (error) {
      console.error(error);
      setNotFound(true);
    } else if (data) {
      setCustomer(data);
      setSearchPhone(phone.trim());
    } else {
      setNotFound(true);
    }
  };

  const stepIndex = (status) => statusSteps.findIndex(s => s.label === status);

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-rose-50">
      {/* Header */}
      <header className="bg-white border-b border-rose-100 shadow-sm">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
              <Scissors className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg text-foreground leading-tight">
                {shop?.shop_name || 'Yasodha Ladies Tailoring'}
              </h1>
              <p className="text-xs text-muted-foreground">Customer Order Portal</p>
            </div>
          </div>
          {shop?.phone && (
            <a
              href={`https://wa.me/91${shop.phone}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white text-sm px-3 py-2 rounded-lg transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp
            </a>
          )}
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        {/* Search by phone */}
        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Phone className="w-4 h-4 text-primary" />
              Track Your Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">Enter your registered phone number to view your orders.</p>
            <div className="flex gap-2">
              <Input
                placeholder="Enter phone number (e.g. 9876543210)"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSearch()}
                className="flex-1"
              />
              <Button onClick={handleSearch}>
                <Search className="w-4 h-4 mr-1" /> Search
              </Button>
            </div>
            {notFound && (
              <p className="text-sm text-destructive mt-3">
                No customer found with this phone number. Please contact the shop.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Customer info + orders */}
        {customer && (
          <>
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-lg">{customer.name}</p>
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <Phone className="w-3 h-3" /> {customer.phone}
                  </p>
                </div>
                <a
                  href={`https://wa.me/91${customer.phone}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white text-sm px-3 py-2 rounded-lg transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp
                </a>
              </CardContent>
            </Card>

            <div>
              <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-primary" />
                Your Orders ({orders.length})
              </h2>

              {loadingOrders ? (
                <div className="text-center py-8 text-muted-foreground">Loading orders...</div>
              ) : orders.length === 0 ? (
                <Card>
                  <CardContent className="py-10 text-center text-muted-foreground">No orders found.</CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {orders.map(order => {
                    const balance = (order.total_amount || 0) - (order.paid_amount || 0);
                    const currentStep = stepIndex(order.status);
                    return (
                      <Card key={order.id} className="shadow-sm">
                        <CardContent className="p-5">
                          <div className="flex items-center justify-between mb-3">
                            <div>
                              <p className="font-semibold">{order.garment_type}</p>
                              <p className="text-xs text-muted-foreground">
                                Ordered: {format(new Date(order.order_date), 'dd MMM yyyy')}
                                {order.due_date && ` • Due: ${format(new Date(order.due_date), 'dd MMM yyyy')}`}
                              </p>
                            </div>
                            <Badge className={statusColors[order.status]}>
                              {statusSteps.find(s => s.label === order.status)?.icon} {order.status}
                            </Badge>
                          </div>

                          {/* Progress bar */}
                          {order.status !== 'Cancelled' && (
                            <div className="mb-4">
                              <div className="flex items-center gap-0">
                                {statusSteps.map((step, i) => (
                                  <React.Fragment key={step.label}>
                                    <div className="flex flex-col items-center">
                                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-base border-2 transition-colors ${
                                        i <= currentStep
                                          ? 'bg-primary border-primary'
                                          : 'bg-white border-gray-300'
                                      }`}>
                                        {i < currentStep ? '✓' : step.icon}
                                      </div>
                                      <span className={`text-[9px] mt-1 text-center w-12 leading-tight ${i <= currentStep ? 'text-primary font-medium' : 'text-gray-400'}`}>
                                        {step.label}
                                      </span>
                                    </div>
                                    {i < statusSteps.length - 1 && (
                                      <div className={`flex-1 h-0.5 mb-5 ${i < currentStep ? 'bg-primary' : 'bg-gray-200'}`} />
                                    )}
                                  </React.Fragment>
                                ))}
                              </div>
                            </div>
                          )}

                          {order.description && (
                            <p className="text-xs text-muted-foreground mb-3">{order.description}</p>
                          )}

                          {/* Courier info */}
                          {order.courier_tracking_number && (
                            <div className="mb-3 bg-blue-50 border border-blue-200 rounded-lg p-3 space-y-1">
                              <p className="text-xs font-semibold text-blue-700 flex items-center gap-1">
                                <Truck className="w-3 h-3" /> Courier / Delivery Info
                              </p>
                              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-blue-900">
                                {order.courier_company && <span><span className="text-muted-foreground">Company:</span> {order.courier_company}</span>}
                                <span><span className="text-muted-foreground">Tracking:</span> <strong>{order.courier_tracking_number}</strong></span>
                                {order.courier_dispatch_date && <span><span className="text-muted-foreground">Dispatched:</span> {format(new Date(order.courier_dispatch_date), 'dd MMM yyyy')}</span>}
                                {order.courier_expected_date && <span><span className="text-muted-foreground">Expected:</span> {format(new Date(order.courier_expected_date), 'dd MMM yyyy')}</span>}
                                {order.courier_status && <span className="col-span-2"><span className="text-muted-foreground">Status:</span> <span className="font-semibold">{order.courier_status}</span></span>}
                              </div>
                              {order.customer_address && (
                                <p className="text-xs text-muted-foreground flex items-start gap-1 pt-1">
                                  <MapPin className="w-3 h-3 mt-0.5 shrink-0" /> {order.customer_address}
                                </p>
                              )}
                            </div>
                          )}

                          <div className="flex items-center justify-between pt-2 border-t border-border">
                            <div className="text-sm">
                              <span className="font-bold">₹{order.total_amount?.toLocaleString('en-IN')}</span>
                              {order.paid_amount > 0 && (
                                <span className="text-muted-foreground ml-2">
                                  (Paid: ₹{order.paid_amount?.toLocaleString('en-IN')})
                                </span>
                              )}
                            </div>
                            {balance > 0 && (
                              <Badge variant="outline" className="text-destructive border-destructive/30 text-xs">
                                Balance: ₹{balance.toLocaleString('en-IN')}
                              </Badge>
                            )}
                            {balance === 0 && order.status !== 'Cancelled' && (
                              <Badge className="bg-green-100 text-green-800 text-xs">Fully Paid</Badge>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {/* Design Gallery */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Images className="w-5 h-5 text-primary" /> Design Gallery
            </h2>
            <Button size="sm" onClick={() => setShowUploadDialog(true)}>
              <Plus className="w-3 h-3 mr-1" /> Upload Design
            </Button>
          </div>
          {galleryItems.length === 0 ? (
            <Card><CardContent className="py-8 text-center text-muted-foreground text-sm">No designs yet.</CardContent></Card>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {galleryItems.map(item => (
                <Card key={item.id} className="overflow-hidden cursor-pointer hover:shadow-md transition-shadow" onClick={() => setSelectedGalleryItem(item)}>
                  <div className="aspect-square overflow-hidden bg-muted">
                    <img src={item.image_url} alt={item.title || item.garment_type} className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" />
                  </div>
                  <CardContent className="p-2">
                    <p className="text-xs font-semibold truncate">{item.title || item.garment_type}</p>
                    <div className="flex items-center justify-between mt-1">
                      <Badge variant="outline" className="text-xs px-1 py-0">{item.garment_type}</Badge>
                      <span className="text-xs text-muted-foreground">{item.uploaded_by}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Upload Design Dialog */}
        <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Upload Your Design Reference</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Design Image</Label>
                {uploadForm.image_url ? (
                  <div>
                    <img src={uploadForm.image_url} alt="preview" className="w-full h-40 object-cover rounded-lg" />
                    <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => setUploadForm(f => ({ ...f, image_url: '' }))}>Change</Button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
                    <Upload className="w-7 h-7 text-muted-foreground mb-1" />
                    <span className="text-sm text-muted-foreground">{uploading ? 'Uploading...' : 'Click to upload'}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploading} />
                  </label>
                )}
              </div>
              <div className="space-y-1">
                <Label>Garment Type</Label>
                <Select value={uploadForm.garment_type} onValueChange={v => setUploadForm(f => ({ ...f, garment_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {GARMENT_TYPES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Title (optional)</Label>
                <Input value={uploadForm.title} onChange={e => setUploadForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Blouse design I like" />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowUploadDialog(false)}>Cancel</Button>
                <Button type="submit" disabled={uploadMutation.isPending || !uploadForm.image_url}>
                  {uploadMutation.isPending ? 'Uploading...' : 'Share Design'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Gallery Lightbox */}
        <Dialog open={!!selectedGalleryItem} onOpenChange={() => setSelectedGalleryItem(null)}>
          <DialogContent className="max-w-lg">
            {selectedGalleryItem && (
              <div className="space-y-3">
                <img src={selectedGalleryItem.image_url} alt={selectedGalleryItem.title} className="w-full max-h-[55vh] object-contain rounded-lg" />
                <div>
                  <h3 className="font-semibold">{selectedGalleryItem.title || selectedGalleryItem.garment_type}</h3>
                  {selectedGalleryItem.description && <p className="text-sm text-muted-foreground mt-1">{selectedGalleryItem.description}</p>}
                  <div className="flex gap-2 mt-2">
                    <Badge variant="outline">{selectedGalleryItem.garment_type}</Badge>
                    <Badge variant="secondary">By {selectedGalleryItem.uploaded_by}</Badge>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Contact footer */}
        {shop && (
          <Card className="bg-white/60">
            <CardContent className="p-4 text-center text-sm text-muted-foreground">
              <p className="font-semibold text-foreground text-base">{shop.shop_name || 'Yasodha Ladies Tailoring'}</p>
              {shop.phone && (
                <div className="flex items-center justify-center gap-4 mt-3">
                  <a href={`tel:${shop.phone}`} className="flex items-center gap-1.5 text-primary font-medium hover:underline">
                    <Phone className="w-4 h-4" /> {shop.phone}
                  </a>
                  <a
                    href={`https://wa.me/91${shop.phone}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 bg-green-500 hover:bg-green-600 text-white px-3 py-1.5 rounded-lg transition-colors font-medium"
                  >
                    <MessageCircle className="w-4 h-4" /> WhatsApp
                  </a>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}