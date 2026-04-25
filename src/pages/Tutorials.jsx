import React, { useState } from 'react';
import { supabase } from '@/api/YasodhaApi';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, BookOpen, Play, Trash2, Pencil, ImagePlus, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

const CATEGORIES = ["Blouse Stitching", "Salwar Stitching", "Embroidery", "Pattern Making", "Cutting", "Finishing", "Design Tips", "Other"];
const DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"];

const difficultyColors = {
  Beginner: 'bg-green-100 text-green-800',
  Intermediate: 'bg-yellow-100 text-yellow-800',
  Advanced: 'bg-red-100 text-red-800',
};

const emptyForm = { title: '', category: '', description: '', video_url: '', content: '', difficulty: 'Beginner', image_url: '' };

// Supabase credentials for direct upload
const SUPABASE_URL = 'https://sdnuujcdcxeljancolte.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNkbnV1amNkY3hlbGphbmNvbHRlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY5OTgwMzMsImV4cCI6MjA5MjU3NDAzM30.wXKucP7r9N0GQAR781B2Tux_KtXsHfKnMc66V1kbPGo';

export default function Tutorials() {
  const [showForm, setShowForm] = useState(false);
  const [editingTutorial, setEditingTutorial] = useState(null);
  const [selectedTutorial, setSelectedTutorial] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [form, setForm] = useState(emptyForm);
  const [uploading, setUploading] = useState(false);
  const queryClient = useQueryClient();

  // Get tutorials
  const { data: tutorials = [], isLoading } = useQuery({
    queryKey: ['tutorials'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tutorials')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Create tutorial
  const createMutation = useMutation({
    mutationFn: async (data) => {
      const tutorialData = {
        title: data.title,
        category: data.category,
        description: data.description,
        video_url: data.video_url,
        content: data.content,
        difficulty: data.difficulty,
        image_url: data.image_url,
        created_at: new Date().toISOString()
      };
      
      const { data: result, error } = await supabase
        .from('tutorials')
        .insert([tutorialData])
        .select()
        .single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => { 
      queryClient.invalidateQueries({ queryKey: ['tutorials'] }); 
      closeForm(); 
    },
  });

  // Update tutorial
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const tutorialData = {
        title: data.title,
        category: data.category,
        description: data.description,
        video_url: data.video_url,
        content: data.content,
        difficulty: data.difficulty,
        image_url: data.image_url,
        updated_at: new Date().toISOString()
      };
      
      const { data: result, error } = await supabase
        .from('tutorials')
        .update(tutorialData)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => { 
      queryClient.invalidateQueries({ queryKey: ['tutorials'] }); 
      closeForm(); 
    },
  });

  // Delete tutorial
  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase
        .from('tutorials')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tutorials'] }),
  });

  const closeForm = () => { 
    setShowForm(false); 
    setEditingTutorial(null); 
    setForm(emptyForm); 
  };

  const openEdit = (t, e) => {
    e.stopPropagation();
    setEditingTutorial(t);
    setForm({ 
      title: t.title || '', 
      category: t.category || '', 
      description: t.description || '', 
      video_url: t.video_url || '', 
      content: t.content || '', 
      difficulty: t.difficulty || 'Beginner', 
      image_url: t.image_url || '' 
    });
    setShowForm(true);
  };

  const handleImageUpload = async (e) => {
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

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingTutorial) {
      updateMutation.mutate({ id: editingTutorial.id, data: form });
    } else {
      createMutation.mutate(form);
    }
  };

  const filtered = categoryFilter === 'All' ? tutorials : tutorials.filter(t => t.category === categoryFilter);

  const getEmbedUrl = (url) => {
    if (!url) return null;
    const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/);
    return match ? `https://www.youtube.com/embed/${match[1]}` : url;
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-heading font-bold">Tutorials</h1>
          <p className="text-muted-foreground mt-1">Stitching guides and tips</p>
        </div>
        <Button onClick={() => { setEditingTutorial(null); setForm(emptyForm); setShowForm(true); }}>
          <Plus className="w-4 h-4 mr-2" /> Add Tutorial
        </Button>
      </div>

      <Select value={categoryFilter} onValueChange={setCategoryFilter}>
        <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="All">All Categories</SelectItem>
          {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
        </SelectContent>
      </Select>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <BookOpen className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
          <p>No tutorials yet. Add your first tutorial!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(t => (
            <Card key={t.id} className="cursor-pointer hover:shadow-lg transition-shadow overflow-hidden" onClick={() => setSelectedTutorial(t)}>
              {t.image_url && <img src={t.image_url} alt={t.title} className="w-full h-40 object-cover" />}
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex gap-2 flex-wrap">
                    <Badge variant="secondary">{t.category}</Badge>
                    {t.difficulty && <Badge className={difficultyColors[t.difficulty]}>{t.difficulty}</Badge>}
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={(e) => openEdit(t, e)}>
                      <Pencil className="w-3 h-3" />
                    </Button>
                    <Button variant="ghost" size="sm" className="text-destructive" onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(t.id); }}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
                <h3 className="font-heading font-semibold text-lg mb-2">{t.title}</h3>
                {t.description && <p className="text-sm text-muted-foreground line-clamp-2">{t.description}</p>}
                {t.video_url && (
                  <div className="flex items-center gap-1 mt-2 text-xs text-primary">
                    <Play className="w-3 h-3" /> Has video
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit Form */}
      <Dialog open={showForm} onOpenChange={closeForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editingTutorial ? 'Edit Tutorial' : 'Add Tutorial'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Title *</Label>
              <Input value={form.title} onChange={e => setForm({...form, title: e.target.value})} required placeholder="Tutorial title" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Category *</Label>
                <Select value={form.category} onValueChange={v => setForm({...form, category: v})}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Difficulty</Label>
                <Select value={form.difficulty} onValueChange={v => setForm({...form, difficulty: v})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {DIFFICULTIES.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Image Upload */}
            <div className="space-y-2">
              <Label>Cover Image (optional)</Label>
              {form.image_url && <img src={form.image_url} alt="preview" className="w-full h-36 object-cover rounded-md mb-2" />}
              <label className="flex items-center gap-2 cursor-pointer border border-dashed border-border rounded-md px-3 py-2 text-sm text-muted-foreground hover:border-primary hover:text-primary transition-colors">
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
                {uploading ? 'Uploading...' : form.image_url ? 'Change Image' : 'Upload Image'}
                <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploading} />
              </label>
            </div>

            <div className="space-y-2">
              <Label>Video URL (YouTube)</Label>
              <Input value={form.video_url} onChange={e => setForm({...form, video_url: e.target.value})} placeholder="https://youtube.com/..." />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Brief description" />
            </div>
            <div className="space-y-2">
              <Label>Content</Label>
              <Textarea value={form.content} onChange={e => setForm({...form, content: e.target.value})} placeholder="Write your full tutorial here... (supports markdown)" className="min-h-[140px]" />
            </div>
            <div className="flex gap-3 justify-end">
              <Button type="button" variant="outline" onClick={closeForm}>Cancel</Button>
              <Button type="submit" disabled={isPending}>{isPending ? 'Saving...' : editingTutorial ? 'Save Changes' : 'Add Tutorial'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Tutorial Detail */}
      <Dialog open={!!selectedTutorial} onOpenChange={() => setSelectedTutorial(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedTutorial && (
            <>
              <DialogHeader>
                <div className="flex gap-2 mb-2">
                  <Badge variant="secondary">{selectedTutorial.category}</Badge>
                  {selectedTutorial.difficulty && <Badge className={difficultyColors[selectedTutorial.difficulty]}>{selectedTutorial.difficulty}</Badge>}
                </div>
                <DialogTitle className="font-heading text-xl">{selectedTutorial.title}</DialogTitle>
              </DialogHeader>
              {selectedTutorial.description && <p className="text-muted-foreground">{selectedTutorial.description}</p>}
              {selectedTutorial.image_url && !selectedTutorial.video_url && (
                <img src={selectedTutorial.image_url} alt={selectedTutorial.title} className="w-full rounded-xl object-cover max-h-72" />
              )}
              {selectedTutorial.video_url && (
                <div className="aspect-video rounded-xl overflow-hidden bg-black">
                  <iframe src={getEmbedUrl(selectedTutorial.video_url)} className="w-full h-full" allowFullScreen title={selectedTutorial.title} />
                </div>
              )}
              {selectedTutorial.content && (
                <div className="prose prose-sm max-w-none">
                  <ReactMarkdown>{selectedTutorial.content}</ReactMarkdown>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}