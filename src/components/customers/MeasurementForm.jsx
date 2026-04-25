import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, X } from 'lucide-react';

const GARMENT_TYPES = ["Blouse", "Salwar Kameez", "Churidar", "Lehenga", "Saree Blouse", "Anarkali", "Kurti", "Pavadai Davani", "Pattu Pavadai", "Skirt", "Pant", "Other"];

const measurementFields = [
  { key: 'bust', label: 'Bust' },
  { key: 'waist', label: 'Waist' },
  { key: 'hip', label: 'Hip' },
  { key: 'shoulder', label: 'Shoulder' },
  { key: 'arm_length', label: 'Arm Length' },
  { key: 'arm_hole', label: 'Arm Hole' },
  { key: 'neck_round', label: 'Neck Round' },
  { key: 'front_neck_depth', label: 'Front Neck Depth' },
  { key: 'back_neck_depth', label: 'Back Neck Depth' },
  { key: 'blouse_length', label: 'Blouse/Top Length' },
  { key: 'skirt_length', label: 'Skirt/Bottom Length' },
  { key: 'inseam', label: 'Inseam' },
];

export default function MeasurementForm({ measurement, customerId, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    customer_id: customerId,
    garment_type: measurement?.garment_type || '',
    notes: measurement?.notes || '',
    ...measurementFields.reduce((acc, f) => ({ ...acc, [f.key]: measurement?.[f.key] || '' }), {}),
  });

  const [customPoints, setCustomPoints] = useState(
    measurement?.custom_points || []
  );

  const addCustomPoint = () => {
    setCustomPoints([...customPoints, { label: '', value: '' }]);
  };

  const updateCustomPoint = (index, field, val) => {
    const updated = [...customPoints];
    updated[index] = { ...updated[index], [field]: val };
    setCustomPoints(updated);
  };

  const removeCustomPoint = (index) => {
    setCustomPoints(customPoints.filter((_, i) => i !== index));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = { ...form };
    measurementFields.forEach(f => {
      cleaned[f.key] = cleaned[f.key] ? Number(cleaned[f.key]) : undefined;
    });
    cleaned.custom_points = customPoints
      .filter(p => p.label.trim())
      .map(p => ({ label: p.label.trim(), value: p.value ? Number(p.value) : undefined }));
    onSubmit(cleaned);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>Garment Type *</Label>
        <Select value={form.garment_type} onValueChange={v => setForm({...form, garment_type: v})}>
          <SelectTrigger><SelectValue placeholder="Select garment type" /></SelectTrigger>
          <SelectContent>
            {GARMENT_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {measurementFields.map(({ key, label }) => (
          <div key={key} className="space-y-1">
            <Label className="text-xs">{label} (in)</Label>
            <Input
              type="number"
              step="0.25"
              value={form[key]}
              onChange={e => setForm({...form, [key]: e.target.value})}
              placeholder="0"
              className="h-9"
            />
          </div>
        ))}
      </div>

      {/* Custom Special Points */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Special Points</Label>
          <Button type="button" variant="outline" size="sm" onClick={addCustomPoint} className="h-7 text-xs gap-1">
            <Plus className="w-3 h-3" /> Add Point
          </Button>
        </div>
        {customPoints.length === 0 && (
          <p className="text-xs text-muted-foreground">No special points added. Click "Add Point" to add custom measurements.</p>
        )}
        {customPoints.map((point, i) => (
          <div key={i} className="flex gap-2 items-center">
            <Input
              placeholder="Label (e.g. Stomach, Thigh)"
              value={point.label}
              onChange={e => updateCustomPoint(i, 'label', e.target.value)}
              className="flex-1 h-8 text-sm"
            />
            <Input
              type="number"
              step="0.25"
              placeholder="inches"
              value={point.value}
              onChange={e => updateCustomPoint(i, 'value', e.target.value)}
              className="w-24 h-8 text-sm"
            />
            <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => removeCustomPoint(i)}>
              <X className="w-3 h-3" />
            </Button>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <Label>Notes</Label>
        <Textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} placeholder="Special notes for this measurement" />
      </div>

      <div className="flex gap-3 justify-end">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit">{measurement ? 'Update' : 'Save Measurement'}</Button>
      </div>
    </form>
  );
}