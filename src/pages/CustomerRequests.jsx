import React, { useState } from 'react';
import { supabase } from '@/api/YasodhaApi';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
/*import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';*/
import { MessageCircle, Clock, Send, Eye, CheckCheck, Image as ImageIcon, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';

const statusColors = {
  pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  seen: 'bg-blue-100 text-blue-800 border-blue-200',
  replied: 'bg-green-100 text-green-800 border-green-200',
  resolved: 'bg-gray-100 text-gray-600 border-gray-200'
};

const statusIcons = {
  pending: Clock,
  seen: Eye,
  replied: Send,
  resolved: CheckCheck
};

const REQUEST_TYPES = {
  comment: { label: 'Comment', color: 'bg-purple-100 text-purple-800' },
  inquiry: { label: 'Inquiry', color: 'bg-orange-100 text-orange-800' },
  feedback: { label: 'Feedback', color: 'bg-teal-100 text-teal-800' },
  image: { label: 'Design Image', color: 'bg-pink-100 text-pink-800' }
};

export default function CustomerRequests() {
  const queryClient = useQueryClient();
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [responseText, setResponseText] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  // Get all customer requests
  const { data: requests = [], isLoading, refetch } = useQuery({
    queryKey: ['all-requests'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('customer_requests')
        .select('*, customers(name, phone)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Update request status
  const updateMutation = useMutation({
    mutationFn: async ({ id, status, adminResponse }) => {
      const updateData = { 
        status, 
        updated_at: new Date().toISOString() 
      };
      if (adminResponse !== undefined) {
        updateData.admin_response = adminResponse;
      }
      
      const { data, error } = await supabase
        .from('customer_requests')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-requests'] });
      setSelectedRequest(null);
      setResponseText('');
    },
  });

  // Mark as seen
  const markAsSeen = (id) => {
    updateMutation.mutate({ id, status: 'seen' });
  };

  // Mark as replied (with response)
  const sendReply = (id) => {
    if (!responseText.trim()) {
      alert('Please enter a response');
      return;
    }
    updateMutation.mutate({ id, status: 'replied', adminResponse: responseText });
  };

  // Mark as resolved
  const markAsResolved = (id) => {
    updateMutation.mutate({ id, status: 'resolved' });
  };

  // Filter requests
  const filteredRequests = filterStatus === 'all' 
    ? requests 
    : requests.filter(r => r.status === filterStatus);

  const getStatusCounts = () => {
    return {
      all: requests.length,
      pending: requests.filter(r => r.status === 'pending').length,
      seen: requests.filter(r => r.status === 'seen').length,
      replied: requests.filter(r => r.status === 'replied').length,
      resolved: requests.filter(r => r.status === 'resolved').length,
    };
  };

  const counts = getStatusCounts();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold">Customer Requests</h1>
          <p className="text-muted-foreground mt-1">View and respond to customer messages</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setFilterStatus('all')}>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold">{counts.all}</p>
            <p className="text-xs text-muted-foreground">Total</p>
          </CardContent>
        </Card>
        <Card className={`cursor-pointer hover:shadow-md transition-shadow ${filterStatus === 'pending' ? 'ring-2 ring-yellow-500' : ''}`} onClick={() => setFilterStatus('pending')}>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-yellow-600">{counts.pending}</p>
            <p className="text-xs text-muted-foreground">Pending</p>
          </CardContent>
        </Card>
        <Card className={`cursor-pointer hover:shadow-md transition-shadow ${filterStatus === 'seen' ? 'ring-2 ring-blue-500' : ''}`} onClick={() => setFilterStatus('seen')}>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-blue-600">{counts.seen}</p>
            <p className="text-xs text-muted-foreground">Seen</p>
          </CardContent>
        </Card>
        <Card className={`cursor-pointer hover:shadow-md transition-shadow ${filterStatus === 'replied' ? 'ring-2 ring-green-500' : ''}`} onClick={() => setFilterStatus('replied')}>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-green-600">{counts.replied}</p>
            <p className="text-xs text-muted-foreground">Replied</p>
          </CardContent>
        </Card>
        <Card className={`cursor-pointer hover:shadow-md transition-shadow ${filterStatus === 'resolved' ? 'ring-2 ring-gray-500' : ''}`} onClick={() => setFilterStatus('resolved')}>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-gray-600">{counts.resolved}</p>
            <p className="text-xs text-muted-foreground">Resolved</p>
          </CardContent>
        </Card>
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground mt-2">Loading requests...</p>
        </div>
      ) : filteredRequests.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-muted-foreground">
            <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No customer requests found</p>
            <p className="text-sm">Customers can send messages from their portal</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredRequests.map(req => {
            const StatusIcon = statusIcons[req.status] || Clock;
            const requestType = REQUEST_TYPES[req.request_type] || { label: req.request_type, color: 'bg-gray-100' };
            const customerName = req.customers?.name || req.customer_name;
            const customerPhone = req.customers?.phone || req.customer_phone;
            
            return (
              <Card key={req.id} className={`overflow-hidden ${req.status === 'pending' ? 'border-yellow-400 border-l-4' : ''}`}>
                <CardContent className="p-5">
                  {/* Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="flex items-center gap-2">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <span className="text-primary font-bold">
                            {customerName?.[0]?.toUpperCase() || '?'}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-semibold">{customerName}</h3>
                          <p className="text-xs text-muted-foreground">{customerPhone}</p>
                        </div>
                      </div>
                      <Badge className={requestType.color}>
                        {requestType.label}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={statusColors[req.status]}>
                        <StatusIcon className="w-3 h-3 mr-1" />
                        {req.status.charAt(0).toUpperCase() + req.status.slice(1)}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(req.created_at), 'dd MMM yyyy, h:mm a')}
                      </span>
                    </div>
                  </div>

                  {/* Message Content */}
                  <div className="ml-12">
                    <p className="text-sm mb-2">{req.comment}</p>
                    
                    {/* Image if present */}
                    {req.image_url && (
                      <Dialog>
                        <DialogTrigger asChild>
                          <button className="mt-2 flex items-center gap-1 text-xs text-primary hover:underline">
                            <ImageIcon className="w-3 h-3" />
                            View Design Image
                          </button>
                        </DialogTrigger>
                        <DialogContent className="max-w-lg">
                          <img src={req.image_url} alt="Customer design" className="w-full rounded-lg" />
                        </DialogContent>
                      </Dialog>
                    )}

                    {/* Admin Response if exists */}
                    {req.admin_response && (
                      <div className="mt-3 p-3 bg-primary/5 rounded-lg border border-primary/20">
                        <p className="text-xs font-semibold text-primary flex items-center gap-1">
                          <Send className="w-3 h-3" />
                          Your Response:
                        </p>
                        <p className="text-sm mt-1">{req.admin_response}</p>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex flex-wrap gap-2 mt-4">
                      {req.status === 'pending' && (
                        <Button size="sm" variant="outline" onClick={() => markAsSeen(req.id)}>
                          <Eye className="w-3 h-3 mr-1" />
                          Mark as Seen
                        </Button>
                      )}
                      
                      {(req.status === 'pending' || req.status === 'seen') && (
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button size="sm">
                              <Send className="w-3 h-3 mr-1" />
                              Reply to Customer
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Reply to {customerName}</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div className="p-3 bg-muted rounded-lg">
                                <p className="text-sm font-semibold">Customer's Message:</p>
                                <p className="text-sm mt-1">{req.comment}</p>
                                {req.image_url && (
                                  <img src={req.image_url} alt="customer design" className="w-24 h-24 object-cover rounded-md mt-2" />
                                )}
                              </div>
                              <div>
                                <label className="text-sm font-medium">Your Response</label>
                                <Textarea 
                                  placeholder="Type your response here..."
                                  value={responseText}
                                  onChange={(e) => setResponseText(e.target.value)}
                                  rows={4}
                                  className="mt-1"
                                />
                              </div>
                              <div className="flex gap-2 justify-end">
                                <Button variant="outline" onClick={() => setSelectedRequest(null)}>
                                  Cancel
                                </Button>
                                <Button onClick={() => sendReply(req.id)}>
                                  Send Response
                                </Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      )}
                      
                      {req.status === 'replied' && req.status !== 'resolved' && (
                        <Button size="sm" variant="outline" onClick={() => markAsResolved(req.id)}>
                          <CheckCheck className="w-3 h-3 mr-1" />
                          Mark as Resolved
                        </Button>
                      )}
                    </div>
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