import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Plus, Trash2, Save } from "lucide-react";
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { toast } from "sonner";
import { v4 as uuidv4 } from 'uuid';

export default function CustomFieldsEditor({ groupId, initialFields = [] }) {
    const [fields, setFields] = useState(initialFields || []);
    const queryClient = useQueryClient();

    const addField = () => {
        setFields([...fields, { 
            id: uuidv4(), 
            label: "New Field", 
            type: "text", 
            required: false, 
            options: [] 
        }]);
    };

    const removeField = (id) => {
        setFields(fields.filter(f => f.id !== id));
    };

    const updateField = (id, key, value) => {
        setFields(fields.map(f => f.id === id ? { ...f, [key]: value } : f));
    };

    const saveMutation = useMutation({
        mutationFn: (newFields) => base44.entities.Group.update(groupId, { custom_fields_schema: newFields }),
        onSuccess: () => {
            queryClient.invalidateQueries(['group', groupId]);
            toast.success("Custom fields configuration saved");
        },
        onError: () => toast.error("Failed to save configuration")
    });

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h3 className="text-lg font-medium">Custom Membership Fields</h3>
                    <p className="text-sm text-gray-500">Define additional information to collect from members.</p>
                </div>
                <Button onClick={() => saveMutation.mutate(fields)} disabled={saveMutation.isPending}>
                    <Save className="w-4 h-4 mr-2" /> Save Changes
                </Button>
            </div>

            <div className="border rounded-lg overflow-hidden bg-white">
                <Table>
                    <TableHeader>
                        <TableRow className="bg-gray-50">
                            <TableHead className="w-[30%]">Label</TableHead>
                            <TableHead className="w-[20%]">Type</TableHead>
                            <TableHead className="w-[15%]">Required</TableHead>
                            <TableHead className="w-[25%]">Options (for Select)</TableHead>
                            <TableHead className="w-[10%]"></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {fields.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center h-24 text-gray-400">
                                    No custom fields defined. Click "Add Field" to start.
                                </TableCell>
                            </TableRow>
                        ) : (
                            fields.map((field) => (
                                <TableRow key={field.id}>
                                    <TableCell>
                                        <Input 
                                            value={field.label} 
                                            onChange={(e) => updateField(field.id, 'label', e.target.value)} 
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <Select 
                                            value={field.type} 
                                            onValueChange={(val) => updateField(field.id, 'type', val)}
                                        >
                                            <SelectTrigger><SelectValue /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="text">Text</SelectItem>
                                                <SelectItem value="number">Number</SelectItem>
                                                <SelectItem value="date">Date</SelectItem>
                                                <SelectItem value="boolean">Yes/No</SelectItem>
                                                <SelectItem value="select">Select Dropdown</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center space-x-2">
                                            <Switch 
                                                checked={field.required} 
                                                onCheckedChange={(checked) => updateField(field.id, 'required', checked)} 
                                            />
                                            <span className="text-sm text-gray-500">{field.required ? 'Yes' : 'No'}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <Input 
                                            disabled={field.type !== 'select'}
                                            placeholder="Comma separated"
                                            value={Array.isArray(field.options) ? field.options.join(', ') : field.options}
                                            onChange={(e) => updateField(field.id, 'options', e.target.value.split(',').map(s => s.trim()))}
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <Button variant="ghost" size="icon" onClick={() => removeField(field.id)} className="text-red-500 hover:text-red-700">
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
            
            <Button variant="outline" onClick={addField} className="w-full border-dashed">
                <Plus className="w-4 h-4 mr-2" /> Add Field
            </Button>
        </div>
    );
}