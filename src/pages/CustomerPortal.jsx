import React, { useState } from 'react';
import { supabase } from '@/api/YasodhaApi';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Scissors, Phone, Search, ShoppingBag, MessageCircle, Truck, MapPin, Images, Upload, Plus, Send, Mic, Camera, CheckCircle2, Lock } from 'lucide-react';
import { format } from 'date-fns';
import VoiceRecorder from '@/components/portal/VoiceRecorder';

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
  
  // Voice and Message features
  const [showMessageDialog, setShowMessageDialog] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const [showGalleryPicker, setShowGalleryPicker] = useState(false);
  const [lightboxItem, setLightboxItem] = useState(null);
  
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

  // Get owner gallery items (for customer to pick from)
  const { data: ownerGallery = [] } = useQuery({
    queryKey: ['owner-gallery'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('gallery')
        .select('*')
        .eq('is_public', true)
        .eq('uploaded_by', 'Owner')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Get public gallery items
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

  // Send text message
  const sendMessageMutation = useMutation({
    mutationFn: async (data) => {
      const { data: result, error } = await supabase
        .from('customer_requests')
        .insert([{
          customer_id: customer.id,
          customer_name: customer.name,
          customer_phone: customer.phone,
          request_type: 'inquiry',
          comment: data.message,
          status: 'pending'
        }])
        .select()
        .single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      setMessageText('');
      setShowMessageDialog(false);
    }
  });

  // Select design from gallery
  const selectGalleryMutation = useMutation({
    mutationFn: async (data) => {
      const { data: result, error } = await supabase
        .from('customer_requests')
        .insert([{
          customer_id: customer.id,
          customer_name: customer.name,
          customer_phone: customer.phone,
          request_type: 'image',
          comment: `Selected design: ${data.title}`,
          image_url: data.image_url,
          status: 'pending'
        }])
        .select()
        .single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      setSelectedGalleryItem(null);
      setShowGalleryPicker(false);
    }
  });

  // Upload design to gallery
  const uploadMutation = useMutation({
    mutationFn: async (data) => {
      // Upload to gallery
      const { data: galleryResult, error: galleryError } = await supabase
        .from('gallery')
        .insert([{
          title: data.title,
          garment_type: data.garment_type,
          description: data.description,
          image_url: data.image_url,
          uploaded_by: 'Customer',
          customer_name: customer.name,
          customer_phone: customer.phone,
          is_public: true
        }])
        .select()
        .single();
      
      if (galleryError) throw galleryError;
      
      // Also create a request to notify tailor
      const { error: requestError } = await supabase
        .from('customer_requests')
        .insert([{
          customer_id: customer.id,
          customer_name: customer.name,
          customer_phone: customer.phone,
          request_type: 'image',
          comment: `New design uploaded: ${data.title || data.garment_type}`,
          image_url: data.image_url,
          status: 'pending'
        }]);
      
      if (requestError) throw requestError;
      
      return galleryResult;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portal-gallery'] });
      queryClient.invalidateQueries({ queryKey: ['owner-gallery'] });
      setShowUploadDialog(false);
      setUploadForm({ title: '', garment_type: 'Blouse', description: '', image_url: '' });
    }
  });

  // Handle voice message
  const handleVoiceReady = async (audioBlob) => {
    setUploading(true);
    
    // Convert blob to base64 for storage
    const reader = new FileReader();
    reader.onloadend = async () => {
      const audioBase64 = reader.result;
      
      const { error } = await supabase
        .from('customer_requests')
        .insert([{
          customer_id: customer.id,
          customer_name: customer.name,
          customer_phone: customer.phone,
          request_type: 'comment',
          comment: '🎤 Voice message sent',
          image_url: audioBase64,
          status: 'pending'
        }]);
      
      setUploading(false);
      setShowVoiceRecorder(false);
      setShowMessageDialog(false);
      
      if (error) {
        console.error('Error sending voice message:', error);
        alert('Failed to send voice message');
      } else {
        alert('Voice message sent successfully!');
      }
    };
    reader.readAsDataURL(audioBlob);
  };

  const handleSendMessage = async () => {
    if (!messageText.trim()) return;
    
    const { error } = await supabase
      .from('customer_requests')
      .insert([{
        customer_id: customer.id,
        customer_name: customer.name,
        customer_phone: customer.phone,
        request_type: 'inquiry',
        comment: messageText.trim(),
        status: 'pending'
      }]);
    
    if (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message');
    } else {
      setMessageText('');
      setShowMessageDialog(false);
      alert('Message sent successfully!');
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const reader = new FileReader();
    reader.onloadend = () => {
      setUploadForm(f => ({ ...f, image_url: reader.result }));
      setUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadSubmit = (e) => {
    e.preventDefault();
    uploadMutation.mutate(uploadForm);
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

  const handleGallerySelect = (item) => {
    setSelectedGalleryItem(item);
  };

  const confirmGallerySelection = () => {
    if (!selectedGalleryItem) return;
    selectGalleryMutation.mutate({
      title: selectedGalleryItem.title || selectedGalleryItem.garment_type,
      image_url: selectedGalleryItem.image_url
    });
  };

  const stepIndex = (status) => statusSteps.findIndex(s => s.label === status);

  // Check if any active order is at Cutting stage or beyond
  const isCuttingOrBeyond = (order) => {
    const lockStatuses = ['Cutting', 'Stitching', 'Finishing', 'Ready', 'Delivered'];
    return lockStatuses.includes(order.status);
  };

  // Get shop status display
  const getShopStatusDisplay = () => {
    if (!shop) return null;
    switch (shop.shop_status) {
      case 'closed':
        return { color: 'bg-red-50 border-red-200', text: '🔴 Shop Currently Closed', icon: '🔴' };
      case 'holiday':
        return { color: 'bg-orange-50 border-orange-200', text: '🟡 Holiday / Special Hours', icon: '🟡' };
      default:
        return null;
    }
  };

  const statusDisplay = getShopStatusDisplay();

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
        {/* Shop Status Banner */}
        {statusDisplay && (
          <Card className={`${statusDisplay.color} border`}>
            <CardContent className="p-4 text-center">
              <p className="font-semibold">{statusDisplay.text}</p>
              <p className="text-sm mt-1">{shop?.shop_message || 'Please check back later'}</p>
              {shop?.next_open_time && (
                <p className="text-xs mt-1">Expected opening: {new Date(shop.next_open_time).toLocaleString()}</p>
              )}
            </CardContent>
          </Card>
        )}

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
              <CardContent className="p-4">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div>
                    <p className="font-semibold text-lg">{customer.name}</p>
                    <p className="text-sm text-muted-foreground flex items-center gap-1">
                      <Phone className="w-3 h-3" /> {customer.phone}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => setShowMessageDialog(true)}
                    >
                      <Send className="w-3.5 h-3.5 mr-1" /> Message
                    </Button>
                    <a
                      href={`https://wa.me/91${customer.phone}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white text-sm px-3 py-2 rounded-lg transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      WhatsApp
                    </a>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Orders Section */}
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
                    const locked = isCuttingOrBeyond(order);
                    return (
                      <Card key={order.id} className="shadow-sm overflow-hidden">
                        {locked && order.status === 'Cutting' && (
                          <div className="bg-blue-50 border-b border-blue-200 px-4 py-2 flex items-center gap-2 text-xs text-blue-700">
                            <Lock className="w-3.5 h-3.5" />
                            <span>Your garment is now in <strong>Cutting</strong> stage — no design modifications can be accepted at this point.</span>
                          </div>
                        )}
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
                                          ? 'bg-primary border-primary text-white'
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
                          {order.notes && (
                            <p className="text-xs text-muted-foreground mb-3 italic">Note: {order.notes}</p>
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
                            {balance > 0 ? (
                              <Badge variant="outline" className="text-destructive border-destructive/30 text-xs">
                                Balance: ₹{balance.toLocaleString('en-IN')}
                              </Badge>
                            ) : order.status !== 'Cancelled' ? (
                              <Badge className="bg-green-100 text-green-800 text-xs flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> Fully Paid
                              </Badge>
                            ) : null}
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
          <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Images className="w-5 h-5 text-primary" /> Design Gallery
            </h2>
            <div className="flex gap-2">
              {customer && (
                <Button size="sm" variant="outline" onClick={() => setShowGalleryPicker(true)}>
                  Select from Gallery
                </Button>
              )}
              <Button size="sm" onClick={() => setShowUploadDialog(true)}>
                <Plus className="w-3 h-3 mr-1" /> Upload Design
              </Button>
            </div>
          </div>
          {galleryItems.length === 0 ? (
            <Card><CardContent className="py-8 text-center text-muted-foreground text-sm">No designs yet.</CardContent></Card>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {galleryItems.map(item => (
                <Card key={item.id} className="overflow-hidden cursor-pointer hover:shadow-md transition-shadow" onClick={() => setLightboxItem(item)}>
                  <div className="aspect-square overflow-hidden bg-muted">
                    <img src={item.image_url} alt={item.title || item.garment_type} className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" />
                  </div>
                  <CardContent className="p-2">
                    <p className="text-xs font-semibold truncate">{item.title || item.garment_type}</p>
                    <div className="flex items-center justify-between mt-1">
                      <Badge variant="outline" className="text-xs px-1 py-0">{item.garment_type}</Badge>
                      {item.price && <span className="text-xs font-semibold text-primary">₹{item.price.toLocaleString('en-IN')}</span>}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Contact footer */}
        {shop && (
          <Card className="bg-white/60">
            <CardContent className="p-4 text-center text-sm text-muted-foreground">
              <p className="font-semibold text-foreground text-base">{shop.shop_name || 'Yasodha Ladies Tailoring'}</p>
              {shop.address && <p className="text-xs text-muted-foreground mt-1">{shop.address}</p>}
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

      {/* Message Dialog with Voice Recording */}
      <Dialog open={showMessageDialog} onOpenChange={(v) => { setShowMessageDialog(v); setShowVoiceRecorder(false); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Send a Message to the Shop</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {showVoiceRecorder ? (
              <VoiceRecorder
                onAudioReady={handleVoiceReady}
                onCancel={() => setShowVoiceRecorder(false)}
              />
            ) : (
              <>
                <p className="text-sm text-muted-foreground">Your message will be sent to the tailor. They'll respond via WhatsApp or call.</p>
                <Textarea
                  placeholder="Type your message here..."
                  value={messageText}
                  onChange={e => setMessageText(e.target.value)}
                  className="min-h-[100px]"
                />
                <div className="flex gap-2 flex-wrap">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-1.5 text-primary border-primary/30"
                    onClick={() => setShowVoiceRecorder(true)}
                  >
                    <Mic className="w-4 h-4" /> Send Voice Message
                  </Button>
                </div>
                <div className="flex justify-end gap-2 mt-2">
                  <Button variant="outline" onClick={() => setShowMessageDialog(false)}>Cancel</Button>
                  <Button onClick={handleSendMessage} disabled={!messageText.trim()}>
                    <Send className="w-4 h-4 mr-1" /> Send Message
                  </Button>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Upload Design Dialog with Camera Option */}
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
                <div className="space-y-2">
                  {/* Choose from Gallery / Files */}
                  <label className="flex items-center justify-center gap-2 w-full h-14 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
                    <Upload className="w-5 h-5 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">{uploading ? 'Uploading...' : 'Choose from Gallery / Files'}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploading} />
                  </label>
                  {/* Take Photo with Camera */}
                  <label className="flex items-center justify-center gap-2 w-full h-14 border-2 border-dashed border-primary/30 rounded-lg cursor-pointer hover:bg-primary/5 transition-colors">
                    <Camera className="w-5 h-5 text-primary" />
                    <span className="text-sm text-primary font-medium">{uploading ? 'Uploading...' : 'Take Photo with Camera'}</span>
                    <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleImageUpload} disabled={uploading} />
                  </label>
                </div>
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
              <Label>Title / Notes (optional)</Label>
              <Input value={uploadForm.title} onChange={e => setUploadForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Blouse design I like" />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowUploadDialog(false)}>Cancel</Button>
              <Button type="submit" disabled={uploadMutation.isPending || !uploadForm.image_url}>
                {uploadMutation.isPending ? 'Sharing...' : 'Share Design'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Select from Owner Gallery */}
      <Dialog open={showGalleryPicker} onOpenChange={setShowGalleryPicker}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Select a Design from Our Gallery</DialogTitle>
          </DialogHeader>
          {ownerGallery.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No designs available yet.</p>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {ownerGallery.map(item => (
                  <div
                    key={item.id}
                    onClick={() => handleGallerySelect(item)}
                    className={`rounded-xl overflow-hidden border-2 cursor-pointer transition-all ${selectedGalleryItem?.id === item.id ? 'border-primary shadow-lg scale-[1.02]' : 'border-transparent hover:border-primary/40'}`}
                  >
                    <div className="aspect-square bg-muted overflow-hidden">
                      <img src={item.image_url} alt={item.title || item.garment_type} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-2 bg-card">
                      <p className="text-xs font-semibold truncate">{item.title || item.garment_type}</p>
                      {item.price && <p className="text-xs text-primary font-bold">₹{item.price.toLocaleString('en-IN')}</p>}
                    </div>
                    {selectedGalleryItem?.id === item.id && (
                      <div className="bg-primary text-white text-xs text-center py-1 flex items-center justify-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Selected
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t">
                <Button variant="outline" onClick={() => { setShowGalleryPicker(false); setSelectedGalleryItem(null); }}>Cancel</Button>
                <Button
                  onClick={confirmGallerySelection}
                  disabled={!selectedGalleryItem || selectGalleryMutation.isPending}
                >
                  {selectGalleryMutation.isPending ? 'Sending...' : 'Confirm Selection'}
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Gallery Lightbox */}
      <Dialog open={!!lightboxItem} onOpenChange={() => setLightboxItem(null)}>
        <DialogContent className="max-w-lg">
          {lightboxItem && (
            <div className="space-y-3">
              <img src={lightboxItem.image_url} alt={lightboxItem.title} className="w-full max-h-[55vh] object-contain rounded-lg" />
              <div>
                <h3 className="font-semibold">{lightboxItem.title || lightboxItem.garment_type}</h3>
                {lightboxItem.description && <p className="text-sm text-muted-foreground mt-1">{lightboxItem.description}</p>}
                <div className="flex gap-2 mt-2 flex-wrap">
                  <Badge variant="outline">{lightboxItem.garment_type}</Badge>
                  <Badge variant="secondary">By {lightboxItem.uploaded_by}</Badge>
                  {lightboxItem.price && <Badge className="bg-primary/10 text-primary">₹{lightboxItem.price.toLocaleString('en-IN')}</Badge>}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}