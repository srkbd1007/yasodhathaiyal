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
import { Switch } from "@/components/ui/switch";
import { Plus, Images, Trash2, Eye, EyeOff, Upload } from "lucide-react";

const GARMENT_TYPES = ["Blouse", "Salwar Kameez", "Churidar", "Lehenga", "Saree Blouse", "Anarkali", "Kurti", "Pavadai Davani", "Pattu Pavadai", "Skirt", "Pant", "Other"];

const emptyForm = {
  title: "",
  garment_type: "Blouse",
  uploaded_by: "Owner",
  description: "",
  is_public: true,
  image_url: "",
  price: ""
};

// Supabase credentials
const SUPABASE_URL = 'https://sdnuujcdcxeljancolte.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNkbnV1amNkY3hlbGphbmNvbHRlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY5OTgwMzMsImV4cCI6MjA5MjU3NDAzM30.wXKucP7r9N0GQAR781B2Tux_KtXsHfKnMc66V1kbPGo';

export default function Gallery() {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [filterType, setFilterType] = useState("all");
  const [filterBy, setFilterBy] = useState("all");
  const [uploading, setUploading] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const queryClient = useQueryClient();

  // Get gallery items
  const { data: items = [] } = useQuery({
    queryKey: ["gallery"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('gallery')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    }
  });

  // Create gallery item
  const createMutation = useMutation({
    mutationFn: async (data) => {
      const galleryData = {
        title: data.title,
        garment_type: data.garment_type,
        uploaded_by: data.uploaded_by,
        description: data.description,
        is_public: data.is_public,
        image_url: data.image_url,
        price: data.price ? Number(data.price) : null,
        created_at: new Date().toISOString()
      };
      
      const { data: result, error } = await supabase
        .from('gallery')
        .insert([galleryData])
        .select()
        .single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["gallery"] });
      setShowForm(false);
      setForm(emptyForm);
    }
  });

  // Delete gallery item
  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase
        .from('gallery')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["gallery"] })
  });

  // Toggle public/private
  const togglePublic = useMutation({
    mutationFn: async ({ id, is_public }) => {
      const { data: result, error } = await supabase
        .from('gallery')
        .update({ is_public: is_public, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["gallery"] })
  });

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    
    // Convert to base64 for storage
    const reader = new FileReader();
    reader.onloadend = () => {
      setForm(f => ({ ...f, image_url: reader.result }));
      setUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const filtered = items.filter(item => {
    const typeMatch = filterType === "all" || item.garment_type === filterType;
    const byMatch = filterBy === "all" || item.uploaded_by === filterBy;
    return typeMatch && byMatch;
  });

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Images className="w-6 h-6 text-primary" /> Design Gallery
        </h1>
        <Button onClick={() => setShowForm(true)}>
          <Plus className="w-4 h-4 mr-1" /> Add Design
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All Garments" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Garments</SelectItem>
            {GARMENT_TYPES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterBy} onValueChange={setFilterBy}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Uploaded By" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="Owner">Owner</SelectItem>
            <SelectItem value="Customer">Customer</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Gallery Grid */}
      {filtered.length === 0 ? (
        <div className="text-center text-muted-foreground py-16">
          <Images className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No designs yet. Add your first design!</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {filtered.map(item => (
            <Card key={item.id} className="overflow-hidden group relative">
              <div className="aspect-square overflow-hidden bg-muted cursor-pointer" onClick={() => setSelectedItem(item)}>
                <img src={item.image_url} alt={item.title || item.garment_type} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
              </div>
              <CardContent className="p-2">
                <p className="text-xs font-semibold truncate">{item.title || item.garment_type}</p>
                <div className="flex items-center justify-between mt-1">
                  <Badge variant="outline" className="text-xs px-1 py-0">{item.garment_type}</Badge>
                  {item.price ? (
                    <span className="text-xs font-semibold text-primary">₹{Number(item.price).toLocaleString('en-IN')}</span>
                  ) : (
                    <Badge variant={item.uploaded_by === "Owner" ? "default" : "secondary"} className="text-xs px-1 py-0">{item.uploaded_by}</Badge>
                  )}
                </div>
              </CardContent>
              {/* Hover Actions */}
              <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button
                  size="icon"
                  variant="secondary"
                  className="h-7 w-7"
                  onClick={() => togglePublic.mutate({ id: item.id, is_public: !item.is_public })}
                  title={item.is_public ? "Make Private" : "Make Public"}
                >
                  {item.is_public ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                </Button>
                <Button
                  size="icon"
                  variant="destructive"
                  className="h-7 w-7"
                  onClick={() => deleteMutation.mutate(item.id)}
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
              {!item.is_public && (
                <div className="absolute top-2 left-2">
                  <Badge variant="secondary" className="text-xs">Private</Badge>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Add Design Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Design to Gallery</DialogTitle>
          </DialogHeader>
          <form onSubmit={e => { e.preventDefault(); createMutation.mutate(form); }} className="space-y-4">
            {/* Image Upload */}
            <div className="space-y-2">
              <Label>Design Image</Label>
              {form.image_url ? (
                <div className="relative">
                  <img src={form.image_url} alt="preview" className="w-full h-48 object-cover rounded-lg" />
                  <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => setForm(f => ({ ...f, image_url: "" }))}>
                    Change Image
                  </Button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center w-full h-36 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
                  <Upload className="w-8 h-8 text-muted-foreground mb-2" />
                  <span className="text-sm text-muted-foreground">{uploading ? "Uploading..." : "Click to upload image"}</span>
                  <input type="file" accept="image/*" className="hidden" onChange={handleUpload} disabled={uploading} />
                </label>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Garment Type</Label>
                <Select value={form.garment_type} onValueChange={v => setForm({ ...form, garment_type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {GARMENT_TYPES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Uploaded By</Label>
                <Select value={form.uploaded_by} onValueChange={v => setForm({ ...form, uploaded_by: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Owner">Owner</SelectItem>
                    <SelectItem value="Customer">Customer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Title (optional)</Label>
                <Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Silk Blouse Design" />
              </div>
              <div className="space-y-1">
                <Label>Price ₹ (optional)</Label>
                <Input type="number" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} placeholder="e.g. 500" />
              </div>
            </div>

            <div className="space-y-1">
              <Label>Description (optional)</Label>
              <Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={2} placeholder="Notes about this design" />
            </div>

            <div className="flex items-center gap-3">
              <Switch checked={form.is_public} onCheckedChange={v => setForm({ ...form, is_public: v })} />
              <Label>Visible to customers in portal</Label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending || !form.image_url}>
                {createMutation.isPending ? "Saving..." : "Add to Gallery"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Image Lightbox */}
      <Dialog open={!!selectedItem} onOpenChange={() => setSelectedItem(null)}>
        <DialogContent className="max-w-2xl">
          {selectedItem && (
            <div className="space-y-3">
              <img src={selectedItem.image_url} alt={selectedItem.title} className="w-full max-h-[60vh] object-contain rounded-lg" />
              <div>
                <h3 className="font-semibold">{selectedItem.title || selectedItem.garment_type}</h3>
                {selectedItem.description && <p className="text-sm text-muted-foreground mt-1">{selectedItem.description}</p>}
                <div className="flex gap-2 mt-2 items-center">
                  <Badge variant="outline">{selectedItem.garment_type}</Badge>
                  <Badge variant={selectedItem.uploaded_by === "Owner" ? "default" : "secondary"}>{selectedItem.uploaded_by}</Badge>
                  {selectedItem.price && <span className="text-sm font-bold text-primary">₹{Number(selectedItem.price).toLocaleString('en-IN')}</span>}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}